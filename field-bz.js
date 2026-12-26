/* ⚔️ 특수필드 · 보즈야 탭 — field.js 가 탭을 처음 열 때만 받아 부름
 *   window.JamFieldBz = { init(도구), html(now), tick(now), click(요소, 이벤트), input(요소), after() }
 *   화면 순서: 구역(남부 보즈야 전선 · 자트노르 고원) → 지금 날씨 → 목록 ↔ 큰 지도 · 고른 것 카드
 *              → 레지스탕스 랭크 / 알아 두기 → 퀘스트 순서 → 로스트 기술 → 전과기록장 → 큰 전투
 *   데이터: data/field/bozja.json (tools/bozja-build.py · 이름은 게임 데이터 번호로 맞춤)
 *   저장: S.bz (이 브라우저에만) — z 구역 · k 목록 종류 · a 지역 · s 고른 것 · L 지도에 켠 것 · nt 모은 기록 · qs 마친 퀘스트 · rk 내 랭크
 *   권한: field.bz (입구 field 아래 칸) — 탭을 숨기는 것은 field.js tabs() 와 auth.js
 */
(() => {
  'use strict';
  if (window.JamFieldBz) return;
  let C = null, D = null, dP = null, err = '';
  const ROM = ['★', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'], RC = ['#b8860b', '#4f9d69', '#2f86c9', '#7a5cd6', '#c2571f', '#b3263a'];
  const WX = { 맑음: '☀️', 비: '🌧️', 바람: '🌬️', 번개: '⚡', 모래먼지: '🌫️', 눈: '❄️' };
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const RO = ['방어', '회복', '근거리', '원거리 물리', '원거리 마법'];
  const WHERE = { cl: '카스트룸 라쿠스리토레 공성전 상자', dr: '군힐드 사원 상자', drs: '군힐드 사원(영웅) 상자', da: '기함 달리아다 공략전' };
  const fmt = n => Number(n).toLocaleString('ko-KR');
  const B = () => { const S = C.S(); if (!S.bz || typeof S.bz !== 'object') S.bz = {}; const b = S.bz; if (!b.L) b.L = { cp: 1, np: 0, f: 1, c: 1, m: 0, ml: 0 }; if (!b.nt) b.nt = {}; if (!b.qs) b.qs = {}; if (!'cfm'.includes(b.k || '-')) b.k = 'c'; b.a = b.a | 0; b.z = b.z ? 1 : 0; if (!(b.rk >= 1 && b.rk <= 25)) b.rk = 1; if (b.ac == null) b.ac = 1; if (b.ar == null) b.ar = -1; if (!b.lv) b.lv = 'a'; return b; };
  let Q = '', AQ = '';

  function data() {
    if (D || dP) return;
    err = '';
    dP = fetch(C.BASE + 'data/field/bozja.json?v=' + C.VER).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { prep(j); D = j; C.draw(); }).catch(() => { dP = null; err = '보즈야 자료를 못 받았어요'; C.draw(); });
  }
  function prep(j) {
    j.act = {}; j.acts.forEach(a => (j.act[a.i] = a)); j.frag = {}; j.frags.forEach(f => (j.frag[f.id] = f)); j.note = {}; j.notes.forEach(n => (j.note[n.i] = n));
    j.ev = {};
    for (const z of j.zones) {
      z.fates.forEach(f => { f.k = 'f'; f.key = 'f' + f.id; j.ev[f.key] = f; f.z = z; });
      z.ces.forEach((c, i) => { c.k = 'c'; c.key = 'c' + c.id; c.no = i + 1; j.ev[c.key] = c; c.z = z; });
      // 같은 자리에서 번갈아 열리는 돌발 교전은 핀 하나로
      z.site = []; z.fates.forEach(f => { let s = z.site.find(o => o.x === f.x && o.y === f.y); if (!s) z.site.push(s = { x: f.x, y: f.y, a: f.a, l: [] }); s.l.push(f); f.site = s; });
      z.site.forEach((s, i) => (s.no = i + 1));
      z.mobs.forEach((m, i) => { m.k = 'm'; m.key = 'm' + i; m.w = m.w ? [m.w] : []; m.night = !!m.ni; if (m.p && m.p.length) { const cx = m.p.reduce((a, p) => a + p[0], 0) / m.p.length, cy = m.p.reduce((a, p) => a + p[1], 0) / m.p.length; const c = m.p.slice().sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy))[0]; m.x = c[0]; m.y = c[1]; } });
    }
  }
  const zone = () => D.zones[B().z];
  const find = (z, key) => !key ? null : key[0] === 'm' ? z.mobs[+key.slice(1)] : key[0] === 'n' ? (n => n && { k: 'n', key, n: n[0], t: n[1], x: n[2], y: n[3] })(z.npcs[+key.slice(1)]) : (e => e && e.z === z ? e : null)(D.ev[key]);
  const evName = e => (e.k === 'c' ? (e.duel ? '결투' : '비상 교전') : '돌발 교전');
  const title = e => e.k === 'c' ? e.b : e.n;
  const E = s => C.esc(s), pill = (c, t) => C.pill(c, t), xy = (x, y) => C.xy(x, y);
  const rank = r => `<span class="lvn bzr" style="background:${RC[r]}">${ROM[r]}</span>`;

  /* ---------- 지금 띠 ---------- */
  function strip(z, now) {
    const s = Math.floor(now / C.P) * C.P, nt = C.isNight(now); let cells = '';
    for (let i = 0; i < 8; i++) { const m = s + i * C.P, w = C.wAt(z, m); cells += `<div class="wc${i === 0 ? ' cur' : ''}"><b class="nw">${WX[w] || ''} ${E(w)}</b><small class="nw">${i === 0 ? '지금' : C.hm(m)}</small></div>`; }
    return `<div class="clk"><div class="cl"><b>${String(C.etH(now)).padStart(2, '0')}:${String(C.etM(now)).padStart(2, '0')}</b><span class="nw">에오르제아 시간</span></div>${nt ? pill('warn', '🌙 밤') : pill('wx', '☀️ 낮')}</div>
      <div class="wbox"><div class="wt"><b class="nw">${E(z.name)} 날씨</b><span class="nw">한 칸 = 실제 23분 20초 · 정령은 날씨, 망자는 밤에만 나와요</span><button type="button" class="wxgo" data-wxgo="z:${z.terr}">더 멀리 보기</button></div><div class="wl">${cells}</div></div>`;
  }

  /* ---------- 목록 ---------- */
  const cond = m => m.w.map(w => pill('wx', w)).join('') + (m.night ? pill('warn', '밤') : '');
  function hit(e, q) {
    if (!q) return true;
    const t = [e.n, e.b, e.d]; (e.f == null ? [] : [].concat(e.f)).forEach(f => t.push('샤드 ' + D.frag[f].n)); (e.w || []).forEach(w => t.push(w)); if (e.t && e.t[0] === 'm') t.push(e.t[1]); (e.nt || []).forEach(n => t.push(D.note[n[0]].n));
    return t.some(x => x && x.includes(q));
  }
  function rows(z) {
    const b = B(), src = b.k === 'c' ? z.ces : b.k === 'f' ? z.fates : z.mobs;
    return src.filter(e => (!b.a || e.a === b.a) && hit(e, Q.trim()));
  }
  function listHtml(z, now) {
    const b = B(), L = rows(z), nm = { c: '비상 교전', f: '돌발 교전', m: '마물' };
    const head = `<div class="lh"><span class="ord bzk" role="tablist">${['c', 'f', 'm'].map(k => `<button type="button" role="tab" aria-selected="${b.k === k}" class="${b.k === k ? 'on' : ''}" data-bk="${k}">${nm[k]} ${(k === 'c' ? z.ces : k === 'f' ? z.fates : z.mobs).length}</button>`).join('')}</span></div>`;
    if (!L.length) return head + '<div class="none">찾는 것이 없어요</div>';
    let last = 0;
    return head + L.map(e => {
      const cap = e.a !== last ? `<div class="cap bzcap">${E(z.areas[e.a - 1][0])}</div>` : ''; last = e.a;
      let l, r2 = '';
      if (e.k === 'c') { l = `<span class="lvn bzc${e.duel ? ' du' : ''}">${e.no}</span>`; r2 = (e.duel ? pill('warn', '결투') : '') + tgPill(e); }
      else if (e.k === 'f') { l = `<span class="lvn bzf">${e.site.no}</span>`; r2 = (e.t ? tgPill(e) : pill('', '저절로 열려요')) + (e.nx ? pill('ac', '다음 → ' + title(D.ev[e.nx[0] + e.nx[1]])) : ''); }
      else { const s = e.ml ? null : C.stat(z, { w: e.w, night: e.night }, now); l = rank(e.r); r2 = e.ml ? pill('ac', '잡으면 → ' + title(D.ev[e.nx[0] + e.nx[1]])) : cond(e) + C.stPill(s, now) + e.f.map(f => pill('', '샤드 ' + D.frag[f].n)).join(''); }
      return `${cap}<div class="it${b.s === e.key ? ' sel' : ''}"><button type="button" class="ib" data-bs="${e.key}"><span class="r1">${l}<span class="nmn">${E(title(e))}</span></span>${r2 ? `<span class="r2">${r2}</span>` : ''}</button></div>`;
    }).join('');
  }
  function tgPill(e) { const t = e.t; if (!t) return ''; return t[0] === 'm' ? pill('', t[1] + ' 잡기') : pill('', '앞: ' + title(D.ev[t[0] + t[1]])); }

  /* ---------- 지도 ---------- */
  function mapHtml(z) {
    const b = B(), L = b.L, sel = find(z, b.s), q = Q.trim(), dim = e => (b.a && e.a !== b.a) || (q && !hit(e, q));
    const at = (x, y) => C.at(z, x, y), cls = (e, c) => `mk nm ${c}${b.s === e.key ? ' sel' : ''}${dim(e) ? ' dim' : ''}`;
    let h = `<div class="map" data-pz="bz:${z.key}"><div class="ml" data-pz-layer><img alt="${E(z.name)} 지도" src="${C.MAPURL(z.map)}" draggable="false">`;
    h += z.areas.map(a => `<span class="mk ar" style="${at(a[2], a[3])}">${E(a[0])}</span>`).join('') + z.spots.map(a => `<span class="mk ar" style="${at(a[1], a[2])}">${E(a[0])}</span>`).join('');
    if (L.ml) h += z.ml.map((g, i) => g.map(p => `<span class="mk bzml${b.a && b.a !== i + 1 ? ' dim' : ''}" style="${at(p[0], p[1])}" aria-label="IV군단 무리">⚙</span>`).join('')).join('');
    if (sel && sel.k === 'm' && sel.ml) h += z.ml[sel.a - 1].map(p => `<span class="mk bzml on" style="${at(p[0], p[1])}">⚙</span>`).join('');
    if (sel && sel.k === 'm' && sel.p) h += sel.p.map(p => `<span class="mk tr on" style="${at(p[0], p[1])}"></span>`).join('');
    if (L.cp) h += z.camps.map(a => `<span class="mk ae" style="${at(a[1], a[2])}" aria-label="거점 ${E(a[0])}"></span>`).join('');
    if (L.np || (sel && sel.k === 'n')) h += z.npcs.map((n, i) => L.np || 'n' + i === b.s ? `<span class="mk tr${'n' + i === b.s ? ' on' : ''}" style="${at(n[2], n[3])}" aria-label="${E(n[0])}"></span>` : '').join('');
    if (L.m) h += z.mobs.filter(m => m.x).map(m => `<button type="button" class="${cls(m, 'bzm')}" data-bs="${m.key}" style="${at(m.x, m.y)};background:${RC[m.r]}" aria-label="${E(m.n)}">${ROM[m.r]}</button>`).join('');
    if (L.f || (sel && sel.k === 'f')) h += z.site.map(s => { const me = sel && sel.site === s; if (!L.f && !me) return ''; const e = me ? sel : s.l[0]; return `<button type="button" class="mk nm bzf${me ? ' sel' : ''}${s.l.every(dim) ? ' dim' : ''}" data-bs="${e.key}" style="${at(s.x, s.y)}" aria-label="돌발 교전 ${E(s.l.map(f => f.n).join(', '))}">${s.no}</button>`; }).join('');
    if (L.c || (sel && sel.k === 'c')) h += z.ces.map(c => L.c || c === sel ? `<button type="button" class="${cls(c, 'bzc' + (c.duel ? ' du' : ''))}" data-bs="${c.key}" style="${at(c.x, c.y)}" aria-label="${evName(c)} ${E(c.b)}">${c.no}</button>` : '').join('');
    h += `<span class="mk bzbig" style="${at(z.big.x, z.big.y)}" aria-label="${E(z.big.n)}">⚔</span>`;
    if (sel && sel.x) h += `<span class="mk tl" style="${at(sel.x, sel.y)}">${E(title(sel))}</span>`;
    return h + '</div><span class="mmsg">지도 불러오는 중…</span></div>';
  }
  function mapCard(z, now) {
    const b = B(), sel = find(z, b.s), lay = [['cp', '거점 ' + z.camps.length, 'sw-ae'], ['f', '돌발 교전', 'bzf'], ['c', '비상 교전', 'bzc'], ['c', '결투', 'bzc du'], ['ml', 'IV군단 무리', 'bzg']];
    return `<div class="mbar"><span class="pl wt2 nw">${E(z.name)}</span><span class="pl wt2">레지스탕스 랭크 ${z.rk}부터</span><span class="pl wt2">지금 ${E(C.wAt(z, now))}</span></div>
      <div class="mrow me"><div class="mbox">${mapHtml(z)}</div>${sel ? popHtml(z, sel, now) : '<div class="phint">목록이나 지도에서 번호를 누르면 여기에 부르는 법 · 다음에 열리는 것 · 보상이 나와요.<br><br>파란 마름모는 거점이에요. 거점 사이는 거점의 에테라이트로 오갈 수 있어요.</div>'}</div>
      <div class="mleg">${lay.map(l => `<span><i class="${l[2] === 'sw-ae' ? 'sw-ae' : 'bzsw ' + l[2]}">${l[2] === 'bzg' ? '⚙' : ''}</i>${l[1]}</span>`).join('')}</div>
      <div class="bznp"><div class="cap">거점에 있는 사람 (누르면 지도에서 보여요)</div>${z.npcs.map((n, i) => `<button type="button" class="bznb${b.s === 'n' + i ? ' on' : ''}" data-bs="n${i}"><b class="nw">${E(n[0])}</b><span>${E(n[1])}</span>${xy(n[2], n[3])}</button>`).join('')}</div>`;
  }
  // 부르는 순서: 처음(마도 병기 · 저절로) → 돌발 → 비상 → 결투
  function chain(e) {
    let r = e; const up = []; for (let g = 0; g < 6 && r.t; g++) { if (r.t[0] === 'm') { up.unshift({ mob: r.t[1] }); break; } r = D.ev[r.t[0] + r.t[1]]; up.unshift(r); }
    const dn = []; r = e; for (let g = 0; g < 6 && r.nx; g++) { r = D.ev[r.nx[0] + r.nx[1]]; dn.push(r); }
    return up.concat(e, dn);
  }
  // 생김새 사진 (assets/bzmob/<마물 이름 번호>.webp · ph: 교전은 [[번호, 이름]…], 마물은 번호) — 없으면 아무것도 안 넣음
  const phImg = (i, nm) => `<img src="${C.BASE}assets/bzmob/${i}.webp?v=${C.VER}" alt="${E(nm)} 생김새" loading="lazy" draggable="false">`;
  const phFig = (l, c) => l && l.length ? `<div class="${c}">${l.map(p => `<figure>${phImg(p[0], p[1])}<figcaption>${E(p[2] || p[1])}</figcaption></figure>`).join('')}</div>` : '';
  const phL = l => (l || []).map(p => [`${C.BASE}assets/bzmob/${p[0]}.webp?v=${C.VER}`, p[1]]);
  // 설명 칸: 부르는 법 · 요령 · 받는 것 탭 (모양은 field.js peHtml — 에우레카와 같음)
  function popHtml(z, e, now) {
    const pc = e.x ? ` data-px="${C.pct(e.x, z)}" data-py="${C.pct(e.y, z)}"` : '', go = o => C.peHtml(Object.assign({ n: title(e), pc, x: 'data-bx', tabs: [] }, o));
    const frag = (f, r) => { const o = D.frag[f]; return `<div class="pdr"><span><button type="button" class="bzfr" data-bf="${f}"><img src="${ICO(o.ic)}" alt="" loading="lazy" width="22" height="22"><span class="nw">로스트 샤드: ${E(o.n)}</span></button></span>${r || ''}</div>`; };
    const ar = e.a ? [z.areas[e.a - 1][0]] : [];
    if (e.k === 'n') return go({ sub: ['거점에 있는 사람'], pills: xy(e.x, e.y), top: `<p>${E(e.t)}</p>` });
    if (e.k === 'm') {
      const s = e.ml ? null : C.stat(z, { w: e.w, night: e.night }, now), tip = e.r === 0 ? '<div class="ptp"><p>💡 ★ 마물은 아주 세요. 여럿이 함께 잡으세요.</p></div>' : '';
      return go({ no: rank(e.r), sub: [e.ml ? '제IV군단' : '마물', ...ar], ph: phL(e.ph && [[e.ph, e.n]]), pills: (e.ml ? pill('', '무리 지어 있어요') : (cond(e) || pill('', '언제나 있어요')) + C.stPill(s, now)) + (e.x ? xy(e.x, e.y) : ''),
        top: e.ml ? '<p>이 지역의 ⚙ 자리에 모여 있어요.</p>' : e.x ? '' : '<p class="sub">자리는 확인된 뒤에 넣을게요</p>',
        tabs: e.ml ? [[0, '여러 마리 잡으면', 0, flow([{ mob: e.n }, ...chain(D.ev[e.nx[0] + e.nx[1]]).slice(1)], e) + '<div class="ptp"><p>💡 가끔 보즈야 클러스터를 떨어뜨려요.</p></div>']] : [[2, '떨어뜨리는 것', 0, e.f.map(f => frag(f)).join('') + tip]] });
    }
    const f = e.k === 'f', sib = f ? e.site.l.filter(x => x !== e) : [], ch = e.t || e.nx, gets = [];
    if (e.duel) gets.push(`<div class="pdr"><span>${E(z.box.n)}</span>${pill('ok', '이기면 99개')}</div>`);
    else gets.push(`<div class="pdr"><span>${E(z.box.n)}</span></div>`, `<div class="pdr"><span>전과</span><em class="nw">최대 ${fmt(D.max[z.key][e.a - 1][f ? 0 : 1])}</em></div>`);
    (e.nt || []).forEach(([n, g]) => gets.push(`<div class="pdr"><span>전과기록 ${n}. ${E(D.note[n].n)}</span>${g ? pill('ok', '이기면 꼭') : ''}</div>`)); if (e.f) gets.push(frag(e.f));
    return go({ no: `<span class="lvn ${f ? 'bzf' : 'bzc' + (e.duel ? ' du' : '')}">${f ? e.site.no : e.no}</span>`, sub: f ? [] : [e.n], ph: phL(e.ph), pills: pill(e.duel ? 'warn' : 'ac', evName(e)) + ar.map(a => pill('', a)).join('') + xy(e.x, e.y),
      top: `<p>${E(e.d)}.</p>`,
      tabs: [[0, '여는 법', 0, (ch ? flow(chain(e), e) : '<p>시간이 지나면 저절로 열려요. 같은 자리의 교전이 번갈아 나와요.</p>') + (sib.length ? `<div class="sec"><div class="st">같은 자리에서 열리는 돌발 교전</div><div class="drops">${sib.map(x => `<button type="button" class="dr bzdr" data-bs="${x.key}">${E(x.n)}</button>`).join('')}</div></div>` : '')],
        e.duel ? [1, '뽑히려면', 0, `<ol class="pst"><li><u>1</u><span>앞의 비상 교전 <b>「${E(title(D.ev[e.t[0] + e.t[1]]))}」</b>에 들어가세요</span></li><li><u>2</u><span>쓰러지지 않고, 피할 수 있는 공격을 맞지 않아야 해요</span></li><li><u>3</u><span>신청한 사람이 여럿이면 한 명을 뽑아요</span></li></ol><div class="ptp"><p>💡 못 뽑히면 용감도가 쌓여서 다음에 뽑힐 확률이 올라가요.</p></div>`] : null,
        [2, '받는 것', gets.length, gets.join('')]] });
  }
  const flow = (L, cur) => `<ol class="bzfl">${L.map(o => o.mob ? `<li><i class="bzsw bzg">⚙</i><span class="ka"><b class="nw">${E(o.mob)}</b> 여러 마리 잡기</span></li>` : `<li class="${o === cur ? 'me' : ''}"><i class="bzsw ${o.k === 'c' ? 'bzc' + (o.duel ? ' du' : '') : 'bzf'}"></i><span class="sub nw">${evName(o)}</span>${o === cur ? `<b class="ka">${E(title(o))}</b>` : `<button type="button" class="bzln" data-bs="${o.key}">${E(title(o))}</button>`}</li>`).join('')}</ol>`;

  function sideHtml(z, now) {
    const b = B(), lay = [['cp', '거점', z.camps.length], ['np', '거점 사람', z.npcs.length], ['c', '비상 교전', z.ces.length], ['f', '돌발 교전', z.fates.length], ['m', '마물', z.mobs.filter(m => m.x).length], ['ml', 'IV군단 무리', z.ml.reduce((a, g) => a + g.length, 0)]];
    return `<input class="srch" type="search" data-bq placeholder="보스 · 교전 · 마물 · 샤드 이름" value="${E(Q)}" aria-label="보즈야에서 찾기">
      <div class="lays">${lay.map(([k, t, c]) => `<button type="button" class="lay${b.L[k] ? '' : ' off'}" data-bl="${k}" aria-pressed="${!!b.L[k]}"><span class="ck${b.L[k] ? ' on' : ''}">${b.L[k] ? '✓' : ''}</span><span class="nw">${t}</span><em>${c}</em></button>`).join('')}</div>
      <div><div class="cap">지역 (숫자 = 들어갈 수 있는 랭크)</div><div class="bands bzar"><button type="button" class="lvb${!b.a ? ' on' : ''}" data-ba2="0">전체</button>${z.areas.map((a, i) => `<button type="button" class="lvb${b.a === i + 1 ? ' on' : ''}" data-ba2="${i + 1}">${E(a[0])} ${a[1]}</button>`).join('')}</div></div>
      <div class="lst" data-r="list">${listHtml(z, now)}</div>`;
  }

  /* ---------- 랭크 · 퀘스트 ---------- */
  function rankHtml() {
    const b = B(), R = D.ranks, n = R[b.rk], open = R.filter(r => r[2].length);
    return `<div class="bzrk"><button type="button" class="px" data-brk="-1" aria-label="랭크 내리기"${b.rk <= 1 ? ' disabled' : ''}>−</button><div><small>내 랭크</small><b>${b.rk}</b></div><button type="button" class="px" data-brk="1" aria-label="랭크 올리기"${b.rk >= 25 ? ' disabled' : ''}>＋</button><p>${n ? `랭크 ${n[0]}까지 모은 전과 <b class="nw">${fmt(n[1])}</b>` : '가장 높은 랭크예요'}</p></div>
      <div class="steps">${open.map(r => `<div class="step${b.rk >= r[0] ? ' bzok' : ''}"><span class="dot">${b.rk >= r[0] ? '✓' : r[0]}</span><h4><span class="nw">랭크 ${r[0]}</span><span class="pl">전과 ${fmt(r[1])}</span></h4>${r[2].map(t => `<p>${E(t)}</p>`).join('')}</div>`).join('')}</div>
      ${C.acc('bz-rk', '📊 랭크 1~25 전과 표', `<div class="bzrt">${R.map(r => `<span class="${r[0] === b.rk ? 'on' : ''}"><b>${r[0]}</b>${fmt(r[1])}</span>`).join('')}</div><p class="note">숫자는 처음부터 모은 전과예요. 거점의 저항군 사령부 장교에게 말을 걸어야 랭크가 올라가요.</p>`)}`;
  }
  function questHtml() {
    const b = B();
    return D.quests.map((g, i) => { const dn = g.l.filter(q => b.qs[q[0]]).length;
      return C.acc('bz-q-' + g.k, `${['🗝️', '⚔️', '🏛️', '⛰️'][i]} ${E(g.n)} <span class="pl">${dn}/${g.l.length}</span>`, g.l.map((q, j) => `<div class="bzq${b.qs[q[0]] ? ' dn' : ''}"><button type="button" class="ck${b.qs[q[0]] ? ' on' : ''}" data-bqs="${q[0]}" aria-pressed="${!!b.qs[q[0]]}" aria-label="${E(q[1])} 마침">${b.qs[q[0]] ? '✓' : ''}</button><div><b>${j + 1}. ${E(q[1])}</b><p><span class="nw">${E(q[3])}</span> · <span class="nw">${E(q[2])}</span> ${xy(q[4], q[5])}</p>${q[6] ? `<p>${pill('ac', '랭크 ' + q[6] + '부터')}</p>` : ''}${q[8] ? `<p>먼저 끝낼 것: ${E(q[8])}</p>` : ''}${q[7] ? `<p class="un">🔓 ${E(q[7])}</p>` : ''}</div></div>`).join(''), i < 2); }).join('');
  }
  function knowHtml() {
    const kv = (a, t) => `<div class="kv"><span class="pl ac">${a}</span><span>${t}</span></div>`;
    const it = (o, n) => `<span class="bzit"><img src="${ICO(o.ic)}" alt="" loading="lazy" width="24" height="24"><span class="nw">${E(o.n)}${n > 1 ? ' ' + n + '개' : ''}</span></span>`;
    const a1 = kv('들어가기', `강고스의 <b class="nw">셰로슈</b> ${xy(5.5, 5.4)} 레벨 71부터 들어갈 수 있어요.`) + kv('레벨', '안에서는 레벨 80, 아이템 레벨 430으로 맞춰져요. 마테리아와 일부 기술은 안 통해요.') + kv('인원', '한 지역에 72명까지, 한 번에 180분이에요.') + kv('파티', '혼자서도, 8명까지 파티로도 들어가요.') + kv('직업', '안에서 바꿀 수 있어요. 비상 교전 중에는 못 바꿔요.') + kv('탈것', '날 수는 없어요. 비상 교전 안에서는 탈것도 못 타요.');
    const a2 = '<p>안에서 얻는 경험치가 <b>전과</b>예요. 전과를 모아 거점의 저항군 사령부 장교에게 말을 걸면 랭크가 올라요.</p>' + kv('쓰러지면', '랭크 5부터는 전과를 잃어요. 부활을 못 받고 돌아가면 더 많이 잃어요.') + kv('랭크', '전과를 잃어도 이미 오른 랭크는 내려가지 않아요.') + kv('팁', '전과가 다 모이면 바로 거점에 들러서 랭크를 올려 두면 안전해요.');
    const a3 = '<ol class="ol"><li>제IV군단을 많이 잡거나 앞의 교전이 끝나면 비상 교전 모집이 떠요.</li><li>모집은 1분, 준비는 2분이에요. 화면의 창에서 <b>참가 신청</b>을 누르세요. 파티는 파티장이 신청해요.</li><li>사람이 넘치면 추첨이에요. 우선권이 있으면 먼저 들어가요.</li><li>안에서 쓰러지지 않는 것이 가장 중요해요. 되살리기가 쉽지 않아요.</li></ol>'
      + kv('전용 우선권', '그 비상 교전에만 쓰는 우선권이에요. 범용 우선권보다 먼저예요.') + kv('범용 우선권', '어느 비상 교전에나 쓰는 우선권이에요.') + kv('결투', '앞의 비상 교전에서 한 번도 안 쓰러지고 공격을 잘 피하면 제안이 와요. 혼자 싸워요.');
    const a4 = '<p>로스트 기술은 <b>샤드</b>를 감정해서 얻는 특별한 기술이에요. 얻은 기술은 보관함에 한 종류에 200개까지 쌓여요.</p><ol class="ol"><li>마물과 교전에서 <b>미감정 로스트 샤드</b>를 모아요.</li><li>거점의 <b>저항군 감정원</b>에게 감정을 맡겨요.</li><li><b>로스트 휴대함</b>에 가져갈 만큼 담아요. 기술마다 무게가 달라요.</li><li>그중 두 개를 <b>임무용 기술</b> 칸에 넣으면 쓸 수 있어요.</li></ol>'
      + kv('용량', '랭크가 오르면 담을 수 있는 무게가 늘어요. 퀘스트 「로스트 휴대함 확장 계획」을 마치면 10 더 늘어요.') + kv('세트', '자주 쓰는 조합은 로스트 기술 세트로 10개까지 저장해요.');
    const m = D.medal, a5 = `<p>전과 20,000,000을 저항군 의정관 ${xy(35.7, 35.0)}에게 내면 전과 인증서 3개를 받아요. 인증서로 훈장을 올려요. 훈장마다 10단계예요.</p><div class="tw"><table class="tb"><thead><tr><th>훈장</th><th>한 단계마다</th><th>10단계</th></tr></thead><tbody>${m.l.map(r => `<tr><td>${E(r[0])}</td><td>${E(r[1])} +${r[2]}%</td><td>+${r[2] * 10}%</td></tr>`).join('')}</tbody></table></div><p class="note">단계마다 드는 인증서: ${m.cost.join(' · ')} (훈장 하나에 모두 ${m.cost.reduce((a, b) => a + b, 0)}개). 보즈야 안과 군힐드 사원에서만 통해요.</p>`;
    const s = D.shops[0], a6 = `<h5>${E(s.t)}</h5><p>${E(s.n)} · ${E(s.how)}</p><div class="bzsh">${s.l.map(r => `<div>${it(r[1], r[0])}<em class="nw">${r[2]}개</em></div>`).join('')}</div><h5>동전으로 바꾸는 장비</h5><p>저항군 정비병에게 바꿔요.</p>${D.gear.map(g => `<div class="bzge"><b class="nw">${E(g[0])}</b>${it(g[1])}<span>${E(g[2])}</span><span class="sub">${E(g[3])} 나와요.</span></div>`).join('')}`;
    return C.acc('bz-in', '🚪 들어가기 · 규칙', a1, true) + C.acc('bz-mt', '📈 전과와 랭크', a2, true) + C.acc('bz-ce', '🔥 비상 교전 · 결투', a3) + C.acc('bz-la', '🧩 로스트 기술 쓰는 법', a4) + C.acc('bz-md', '🎖️ 저항군 훈장', a5) + C.acc('bz-sh', '🪙 교환', a6);
  }

  /* ---------- 로스트 기술 ---------- */
  function srcPills(f) {
    const s = f.s, o = [];
    if (s.f) o.push(s.f[0] > 100 ? '돌발 교전' : '비상 교전');
    if (f.mob == null) f.mob = [...new Set(D.zones.flatMap(z => z.mobs.filter(m => m.f && m.f.includes(f.id)).map(m => z.areas[m.a - 1][0])))];
    f.mob.forEach(a => o.push(a + ' 마물'));
    (s.w || []).forEach(w => o.push(WHERE[w]));
    if (s.cl) o.push(`보즈야 클러스터 ${s.cl[1]}개${s.cl[0] > 1 ? ' = ' + s.cl[0] + '개' : ''}`);
    if (s.q) o.push('퀘스트');
    return o.map(t => pill('', t)).join('');
  }
  function lostHtml() {
    const b = B(), q = AQ.trim(), ic = (o, w) => `<img class="bzic" src="${ICO(o.ic)}" alt="" loading="lazy" width="${w || 40}" height="${w || 40}">`;
    const head = `<div class="bzhd"><h3 class="nw">🧩 로스트 기술 ${D.acts.length}</h3><span class="ord"><button type="button" class="${b.lv === 'a' ? 'on' : ''}" data-blv="a">기술</button><button type="button" class="${b.lv === 'f' ? 'on' : ''}" data-blv="f">샤드 ${D.frags.length}</button></span><input class="srch" type="search" data-baq placeholder="기술 · 효과 · 샤드" value="${E(AQ)}" aria-label="로스트 기술 찾기"></div>`;
    if (b.lv === 'f') {
      const L = D.frags.filter(f => !q || f.n.includes(q) || f.a.some(i => D.act[i].n.includes(q)));
      return head + `<p>샤드를 감정하면 아래 기술 가운데 하나가 나와요.</p><div class="acts bzfg">${L.map(f => `<div class="act" data-frag="${f.id}"><div class="ah">${ic(f, 28)}<b class="nw">${E(f.n)}</b>${pill('ac', '감정 랭크 ' + f.r)}</div><div class="bzsr">${srcPills(f)}</div><div class="bzal">${f.a.map(i => `<span class="mn1">${E(D.act[i].n)}</span>`).join('')}</div></div>`).join('') || '<div class="none">찾는 샤드가 없어요</div>'}</div>`;
    }
    const L = D.acts.filter(a => (q ? a.n.includes(q) || a.d.join(' ').includes(q) || a.f.some(f => D.frag[f].n.includes(q)) : !b.ac || a.c === b.ac) && (b.ar < 0 || a.ro[b.ar] === '1'));
    const sec = v => v >= 60 && v % 60 === 0 ? v / 60 + '분' : v + '초';
    return head + `<div class="bzrec">${D.rec.map(r => `<div><small>${E(r[0])}</small>${r[1].map(i => `<span class="bzit">${ic(D.act[i], 24)}<span class="nw">${E(D.act[i].n)}</span></span>`).join('')}${r[2] ? `<em>${E(r[2])}</em>` : ''}</div>`).join('')}</div>
      <div class="bands bzcat"><button type="button" class="lvb${!b.ac ? ' on' : ''}" data-bac="0">전체</button>${Object.keys(D.cats).map(k => `<button type="button" class="lvb${+k === b.ac ? ' on' : ''}" data-bac="${k}">${E(D.cats[k].replace('기술: ', ''))}</button>`).join('')}</div>
      <div class="bands bzrol"><button type="button" class="lvb${b.ar < 0 ? ' on' : ''}" data-bar="-1">모든 역할</button>${RO.map((r, i) => `<button type="button" class="lvb${b.ar === i ? ' on' : ''}" data-bar="${i}">${r}</button>`).join('')}</div>
      <div class="acts bzac">${L.map(a => `<div class="act"><div class="bza1">${ic(a)}<div><b class="nw">${E(a.n)}</b><div class="bzps">${pill('', a.m ? a.m + '회' : '횟수 제한 없음')}${pill('', '무게 ' + a.w)}${a.cd ? pill('', '재사용 ' + sec(a.cd)) : ''}</div></div></div><div class="aj">${a.ro === '11111' ? '모든 역할' : RO.filter((r, i) => a.ro[i] === '1').join(' · ')}${a.no ? ` (${E(a.no.join(', '))} 제외)` : ''}</div><div class="ae2">${a.d.map(E).join('<br>')}</div><div class="bzfs">${a.f.map(f => `<button type="button" class="bzfr" data-bf="${f}">${ic(D.frag[f], 20)}<span class="nw">샤드: ${E(D.frag[f].n)}</span></button>`).join('')}</div></div>`).join('') || '<div class="none">찾는 기술이 없어요</div>'}</div>`;
  }

  /* ---------- 전과기록장 ---------- */
  function noteHow(n) {
    const s = n.s, o = [], ln = k => { const e = D.ev[k]; return `<button type="button" class="bzln" data-bgo="${k}">${E(title(e))}</button>`; };
    if (s.g) s.g.forEach(i => o.push(`${pill('warn', '결투')} ${ln('c' + i)} 이기면 꼭`));
    if (s.f) s.f.forEach(i => o.push(`${pill('', '돌발')} ${ln('f' + i)}`));
    if (s.c) s.c.forEach(i => o.push(`${pill('ac', '비상')} ${ln('c' + i)}`));
    if (s.b) o.push(`${pill('ok', '상자')} <span class="ka">${E(WHERE[s.b[0]].replace(' 상자', ''))}${s.b[1] ? ' · ' + E(s.b[1]) : ''}</span>`);
    if (s.q) o.push(`${pill('ok', '퀘스트')} <span class="ka">${E(s.q[1])}</span>`);
    return o.map(x => `<div>${x}</div>`).join('');
  }
  function noteHtml() {
    const b = B(), dn = D.notes.filter(n => b.nt[n.i]).length, G = [['남부 보즈야 전선', 1, 20], ['강고스 · 군힐드 사원', 21, 30], ['자트노르 고원', 31, 50]];
    return `<div class="bzhd"><h3 class="nw">📖 전과기록장</h3>${pill(dn === 50 ? 'ok' : '', dn + '/50')}<span class="ord"><button type="button" class="${b.nl ? '' : 'on'}" data-bnl="0">모두</button><button type="button" class="${b.nl ? 'on' : ''}" data-bnl="1">안 모은 것</button></span></div><p>전과기록은 교전을 마치면 가끔 나와요. 겹친 기록은 저항군 정보장교에게 다른 것으로 바꿀 수 있어요. 같은 이름이 두 번 있는 사람은 기록도 두 개예요.</p>
      ${G.map(g => { const L = D.notes.filter(n => n.i >= g[1] && n.i <= g[2] && !(b.nl && b.nt[n.i])); return L.length ? `<h4 class="bt4">${g[0]} <span class="pl">${g[1]}~${g[2]}</span></h4><div class="bznt">${L.map(n => `<div class="bzn${b.nt[n.i] ? ' dn' : ''}"><button type="button" class="ck${b.nt[n.i] ? ' on' : ''}" data-bn="${n.i}" aria-pressed="${!!b.nt[n.i]}" aria-label="${E(n.n)} 모음">${b.nt[n.i] ? '✓' : ''}</button><img src="${ICO(n.ic)}" alt="" loading="lazy" width="40" height="40"><div><b class="nw">${n.i}. ${E(n.n)}</b>${noteHow(n)}</div></div>`).join('')}</div>` : ''; }).join('') || '<div class="none">50개를 모두 모았어요!</div>'}`;
  }
  function raidHtml() {
    return `<h3 class="nw h3l">🏰 큰 전투${lz(39, '들어가는 법')}</h3><div class="bzrd">${D.raids.map(r => `<div class="ddi"><h4>${E(r.n)}</h4><div class="ddw">${r.rk ? pill('ac', '랭크 ' + r.rk) : ''}${pill('', '최대 ' + r.max + '명')}${pill('', r.w)}</div>${r.b.length ? `<p><b>보스</b> ${r.b.map(E).join(' · ')}</p>` : ''}${phFig(r.ph, 'bzrp')}<ul class="ddt">${r.l.map(t => { const i = t.indexOf(': '); return `<li><b>${E(t.slice(0, i))}</b>: ${E(t.slice(i + 2))}</li>`; }).join('')}</ul></div>`).join('')}</div>`;
  }

  /* ---------- 전체 ---------- */
  function html(now) {
    if (!D) { data(); return `<div class="card"><div class="none">${err ? err + ' <button type="button" class="bt gh" data-bre>다시 받기</button>' : '보즈야 자료 받는 중…'}</div></div>`; }
    const b = B(), z = zone(); if (b.s && !find(z, b.s)) b.s = '';
    return `${LEC()}<div class="zbar bzz" role="tablist" aria-label="보즈야 구역">${D.zones.map((x, i) => `<button type="button" role="tab" aria-selected="${!b.bx && i === b.z}" class="zt${!b.bx && i === b.z ? ' on' : ''}" data-bz="${i}"><span class="nw">${E(x.name)}</span><i>랭크 ${x.rk}~</i></button>`).join('')}<button type="button" role="tab" aria-selected="${!!b.bx}" class="zt${b.bx ? ' on' : ''}" data-bzx><span class="nw">상자 확률</span></button></div>${b.bx ? '<div data-bxx="bz"><div class="card"><div class="none">상자 확률 화면 받는 중…</div></div></div>' : `
      <div class="card now" data-r="strip">${strip(z, now)}</div>
      <div class="grid"><div class="card side">${sideHtml(z, now)}</div><div class="card mapc" data-r="map">${mapCard(z, now)}</div></div>
      <div class="row2"><div class="card"><div data-r="rank">${RKH}${rankHtml()}</div></div><div class="card"><h3 class="nw">📘 알아 두기</h3>${knowHtml()}</div></div>
      <div class="card ba"><h3 class="nw">📜 퀘스트 순서</h3><div class="bzqg" data-r="quest">${questHtml()}</div></div>
      <div class="card ba" data-r="lost">${lostHtml()}</div>
      <div class="card ba" data-r="note">${noteHtml()}</div>
      <div class="card ba">${raidHtml()}</div>
      <div class="card ba bzrel"><div><h3 class="nw">🗡️ 레지스탕스 웨폰</h3><p>보즈야를 돌면 함께 만들 수 있는 유물 무기예요. 단계마다 모을 재료와 모으는 곳은 퀘스트 페이지에 정리해 두었어요.</p></div><button type="button" class="bt" data-bgq>유물 무기 보러 가기</button></div>`}`;
  }
  /* 📖 입문 강의 PPT (47장) — field-bzdeck.js 를 누를 때만 받아 옴 · data-bzlec: 처음 열 장 */
  const LEC = () => `<div class="lecbar"><div><b class="nw">⚔️ 보즈야가 처음이라면</b><span class="sub">10부 47장 · 그림을 넘기면서 하나씩 따라가는 첫 전장</span></div><button type="button" class="lecgo" data-bzlec>📖 강의 시작</button></div>`;
  const lz = (n, t) => `<button type="button" class="lecz" data-bzlec="${n}">📖 ${t}</button>`;
  const RKH = `<h3 class="nw h3l">📈 레지스탕스 랭크${lz(16, '랭크 배우기')}</h3>`;
  let dkP = null;
  function deckJs() {
    if (window.JamBzDeck) return Promise.resolve();
    return dkP || (dkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = C.BASE + 'field-bzdeck.js?v=' + C.VER; s.onload = () => (window.JamBzDeck ? ok() : no(new Error('강의를 못 열었어요'))); s.onerror = () => { s.remove(); no(new Error('강의를 못 받았어요')); }; document.head.appendChild(s); }).catch(e => { dkP = null; throw e; }));
  }
  const relic = () => { try { sessionStorage.setItem('jamkeon.quest.go', 'bozja'); } catch (e) {} if (window.JamHub) window.JamHub.go('quest'); };
  function lecture(btn) {
    if (document.querySelector('.jlec') || !C.can('field.bz')) return;
    const start = +btn.dataset.bzlec || 1, t0 = btn.dataset.t0 || (btn.dataset.t0 = btn.textContent);
    if (!window.JamBzDeck) btn.textContent = '강의 여는 중…';
    deckJs().then(() => { btn.textContent = t0; if (!document.querySelector('.jlec')) window.JamBzDeck.open({ base: C.BASE, start, go: relic }); })
      .catch(e => { btn.textContent = '못 받았어요 · 다시 누르기'; console.warn(e); });
  }
  const part = (r, h) => { const e = C.root() && C.root().querySelector(`[data-r="${r}"]`); if (!e) return; const op = [...e.querySelectorAll('details.acc')].map(d => [d.dataset.acc, d.open]); e.innerHTML = h; op.forEach(([k, o]) => { const d = e.querySelector(`details.acc[data-acc="${k}"]`); if (d) d.open = o; }); };
  function tick(now) {
    const r = C.root(); if (!r || !D) return; const z = zone();
    const st = r.querySelector('[data-r="strip"]'), ls = r.querySelector('[data-r="list"]'), mp = r.querySelector('[data-r="map"]');
    if (st) C.patch(st, strip(z, now)); if (ls) C.patch(ls, listHtml(z, now));
    if (mp) { const p = mp.querySelector('.pop'), sc = p ? p.scrollTop : 0; C.patch(mp, mapCard(z, now)); const p2 = mp.querySelector('.pop'); if (p2) p2.scrollTop = sc; C.wire(); }
  }
  // 고른 것 · 켠 것이 바뀌면 지도 표시만 새로 (그림은 그대로)
  function redo() {
    const r = C.root(), z = zone(), now = Date.now(); if (!r) return;
    const sd = r.querySelector('.side'); if (sd) { const y = sd.scrollTop; sd.innerHTML = sideHtml(z, now); sd.scrollTop = y; C.slide(); }
    const mp = r.querySelector('[data-r="map"]'); if (!mp) return;
    const img = mp.querySelector('.map img'), pz = window.JamPZ && mp.querySelector('.map') && window.JamPZ.get(mp.querySelector('.map'));
    mp.innerHTML = mapCard(z, now); const n = mp.querySelector('.map img'); if (img && n && img.getAttribute('src') === n.getAttribute('src')) { n.replaceWith(img); mp.querySelector('.map').classList.add('ok'); }
    C.wire(); void pz;
  }
  function select(key, from) {
    const b = B(), z = zone(); b.s = b.s === key && from === 'pin' ? '' : key;
    const e = find(z, b.s); if (e && 'cfm'.includes(e.k) && from !== 'list') { b.k = e.k; if (b.a && b.a !== e.a) b.a = 0; }
    C.save(); redo();
    const r = C.root();
    if (e && from !== 'list') { const it = r.querySelector('.it.sel'), ls = r.querySelector('.bzlst'); if (it && ls && ls.scrollHeight > ls.clientHeight) ls.scrollTop = it.offsetTop - ls.offsetTop - 80; }
    if (e && e.k === 'n' && window.JamPZ) { const m = r.querySelector('.map'); if (m && window.JamPZ.set) { const x = C.pct(e.x, z) / 100, y = C.pct(e.y, z) / 100, k = 5; window.JamPZ.set(m, k, x * k - .5, y * k - .5); } }
    const mc = r.querySelector('.mapc'), q = mc && mc.getBoundingClientRect(); if (e && from !== 'pin' && q && (q.top < 0 || q.top > innerHeight * .5)) mc.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function click(b, ev) {
    const d = b.dataset, s = B();
    if (d.bre != null) { data(); C.draw(); return true; }
    if (!D) return false;
    if (d.bzx != null) { s.bx = 1; s.s = ''; C.save(); C.draw(); return true; }
    if (d.bz != null) { s.bx = 0; s.z = +d.bz; s.s = ''; s.a = 0; Q = ''; C.save(); C.draw(); return true; }
    if (d.bs) { select(d.bs, b.classList.contains('nm') ? 'pin' : b.classList.contains('ib') ? 'list' : 'link'); return true; }
    if (d.bgo) { const e = D.ev[d.bgo]; if (e.z !== zone()) { s.z = D.zones.indexOf(e.z); s.a = 0; s.s = ''; C.draw(); } select(d.bgo, 'link'); return true; }
    if (d.bx != null) { s.s = ''; C.save(); redo(); return true; }
    if (d.bk) { s.k = d.bk; s.s = ''; if (d.bk === 'm') s.L.m = 1; else s.L[d.bk] = 1; C.save(); redo(); return true; }
    if (d.bl) { s.L[d.bl] = s.L[d.bl] ? 0 : 1; C.save(); redo(); return true; }
    if (d.ba2 != null) { s.a = +d.ba2; const e = find(zone(), s.s); if (e && s.a && e.a && e.a !== s.a) s.s = ''; C.save(); redo(); return true; }
    if (d.brk) { s.rk = Math.max(1, Math.min(25, s.rk + +d.brk)); C.save(); part('rank', RKH + rankHtml()); return true; }
    if (d.bqs) { if (s.qs[d.bqs]) delete s.qs[d.bqs]; else s.qs[d.bqs] = 1; C.save(); part('quest', questHtml()); return true; }
    if (d.bn) { if (s.nt[d.bn]) delete s.nt[d.bn]; else s.nt[d.bn] = 1; C.save(); part('note', noteHtml()); return true; }
    if (d.bnl != null) { s.nl = +d.bnl; C.save(); part('note', noteHtml()); return true; }
    if (d.blv) { s.lv = d.blv; C.save(); part('lost', lostHtml()); C.slide(); return true; }
    if (d.bac != null) { s.ac = +d.bac; AQ = ''; C.save(); part('lost', lostHtml()); C.slide(); return true; }
    if (d.bar != null) { s.ar = +d.bar; C.save(); part('lost', lostHtml()); C.slide(); return true; }
    if (d.bf) { s.lv = 'f'; AQ = D.frag[d.bf].n; C.save(); part('lost', lostHtml()); const e = C.root().querySelector('[data-r="lost"]'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true; }
    if (d.bgq != null) { relic(); return true; }
    if (d.bzlec != null) { lecture(b); return true; }
    return false;
  }
  function input(t) {
    if (!D || !t.dataset) return false;
    if (t.dataset.bq != null) { Q = t.value; const r = C.root(), ls = r.querySelector('[data-r="list"]'); if (ls) ls.innerHTML = listHtml(zone(), Date.now()); r.querySelectorAll('.map .mk.nm').forEach(p => { const e = find(zone(), p.dataset.bs), q = Q.trim(), b = B(); if (e) p.classList.toggle('dim', !!((b.a && e.a !== b.a) || (q && !(e.k === 'f' ? e.site.l : [e]).some(x => hit(x, q))))); }); return true; }
    if (t.dataset.baq != null) { AQ = t.value; const c = t.selectionStart; part('lost', lostHtml()); const n = C.root().querySelector('[data-baq]'); if (n) { n.focus(); try { n.setSelectionRange(c, c); } catch (e) {} } return true; }
    return false;
  }
  // 겹치는 번호를 화면에서만 조금 벌림 (확대하면 제자리로)
  function spread(map) {
    const N = [...map.querySelectorAll('.mk.nm')], P = N.concat([...map.querySelectorAll('.mk.ae')]); if (!N.length) return; // 거점은 그대로 두고 번호만 비킴
    N.forEach(p => { p.style.marginLeft = p.style.marginTop = ''; });
    const R = map.getBoundingClientRect(), o = P.map(p => { const r = p.getBoundingClientRect(); return { p, x: r.left + r.width / 2 - R.left, y: r.top + r.height / 2 - R.top, r: r.width / 2, x0: 0, y0: 0, fix: p.classList.contains('ae') }; }); o.forEach(a => { a.x0 = a.x; a.y0 = a.y; });
    for (let t = 0; t < 20; t++) { let mv = false; for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) { const a = o[i], b = o[j], need = a.r + b.r - 1; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= need) continue; if (d < .5) { dx = 1; dy = -.6; d = Math.hypot(dx, dy); } if (a.fix && b.fix) continue; const s = (need - d) / d, sa = a.fix ? 0 : b.fix ? s : s / 2, sb = b.fix ? 0 : a.fix ? s : s / 2; a.x -= dx * sa; a.y -= dy * sa; b.x += dx * sb; b.y += dy * sb; mv = true; } if (!mv) break; }
    o.forEach(a => { let dx = a.x - a.x0, dy = a.y - a.y0; const d = Math.hypot(dx, dy); if (d < .6) return; const m = Math.min(1, 24 / d); a.p.style.marginLeft = (dx * m * 2).toFixed(1) + 'px'; a.p.style.marginTop = (dy * m * 2).toFixed(1) + 'px'; });
  }

  const CSS = `
@media(max-width:520px){.jfd .zbar.bzz.bzz{grid-template-columns:repeat(3,auto)}}
.jfd .lvn.bzr,.jfd .lvn.bzc,.jfd .lvn.bzf{color:#fff}.jfd .bzc{background:#c0392b!important}.jfd .bzc.du{background:#6d3fc4!important}.jfd .bzf{background:#d9822b!important}.jfd .lvn.bzr{font-size:13px}.jfd .lvn.lvn.bzc,.jfd .lvn.lvn.bzf{padding-top:1px}
.jfd .mk.nm.bzm{width:20px;height:20px;font-size:11px;z-index:1;border-width:1.5px;padding-top:0}.jfd .mk.nm.bzm.sel{width:26px;height:26px;z-index:3}.jfd .mk.nm.bzc{z-index:3;border-radius:8px}
.jfd .mk.bzml{width:20px;height:20px;border-radius:6px;background:rgba(40,44,60,.82);color:#dfe6f5;font-size:13px;pointer-events:none}.jfd .mk.bzml.dim{opacity:.35}.jfd .mk.bzml.on{outline:3px solid var(--ac);outline-offset:1px;z-index:2}
.jfd .mk.bzbig{width:26px;height:26px;border-radius:50%;background:#1d1a2b;color:#ffd76a;font-size:15px;border:2px solid #ffd76a;pointer-events:none}
.jfd .bzsw{width:12px;height:12px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex:none;font-style:normal}.jfd .bzsw.bzc{border-radius:3px}.jfd .bzsw.bzg{width:16px;height:16px;border-radius:5px;background:#2b3042;color:#dfe6f5;font-size:11px;line-height:1}
.jfd .bzk{margin:0;width:100%}.jfd .ord.bzk.bzk button{flex:1;height:28px;line-height:28px;font-size:12.5px}.jfd .bzcap{margin:10px 0 4px;padding:0 4px}
.jfd .side .lst{max-height:760px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}.jfd .side .lh{position:sticky;top:0;background:var(--card);z-index:2;padding-top:2px}
.jfd .bznp{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:6px;margin-top:14px}.jfd .bznp .cap{grid-column:1/-1;margin:0}.jfd .bznb{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;flex-wrap:wrap;gap:2px 7px;padding:7px 10px;border-radius:12px;background:var(--in);border:1px solid var(--ln);font:500 12.5px/20px ${'"Pretendard Variable",Pretendard,system-ui,sans-serif'}}.jfd .bznb span:not(.xy){color:var(--sub);word-break:keep-all}.jfd .bznb .xy{margin-left:auto}.jfd .bznb.on{border-color:var(--ac);background:var(--acb)}
.jfd .ph1 [data-bx]{margin-left:auto}.jfd .bzfl{list-style:none;margin:0;padding:0}.jfd .bzfl li{display:flex;align-items:center;gap:7px;padding:4px 0;position:relative;flex-wrap:wrap}.jfd .bzfl li+li{border-top:1px dashed var(--ln)}.jfd .bzfl li .sub{font-size:11.5px}
.jfd .bzln{all:unset;cursor:pointer;color:var(--act);font-weight:700;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--ln);word-break:keep-all}.jfd .bzln:hover{text-decoration-color:currentColor}
.jfd .bzfr{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;padding:3.75px 10px 2.25px 5px;border-radius:9px;background:var(--soft);font-weight:700;font-size:12px;line-height:22px;margin:3px 4px 0 0;color:var(--tx)}.jfd .bzfr:hover{background:var(--acb)}.jfd .bzfr img{width:20px;height:20px;object-fit:contain}
.jfd .dr.bzdr{all:unset;cursor:pointer;display:inline-flex;padding:3.75px 9px 2.25px;border-radius:8px;background:var(--soft);font-weight:600;font-size:12px;line-height:20px;word-break:keep-all}.jfd .bzdr:hover{background:var(--acb)!important}
.jfd :is(.bzln,.bzfr,.bzdr,.bznb,.px):focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfd .bzrk{display:flex;align-items:center;gap:8px;background:var(--soft);border-radius:14px;padding:8px 12px;margin-bottom:14px}.jfd .bzrk>div{display:flex;flex-direction:column;align-items:center;min-width:58px;line-height:1.15}.jfd .bzrk>div b{font-size:26px;font-variant-numeric:tabular-nums}.jfd .bzrk small{font-size:11px;color:var(--sub);white-space:nowrap}.jfd .bzrk .px{background:var(--in);font-size:16px;color:var(--tx)}.jfd .bzrk .px:disabled{opacity:.35;cursor:default}.jfd .card .bzrk p{margin:0 0 0 6px;font-size:13.5px;color:var(--tx);word-break:keep-all}
.jfd .step.bzok .dot{background:var(--ok)}.jfd .bzh2{margin-top:18px!important}
.jfd .bzrt{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:5px}.jfd .bzrt span{display:flex;justify-content:space-between;gap:8px;padding:4px 9px;border-radius:9px;background:var(--in);border:1px solid var(--ln);font-variant-numeric:tabular-nums;font-size:12.5px;color:var(--tx);white-space:nowrap}.jfd .bzrt b{color:var(--act)}.jfd .bzrt .on{border-color:var(--ac);background:var(--acb)}
.jfd .bzqg>.acc:nth-child(2){border-top-color:transparent}.jfd .bzqg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 34px;align-items:start}@media(max-width:1100px){.jfd .bzqg{grid-template-columns:1fr}}.jfd .bzq{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--ln)}.jfd .bzq:first-child{border-top:0}.jfd .bzq b{color:var(--tx);font-size:13.5px;word-break:keep-all}.jfd .bzq p{margin:2px 0 0!important;font-size:12.5px}.jfd .bzq .un{color:var(--okt);font-weight:600}.jfd .bzq.dn b{color:var(--sub);text-decoration:line-through}
.jfd .bzit{display:inline-flex;align-items:center;gap:6px;color:var(--tx);font-weight:600;font-size:12.5px;min-width:0}.jfd .bzit img{object-fit:contain;flex:none}
.jfd .bzsh{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:5px}.jfd .bzsh>div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;border-radius:10px;background:var(--in);border:1px solid var(--ln);min-width:0}.jfd .bzsh .bzit{overflow:hidden}.jfd .bzsh .bzit .nw{overflow:hidden;text-overflow:ellipsis}.jfd .bzsh em{font-style:normal;font-weight:800;color:var(--act);font-size:12.5px}
.jfd .bzge{display:flex;align-items:center;flex-wrap:wrap;gap:3px 10px;padding:8px 0;border-top:1px solid var(--ln)}.jfd .bzge>b{color:var(--tx)}
.jfd .bzhd{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin-bottom:8px}.jfd .bzhd h3{margin:0}.jfd .bzhd .ord{margin-left:0}.jfd .bzhd .srch{width:260px;margin-left:auto}
.jfd .bzrec{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:8px;margin:4px 0 14px}.jfd .bzrec>div{background:var(--soft);border-radius:14px;padding:9px 12px;display:flex;flex-direction:column;gap:5px}.jfd .bzrec small{font-size:11.5px;font-weight:700;color:var(--act)}.jfd .bzrec em{font-style:normal;font-size:12px;color:var(--sub)}
.jfd .bzcat,.jfd .bzrol{margin-bottom:8px}
.jfd .bza1{display:flex;gap:10px;align-items:center}.jfd .bza1 b{font-size:14px}.jfd .bzic{border-radius:8px;object-fit:contain;flex:none;background:var(--soft)}.jfd .bzps{display:flex;gap:4px;flex-wrap:wrap;margin-top:3px}.jfd .bzac .act,.jfd .bzfg .act{display:flex;flex-direction:column}.jfd .bzac .ae2{word-break:keep-all}.jfd .bzfs{margin-top:auto;padding-top:6px}.jfd .bzac.acts,.jfd .bzfg.acts{grid-template-columns:repeat(auto-fill,minmax(290px,1fr))}
.jfd .bzsr,.jfd .bzal{display:flex;gap:4px;flex-wrap:wrap;margin-top:7px}.jfd .bzal .mn1{font-size:12px;font-weight:600}
.jfd .bznt{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}.jfd .bzn{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:var(--in);border:1px solid var(--ln);min-width:0}.jfd .bzn img{border-radius:10px;flex:none;background:var(--soft)}.jfd .bzn>div{min-width:0;font-size:12.5px;line-height:20px;color:var(--sub)}.jfd .bzn>div b{color:var(--tx);font-size:13.5px}.jfd .bzn>div>div{margin-top:4px}.jfd .bzn .ck{margin-top:9px}.jfd .bzn.dn{opacity:.62}
.jfd .bzrd{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}.jfd .mph.bzph figure{flex:1}.jfd .mph.bzph img{object-fit:contain}.jfd :is(.bzph,.bzrp) figcaption{max-width:calc(100% - 12px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;word-break:keep-all}
.jfd .bzph:has(figure:nth-child(3)) figcaption{left:3px;padding:1px 4px 0;max-width:calc(100% - 6px)}
.jfd .bzrp{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px;margin:8px 0}.jfd .bzrp figure{position:relative;margin:0;min-width:0;height:104px;border-radius:12px;overflow:hidden;background:#17151f}.jfd .bzrp img{display:block;width:100%;height:100%;object-fit:contain}.jfd .bzrp figcaption{position:absolute;left:5px;bottom:5px;height:20px;line-height:20px;padding:1px 8px 0;box-sizing:border-box;border-radius:10px;background:rgba(20,17,30,.72);color:#fff;font-size:11px;font-weight:600}
.jfd .bzrel{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.jfd .bzrel>div{flex:1;min-width:240px}
@media(max-width:1100px){.jfd .side .lst{max-height:520px}}
@media(max-width:520px){.jfd .mk.nm.bzm{width:16px;height:16px;font-size:9px}.jfd .mk.bzml{width:15px;height:15px;font-size:10px}.jfd .mk.bzbig{width:20px;height:20px;font-size:12px}.jfd .bzhd .srch{width:100%;margin-left:0}.jfd .bznp,.jfd .bznt,.jfd .bzsh,.jfd .bzac.acts,.jfd .bzfg.acts{grid-template-columns:1fr}.jfd .ord.bzk.bzk button{padding:1px 4px 0;font-size:12px}}
`;
  let css = null;
  function init(ctx) { C = ctx; if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); } }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'field' || o.tab !== 'bz' || !D || !C || !C.root() || !C.root().querySelector('[data-r="lost"]')) return; window.JamOpenAt = null; const s = B(), fl = q => { const e = C.root().querySelector(q); if (e) window.JamHub.flash(e); };
    if ('cfm'.includes(o.kind || '-')) { s.z = o.z ? 1 : 0; s.a = 0; s.s = ''; s.k = o.kind; s.L[o.kind] = 1; Q = ''; C.save(); C.draw(); select(o.kind + o.id, 'link'); setTimeout(() => fl('.it.sel'), 60); }
    else if (o.kind === 'a') { s.lv = 'a'; s.ar = -1; AQ = o.n || ''; C.save(); part('lost', lostHtml()); C.slide(); fl('[data-r="lost"] .act'); }
    else if (o.kind === 'n') { s.nl = 0; part('note', noteHtml()); const b = C.root().querySelector(`[data-bn="${+o.id}"]`); if (b) window.JamHub.flash(b.parentNode); }
    else if (o.kind === 'r') { const e = [...C.root().querySelectorAll('.bzrd > *')].find(x => x.textContent.includes(o.n)); if (e) window.JamHub.flash(e); }
  }
  addEventListener('jam:openat', openAt);
  window.JamFieldBz = { init, html, tick, click, input, spread, openAt };
})();
