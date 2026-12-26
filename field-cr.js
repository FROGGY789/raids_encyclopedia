/* 🌙 특수필드 · 초승달 탭 — field.js 가 탭을 처음 열 때만 받아 부름 (틀은 field-bz.js 와 같음)
 *   window.JamFieldCr = { init(도구), html(now), tick(now), click(요소, 이벤트), input(요소), spread(지도), openAt() }
 *   화면 순서: 강의 → 구역(남부 · 북부) → 지금 날씨 → 목록 ↔ 큰 지도 · 고른 것 카드
 *              → 처음 가면 / 알아 두기 → 서포트 잡 24 → 퀘스트 순서 → 포크 타워 → 화폐 · 장비 → 탐사기록 60
 *   데이터: data/field/cres.json (tools/cres-build.py · 이름은 게임 데이터 번호로 맞춤)
 *   저장: S.cr (이 브라우저에만) — z 구역 · u 지하 보기 · k 목록 종류 · bd 레벨대 · s 고른 것 · L 지도에 켠 것 · j 고른 잡 · jm 통달한 잡 · nt 모은 기록 · qs 마친 퀘스트
 *   권한: field.cr (입구 field 아래 칸) — 탭을 숨기는 것은 field.js tabs() 와 auth.js
 */
(() => {
  'use strict';
  if (window.JamFieldCr) return;
  let C = null, D = null, dP = null, err = '';
  const EL = { f: ['불', '#c93f32'], i: ['얼음', '#1f7fae'], l: ['번개', '#7a45cc'], w: ['바람', '#23805a'] };
  const AC = ['귀걸이', '목걸이', '팔찌'];
  const WX = { 쾌청: '☀️', 맑음: '🌤️', 흐림: '☁️', 비: '🌧️', 환영: '🌫️', 환시: '🔮' };
  const BAND = [[[1, 10], [11, 20], [21, 40]], [[20, 29], [30, 39], [40, 48]]], BN = [['1~10', '11~20', '21~28'], ['20~29', '30~39', '40~48']];
  const LK = ['ae', 'np', 'c', 'f', 'm', 'box', 'car', 'pot', 'lo'];
  const RT = [[['악마의 석판', '별머리 삼인조', '대리석 드래곤', '마기타우로스', '마지막 방'], '힘의 탑'], [['쌍두 에이비스', '소드 댄서', '네크로포비아', '인덱스', '마지막 방'], '마의 탑']];
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const fmt = n => Number(n).toLocaleString('ko-KR');
  const B = () => { const S = C.S(); if (!S.cr || typeof S.cr !== 'object') S.cr = {}; const b = S.cr; if (!b.L) b.L = { ae: 1, c: 1, f: 1 }; ['nt', 'qs', 'jm'].forEach(k => { if (!b[k] || typeof b[k] !== 'object') b[k] = {}; }); if (!'cfm'.includes(b.k || '-')) b.k = 'c'; b.z = b.z ? 1 : 0; b.u = b.z && b.u ? 1 : 0; if (!(b.bd >= -1 && b.bd <= 2)) b.bd = -1; if (!(b.j >= 0 && b.j <= 23)) b.j = 1; return b; };
  let Q = '';

  function data() {
    if (D || dP) return;
    err = '';
    dP = fetch(C.BASE + 'data/field/cres.json?v=' + C.VER).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { prep(j); D = j; C.draw(); }).catch(() => { dP = null; err = '초승달 자료를 못 받았어요'; C.draw(); });
  }
  function prep(j) {
    j.ev = {}; j.job = {}; j.jobs.forEach(o => (j.job[o.i] = o)); j.lr = {}; j.lore.forEach(o => (j.lr[o.i] = o)); j.mob = {}; j.rec = {};
    j.lore.forEach(o => { if (o.s[0] === 'c') (j.rec['c' + o.s[1]] = j.rec['c' + o.s[1]] || []).push(o); if (o.s[0] === 'f') o.s.slice(1).forEach(i => (j.rec['f' + i] = j.rec['f' + i] || []).push(o)); });
    j.shard = {}; j.jobs.forEach(o => { if (o.s[0][0] === 'c') j.shard[o.s[0]] = o; });
    for (const z of j.zones) {
      z.ces.sort((a, b) => a.y - b.y || a.x - b.x);
      [['c', z.ces], ['f', z.fates]].forEach(([k, L]) => L.forEach((e, i) => { e.k = k; e.key = k + e.id; e.no = i + 1; e.z = z; j.ev[e.key] = e; }));
      z.mobs.forEach(m => { m.k = 'm'; m.key = 'm' + m.b; m.z = z; m.night = !!m.ni; j.mob[m.b] = j.mob[m.b] || m; });
    }
  }
  const zone = () => D.zones[B().z];
  const find = (z, key) => !key ? null : key[0] === 'm' ? z.mobs.find(m => m.key === key) : key[0] === 'n' ? (n => n && { k: 'n', key, n: n[0], t: n[1], x: n[2], y: n[3] })(z.npcs[+key.slice(1)]) : key[0] === 'l' ? (l => l && { k: 'l', key, n: D.lr[l[0]].n, i: l[0], x: l[1], y: l[2], u: l[3] })(z.lore.find(l => l[0] === +key.slice(1))) : (e => e && e.z === z ? e : null)(D.ev[key]);
  const title = e => e.k === 'c' ? e.b || e.n : e.n;
  const E = s => C.esc(s), pill = (c, t) => C.pill(c, t), xy = (x, y) => C.xy(x, y);
  const eln = w => [...(w || '')].map(c => EL[c][0]).join(' · '), el = w => w ? `<span class="pl crel" style="--c:${EL[w[0]][1]}">${eln(w)} 약점</span>` : '';
  const josa = w => (w.charCodeAt(w.length - 1) - 44032) % 28 ? '을' : '를';
  const jic = (o, w) => `<img class="crji" src="${ICO(o.ic)}" alt="" loading="lazy" width="${w}" height="${w}">`;

  /* ---------- 시간 · 날씨 (초승달의 밤은 에오르제아 22시~4시) ---------- */
  const H = 175000, night = ms => { const h = C.etH(ms); return h >= 22 || h < 4; };
  function stat(z, m, now) {
    if (!m.w && !m.night) return { any: true };
    const ok = t => (!m.w || C.wAt(z, t) === m.w) && (!m.night || night(t)), s = Math.floor(now / H) * H;
    if (ok(now)) { let e = s + H; for (let i = 0; i < 400 && ok(e); i++) e += H; return { live: true, until: e }; }
    for (let i = 1; i < 2400; i++) if (ok(s + i * H)) return { next: s + i * H };
    return {};
  }
  function strip(z, now) {
    const s = Math.floor(now / C.P) * C.P, nt = night(now); let cells = '';
    for (let i = 0; i < 8; i++) { const m = s + i * C.P, w = C.wAt(z, m), who = z.mobs.find(o => o.w === w); cells += `<div class="wc${i === 0 ? ' cur' : ''}"${who ? ` title="${E(who.n)}"` : ''}><b class="nw">${WX[w] || ''} ${E(w)}</b><small class="nw">${i === 0 ? '지금' : C.hm(m)}</small></div>`; }
    return `<div class="clk"><div class="cl"><b>${String(C.etH(now)).padStart(2, '0')}:${String(C.etM(now)).padStart(2, '0')}</b><span class="nw">에오르제아 시간</span></div>${nt ? pill('warn', '🌙 밤 마물 시간') : pill('wx', '☀️ 낮')}</div>
      <div class="wbox"><div class="wt"><b class="nw">${E(z.name)} 날씨</b><span class="ka">한 칸 = 실제 23분 20초 · 망자는 22시~4시에만 나와요</span></div><div class="wl">${cells}</div></div>`;
  }

  /* ---------- 목록 ---------- */
  const lv = m => m.l[0] === m.l[1] ? m.l[0] : m.l[0] + '~' + m.l[1];
  const cond = m => (m.w ? pill('wx', (WX[m.w] || '') + ' ' + m.w) : '') + (m.night ? pill('warn', '밤') : '');
  function hit(e, q) {
    if (!q) return true;
    const t = [e.n, e.b, e.d, e.w && e.k === 'm' ? e.w : '', eln(e.e), e.k !== 'm' ? eln(e.w) : '']; if (e.sp) t.push(e.sp[1]); (e.it || []).forEach(i => t.push(i.n)); (D.rec[e.key] || []).forEach(o => t.push(o.n)); if (D.shard[e.key]) t.push('소울 샤드 ' + D.shard[e.key].n);
    return t.some(x => typeof x === 'string' && x.includes(q));
  }
  const inBand = (m, b) => b.bd < 0 || (m.l[0] <= BAND[b.z][b.bd][1] && m.l[1] >= BAND[b.z][b.bd][0]);
  function rows(z) { const b = B(), src = b.k === 'c' ? z.ces : b.k === 'f' ? z.fates : z.mobs.filter(m => inBand(m, b)); return src.filter(e => hit(e, Q.trim())); }
  function listHtml(z, now) {
    const b = B(), L = rows(z), nm = { c: '비상 조우', f: '돌발 임무', m: '마물' };
    const head = `<div class="lh"><span class="ord crk" role="tablist">${['c', 'f', 'm'].map(k => `<button type="button" role="tab" aria-selected="${b.k === k}" class="${b.k === k ? 'on' : ''}" data-rk="${k}">${nm[k]} ${(k === 'c' ? z.ces : k === 'f' ? z.fates : z.mobs).length}</button>`).join('')}</span></div>`
      + (b.k === 'm' ? `<div class="bands crbd"><button type="button" class="lvb${b.bd < 0 ? ' on' : ''}" data-rbd="-1">전체</button>${BN[b.z].map((t, i) => `<button type="button" class="lvb${b.bd === i ? ' on' : ''}" data-rbd="${i}">${t}</button>`).join('')}</div>` : '');
    if (!L.length) return head + '<div class="none">찾는 것이 없어요</div>';
    return head + L.map(e => {
      let l, r2;
      if (e.k === 'm') { l = `<span class="lvn crlv">${lv(e)}</span>`; r2 = el(e.e) + cond(e) + (e.w || e.night ? C.stPill(stat(z, e, now), now) : '') + (e.ce ? pill('ac', '비상 조우를 불러요') : ''); }
      else { l = `<span class="lvn ${e.k === 'c' ? 'crc' : e.pot ? 'crp' : 'crf'}">${e.no}</span>`; r2 = el(e.w) + (e.k === 'c' ? (e.sp ? pill('', e.sp[1] + ' 잡기') : pill('', '저절로 열려요')) + (D.shard[e.key] ? pill('ok', '소울 샤드 ' + D.shard[e.key].n) : '') : e.pot ? pill('ac', '30분마다') : ''); }
      return `<div class="it${b.s === e.key ? ' sel' : ''}"><button type="button" class="ib" data-rs="${e.key}"><span class="r1">${l}<span class="nmn">${E(title(e))}</span></span>${r2 ? `<span class="r2">${r2}</span>` : ''}</button></div>`;
    }).join('');
  }

  /* ---------- 지도 ---------- */
  function mapHtml(z) {
    const b = B(), L = b.L, u = b.u, sel = find(z, b.s), q = Q.trim(), at = (x, y) => C.at(z, x, y), here = o => !!o === !!u;
    const dim = e => (q && !hit(e, q)) || (e.k === 'm' && !inBand(e, b)), cls = (e, c) => `mk nm ${c}${b.s === e.key ? ' sel' : ''}${dim(e) ? ' dim' : ''}`;
    let h = `<div class="map" data-pz="cr:${z.key}${u ? 'u' : ''}"><div class="ml" data-pz-layer><img alt="${E(u ? z.under : z.name)} 지도" src="${C.MAPURL(u ? z.map2 : z.map)}" draggable="false">`;
    h += (u ? z.areas2 : z.areas).map(a => `<span class="mk ar" style="${at(a[1], a[2])}">${E(a[0])}</span>`).join('');
    if (L.box) h += z.box.filter(p => here(p[4])).map(p => `<span class="mk crbx${p[2] ? ' s' : ''}" style="${at(p[0], p[1])}" aria-label="${p[2] ? '은색' : '청동'} 보물상자"></span>`).join('');
    if (L.car) h += z.car.filter(p => here(p[3])).map(p => `<span class="mk crca" style="${at(p[0], p[1])}" aria-label="당근 자리">🥕</span>`).join('');
    Object.keys(z.pot).forEach((k, i) => { if (!u && (L.pot || (sel && sel.key === 'f' + k))) h += z.pot[k].map(p => `<span class="mk crpt p${i}" style="${at(p[0], p[1])}" aria-label="항아리 상자 자리"></span>`).join(''); });
    if (L.ae && !u) h += z.camps.map(a => `<span class="mk ae" style="${at(a[1], a[2])}" aria-label="에테라이트 ${E(a[0])}"></span>`).join('');
    if (!u) h += z.npcs.map((n, i) => L.np || 'n' + i === b.s ? `<span class="mk tr${'n' + i === b.s ? ' on' : ''}" style="${at(n[2], n[3])}" aria-label="${E(n[0])}"></span>` : '').join('');
    h += z.lore.filter(l => here(l[3])).map(l => L.lo || b.s === 'l' + l[0] ? `<button type="button" class="mk nm crlo${b.s === 'l' + l[0] ? ' sel' : ''}${b.nt[l[0]] ? ' dn' : ''}" data-rs="l${l[0]}" style="${at(l[1], l[2])}" aria-label="탐사 지점 ${l[0]}">${l[0]}</button>` : '').join('');
    if (L.m || (sel && sel.k === 'm')) h += z.mobs.filter(m => m.x && here(m.u) && (m === sel || (L.m && inBand(m, b)))).map(m => `<button type="button" class="${cls(m, 'crm')}" data-rs="${m.key}" style="${at(m.x, m.y)};--c:${m.e ? EL[m.e[0]][1] : '#5b5870'}" aria-label="${E(m.n)}">${m.l[0]}</button>`).join('');
    if (!u) {
      h += z.fates.map(f => L.f || f === sel ? `<button type="button" class="${cls(f, f.pot ? 'crp' : 'crf')}" data-rs="${f.key}" style="${at(f.x, f.y)}" aria-label="돌발 임무 ${E(f.n)}">${f.no}</button>` : '').join('');
      h += z.ces.map(c => L.c || c === sel ? `<button type="button" class="${cls(c, 'crc')}" data-rs="${c.key}" style="${at(c.x, c.y)}" aria-label="비상 조우 ${E(title(c))}">${c.no}</button>` : '').join('');
      h += `<span class="mk crbig" style="${at(z.big.x, z.big.y)}" aria-label="${E(z.big.n)}">🗼</span>`;
    }
    if (sel && sel.x && here(sel.u)) h += `<span class="mk tl" style="${at(sel.x, sel.y)}">${E(title(sel))}</span>`;
    return h + '</div><span class="mmsg">지도 불러오는 중…</span></div>';
  }
  const LEG = { ae: ['에테라이트', 'sw-ae'], c: ['비상 조우', 'crsw crc'], f: ['돌발 임무', 'crsw crf'], p: ['마법 항아리', 'crsw crp'], m: ['마물 (숫자 = 레벨)', 'crsw crm'], box: ['은색 상자', 'crsw crbx s'], b2: ['청동 상자', 'crsw crbx'], pot: ['항아리 상자', 'crsw crpt p0'], lo: ['탐사 지점', 'crsw crlo'] };
  function mapCard(z, now) {
    const b = B(), sel = find(z, b.s), L = b.L, lg = ['ae', 'c', 'f', 'p', 'm', 'box', 'b2', 'pot', 'lo'].filter(k => (k === 'p' ? L.f : k === 'b2' ? L.box : L[k]));
    return `<div class="mbar"><span class="pl wt2 nw">${E(b.u ? z.under : z.name)}</span><span class="pl wt2">지식 레벨 ${z.lv}</span><span class="pl wt2">지금 ${E(C.wAt(z, now))}</span>${z.map2 ? `<span class="ord cru"><button type="button" class="${b.u ? '' : 'on'}" data-ru="0">지상</button><button type="button" class="${b.u ? 'on' : ''}" data-ru="1">${E(z.under)}</button></span>` : ''}</div>
      <div class="mrow me"><div class="mbox">${mapHtml(z)}</div>${sel ? popHtml(z, sel, now) : '<div class="phint">목록이나 지도에서 번호를 누르면 여기에 여는 법 · 요령 · 받는 것이 나와요.<br><br>파란 마름모는 에테라이트예요. 가까이 가면 바로 쓸 수 있게 되고, 레벨은 상관없어요.</div>'}</div>
      <div class="mleg">${lg.map(k => `<span><i class="${LEG[k][1]}"></i>${LEG[k][0]}</span>`).join('')}${L.car ? '<span>🥕 당근 자리</span>' : ''}<span>🗼 포크 타워</span></div>
      <div class="crnp"><div class="cap">거점에 있는 사람 (누르면 지도에서 보여요)</div>${z.npcs.map((n, i) => `<button type="button" class="crnb${b.s === 'n' + i ? ' on' : ''}" data-rs="n${i}"><b class="nw">${E(n[0])}</b><span>${E(n[1])}</span>${xy(n[2], n[3])}</button>`).join('')}</div>`;
  }
  // 생김새 사진 (assets/crmob/<마물 이름 번호>.webp) — 없으면 아무것도 안 넣음
  const phFig = (l, c) => l && l.length ? `<div class="${c}">${l.map(p => `<figure><img src="${C.BASE}assets/crmob/${p[0]}.webp?v=${C.VER}" alt="${E(p[1])} 생김새" loading="lazy" draggable="false"><figcaption>${E(p[2] || p[1])}</figcaption></figure>`).join('')}</div>` : '';
  const iti = (o, n) => `<span class="crit"><img src="${ICO(o.ic)}" alt="" loading="lazy" width="24" height="24"><span>${E(o.n)}${n > 1 ? ' ' + n + '개' : ''}</span></span>`;
  const phL = l => (l || []).map(p => [`${C.BASE}assets/crmob/${p[0]}.webp?v=${C.VER}`, p[1]]);
  // 요령 글 → 그림 종류 (글에 적힌 모양 그대로)
  const tipK = t => /줄지어|줄이 이어진/.test(t) ? 'pt' : /고개를 돌/.test(t) ? 'eye' : /먼저 잡|쓰러뜨려야/.test(t) ? 'add' : /동그라미에 여럿/.test(t) ? 'stack' : /서로 떨어/.test(t) ? 'spread' : /탱커/.test(t) ? 'tank' : /밀려나/.test(t) ? 'kb' : /모두에게/.test(t) ? 'all' : /멀수록/.test(t) ? 'far' : /십자/.test(t) ? 'cross' : /네 방향 부채꼴/.test(t) ? 'both'
    : /고리.*(붙|안쪽)|바깥쪽이/.test(t) ? 'ring' : /줄/.test(t) ? 'line' : /부채꼴/.test(t) ? 'fan' : /절반/.test(t) ? 'half' : /앞쪽|앞과 옆/.test(t) ? 'fan' : /여러 개|차례|이어서 떨어|작은 원|한쪽으로/.test(t) ? 'pt' : /원|둘레|둥글|둥근|터져/.test(t) ? 'out' : 'warn';
  // 요령 [기술 이름, 글] → 할 일(…세요)을 굵게, 나머지는 설명으로
  function tipHtml(L) {
    return L.map(([n, t]) => { const s = t.match(/[^.]+\./g).map(x => x.trim().replace(/\.$/, '')), d = s.filter(x => /세요$/.test(x)), b = d.length ? d : s.slice(0, 1), r = s.filter(x => !b.includes(x));
      return `<div class="pm">${C.miIc(tipK(t))}<div>${n ? `<i>${E(n)}</i>` : ''}<b>${b.map(E).join('. ')}</b>${r.length ? `<p>${r.map(E).join('. ')}</p>` : ''}</div></div>`; }).join('');
  }
  // 설명 칸: 여는 법 · 요령 · 받는 것 탭 (모양은 field.js peHtml — 에우레카와 같음)
  function popHtml(z, e, now) {
    const b = B(), pc = e.x ? ` data-px="${C.pct(e.x, z)}" data-py="${C.pct(e.y, z)}"` : '', go = o => C.peHtml(Object.assign({ n: title(e), pc, x: 'data-rx', tabs: [] }, o));
    if (e.k === 'n') return go({ sub: ['거점에 있는 사람'], pills: xy(e.x, e.y), top: `<p>${E(e.t)}</p>` });
    if (e.k === 'l') return go({ no: `<span class="lvn crlo">${e.i}</span>`, sub: ['탐사 지점'], pills: xy(e.x, e.y) + (e.u ? pill('', '지하') : ''), top: `<p>가까이 가서 조사하면 탐사기록 ${e.i}번이 채워져요.</p><div class="rw"><button type="button" class="ck${b.nt[e.i] ? ' on' : ''}" data-rn="${e.i}" aria-pressed="${!!b.nt[e.i]}" aria-label="모음">${b.nt[e.i] ? '✓' : ''}</button><span class="nw">${b.nt[e.i] ? '모았어요' : '아직 안 모았어요'}</span></div>` });
    if (e.k === 'm') {
      const ce = e.ce && D.ev['c' + e.ce];
      return go({ no: `<span class="lvn crlv">${lv(e)}</span>`, sub: ['마물', '레벨 ' + lv(e)], ph: phL(e.ph && [[e.ph, e.n]]), pills: el(e.e) + (cond(e) || pill('', '언제나 있어요')) + (e.w || e.night ? C.stPill(stat(z, e, now), now) : '') + (e.x ? xy(e.x, e.y) : '') + (e.u ? pill('', '지하') : ''),
        top: (e.x ? '' : '<p class="sub">자리는 확인된 뒤에 넣을게요</p>') + (e.ag ? `<p><b class="nw">알아채는 법</b> ${E(AG[e.ag] || e.ag)}</p>` : '') + (e.w ? '<div class="ptp"><p>💡 날씨 마물은 둘레 마물보다 훨씬 세요. 파티로 잡으세요.</p></div>' : ''),
        tabs: [ce ? [0, '여러 마리 잡으면', 0, `<div class="rw">${pill('ac', '비상 조우')}<button type="button" class="crln" data-rs="${ce.key}">${E(title(ce))}</button></div>`] : null] });
    }
    const f = e.k === 'f', x = D.exp[b.z][f ? 0 : 1], sh = D.shard[e.key], some = pill('', '가끔'), row = (h, r) => `<div class="pdr"><span>${h}</span>${r || ''}</div>`;
    const gets = [row(iti(z.cur[0]), `<em class="nw">${f ? 70 : 200}개</em>`), row('서포트 경험치', `<em class="nw">${x}</em>`), ...(e.it || []).map(i => row(iti(i), some)), sh ? row(`<button type="button" class="crfr" data-rj="${sh.i}">${jic(sh, 22)}<span class="nw">소울 샤드: ${E(sh.n)}</span></button>`, some) : '', ...(D.rec[e.key] || []).map(o => row(`탐사기록 ${o.i}. ${E(o.n)}`))].filter(Boolean);
    return go({ no: `<span class="lvn ${f ? (e.pot ? 'crp' : 'crf') : 'crc'}">${e.no}</span>`, sub: !f && e.b ? [e.n] : [], ph: phL(e.ph), pills: pill('ac', f ? '돌발 임무' : '비상 조우') + el(e.w) + xy(e.x, e.y),
      top: `<p>${E(e.d.replace(/\.$/, ''))}.</p>`,
      tabs: [f ? null : [0, '여는 법', 0, `<ol class="pst">${(e.sp ? [`<button type="button" class="crln" data-rs="m${e.sp[0]}">${E(e.sp[1])}</button>${josa(e.sp[1])} 여러 마리 잡으면 열려요`, '한 번 열리면 1시간쯤 쉬어요'] : ['시간이 지나면 저절로 열려요', '한 번 열리면 2시간쯤 쉬어요']).map((t, i) => `<li><u>${i + 1}</u><span>${t}</span></li>`).join('')}</ol>`],
        e.pot ? [1, '하는 법', 0, `<ol class="pst">${['항아리를 지켜요', '끝나면 보물 자리를 찾는 놀이가 시작돼요', '지도의 분홍 점이 상자가 묻힐 수 있는 자리예요'].map((t, i) => `<li><u>${i + 1}</u><span>${t}</span></li>`).join('')}</ol><div class="ptp"><p>💡 두 항아리가 30분마다 번갈아 나와요.</p></div>`] : e.tip ? [1, '요령', e.tip.length, tipHtml(e.tip)] : null,
        [2, '받는 것', gets.length, gets.join('') + (e.ac != null ? `<div class="ptp"><p>💡 아주 드물게 「초승달 마기」 ${AC[e.ac]}가 나와요.</p></div>` : '')]] });
  }
  const AG = { 눈: '앞을 지나가면 봐요. 뒤로 돌아가세요.', 소리: '뛰면 들어요. 가까이서는 걸으세요.', 가까이: '가까이 가면 바로 덤벼요.', 마법: '가까이서 마법을 쓰면 덤벼요.', '소리 · 피': '뛰는 소리와 HP가 낮은 사람에게 덤벼요.' };

  function sideHtml(z, now) {
    const b = B(), n = { ae: z.camps.length, np: z.npcs.length, c: z.ces.length, f: z.fates.length, m: z.mobs.filter(m => m.x).length, box: z.box.length, car: z.car.length, pot: Object.values(z.pot).reduce((a, l) => a + l.length, 0), lo: z.lore.length }, nm = { ae: '에테라이트', np: '거점 사람', c: '비상 조우', f: '돌발 임무', m: '마물', box: '보물상자', car: '당근', pot: '항아리 상자', lo: '탐사 지점' };
    return `<input class="srch" type="search" data-rq placeholder="보스 · 마물 · 약점 · 기록 이름" value="${E(Q)}" aria-label="초승달 섬에서 찾기">
      <div class="lays">${LK.map(k => `<button type="button" class="lay${b.L[k] ? '' : ' off'}" data-rl="${k}" aria-pressed="${!!b.L[k]}"><span class="ck${b.L[k] ? ' on' : ''}">${b.L[k] ? '✓' : ''}</span><span class="nw">${nm[k]}</span><em>${n[k]}</em></button>`).join('')}</div>
      <div class="lst" data-r="list">${listHtml(z, now)}</div>`;
  }

  /* ---------- 처음 가면 · 알아 두기 ---------- */
  const kv = (a, t) => `<div class="kv"><span class="pl ac">${a}</span><span>${t}</span></div>`;
  function firstHtml() {
    const q = D.quests, s = [
      ['들어갈 준비', `「${E(q[0].l[0][1])}」부터 이어서 「${E(q[0].l[2][1])}」까지 마치면 남부가 열려요. 전투 직업 레벨 100, 아이템 레벨 690이 필요해요.`],
      ['서포트 잡 받기', `들어가서 「${E(q[0].l[3][1])}」를 마치면 나이트 · 몽크 · 음유시인을 받아요. 자유직은 처음부터 있어요.`],
      ['에테라이트부터', '탈것을 타고 다섯 곳을 먼저 돌아요. 마물보다 레벨이 낮으면 둘레를 크게 돌아가세요.'],
      ['사람이 모인 곳으로', '비상 조우와 돌발 임무를 따라다니면 지식 레벨과 서포트 경험치, 은화가 함께 쌓여요.'],
      ['크리스탈 효과 챙기기', '지식 크리스탈 옆에서 나이트 · 몽크 · 음유시인 · 무도가의 기술을 한 번씩 쓰면 30분 동안 파티 모두가 좋아져요.'],
      ['은화로 바꾸기', '소울 샤드 1,000개짜리를 먼저 바꾸면 잡이 늘어요. 그다음 장비를 하나씩 바꿔요.'],
      ['지식 레벨 20', `힘의 탑에 들어갈 수 있어요. 「${E(q[0].l[8][1])}」까지 마쳐 두세요.`],
      ['북부로', `힘의 탑을 깨지 않아도 돼요. 「${E(q[1].l[0][1])}」를 마치면 북부가 열리고, 지식 레벨은 40까지 올라요.`]];
    return `<div class="steps">${s.map((x, i) => `<div class="step"><span class="dot">${i + 1}</span><h4>${x[0]}</h4><p>${x[1]}</p></div>`).join('')}</div>`;
  }
  function knowHtml() {
    const a1 = kv('들어가기', '남부와 북부 모두 신기루 마을에서 들어가요.') + kv('레벨', '안에서는 레벨 100, 아이템 레벨 700으로 맞춰져요. 700이 넘는 장비의 마테리아는 안 통해요.') + kv('인원', '한 섬에 72명까지, 한 번에 180분이에요.') + kv('파티', '혼자서도, 8명까지 파티로도 들어가요.') + kv('직업', '섬 안에서 바꿀 수 있어요.') + kv('탈것', '탈 수 있지만 날 수는 없어요.') + kv('나가면', '모은 화폐와 레벨은 그대로 남아요.');
    const a2 = '<p>섬 안에서만 쓰는 레벨이에요. 남부에서는 20까지만 통하고, 북부에서 40까지 올라요. 북부에서 올린 레벨도 남부에서는 20으로 맞춰져요.</p>' + kv('빠른 길', '비상 조우 → 돌발 임무 → 파티로 마물 연속 처치 차례로 많이 줘요.') + kv('연속 처치', '나보다 레벨이 높은 마물을 쉬지 않고 잡으면 경험치가 점점 늘어요. 30번째까지 늘어요.') + kv('파티', '지식 레벨이 3 넘게 차이 나면 연속 처치가 안 돼요. 파티장이 레벨을 맞춰 주세요.') + kv('쓰러지면', '지식 레벨 5부터, 되살아나지 못하고 돌아가면 경험치를 잃어요.') + kv('높은 마물', '레벨 차이가 클수록 내 공격은 약해지고 맞으면 더 아파요.');
    const a3 = '<ol class="ol"><li>지도에 표시가 뜨면 3분 안에 파란 원 안으로 들어가요. 신청은 필요 없어요.</li><li>원이 닫히면 싸움이 시작돼요. 늦으면 못 들어가요.</li><li>장판을 맞을 때마다 받는 피해가 계속 늘어요. 한 번 맞았으면 더 조심하세요.</li><li>끝나면 가끔 15분 동안 공격이 강해지는 효과를 받아요.</li></ol>' + kv('약점', '보스마다 불 · 얼음 · 번개 · 바람 약점이 있어요. 맞는 서포트 잡 마법을 쓰면 더 아파요.');
    const a4 = kv('은색 · 청동', '섬 곳곳에 있고 사람마다 따로 열어요. 비상 조우나 돌발 임무가 끝나면 다시 차요.') + kv('당근', '상자에서 가끔 재물당근이 나와요. 갉아 먹은 당근 자리에서 쓰면 토끼가 나와 황금 상자를 줘요.') + kv('마법 항아리', '두 자리에서 30분마다 번갈아 나와요. 끝난 뒤 묻힌 상자를 찾아요. 한 번에 20명까지 받아요.');
    const a5 = kv('쾌청 10%', '초승달 봄') + kv('흐림 15%', '초승달 드루바') + kv('비 10%', '초승달 무스') + kv('환영 15%', '초승달 미믹') + kv('환시 5%', '초승달 광대') + kv('맑음 45%', '날씨 마물이 없어요.') + kv('신기루', '포크 타워가 열릴 때만 오는 날씨예요.') + '<p class="note">날씨 마물은 금화(북부는 백금화)를 더 많이 줘요. 망자는 에오르제아 22시부터 4시까지만 나와요.</p>';
    const a6 = '<ul class="ul"><li>지식 크리스탈 효과를 안 받고 나가요. 30분마다 다시 걸어야 해요.</li><li>레벨이 낮은데 길 한가운데로 뛰어요. 소리를 듣는 마물 옆에서는 걸으세요.</li><li>파란 원 끝에 서 있다가 닫히는 순간 밀려나요. 안쪽에 서 있으세요.</li><li>잡을 자꾸 바꿔 경험치가 흩어져요. 하나씩 통달하는 편이 빨라요.</li><li>은화가 가득 찬 채로 계속 모아요. 거점에 들를 때마다 쓰세요.</li><li>힘의 탑에서 도적보다 앞서 걸어요. 함정을 밟으면 살릴 기회가 줄어요.</li><li>쓰러지자마자 돌아가요. 잠깐 기다리면 되살려 주는 사람이 많아요.</li></ul>';
    return C.acc('cr-in', '🚪 들어가기 · 규칙', a1, true) + C.acc('cr-lv', '📈 지식 레벨', a2, true) + C.acc('cr-ce', '🔥 비상 조우', a3) + C.acc('cr-bx', '🎁 상자 · 당근 · 항아리', a4) + C.acc('cr-wx', '🌦️ 날씨와 밤 마물', a5) + C.acc('cr-no', '⚠️ 자주 하는 실수', a6);
  }

  /* ---------- 서포트 잡 ---------- */
  const how = o => { const s = o.s; if (s[0] === 's') return '처음부터 있어요'; if (s[0] === 'q') return `퀘스트 「${E(D.quests[0].l[3][1])}」`; if (s[0] === 'b') { const c = curOf(s[1]); return `${E(c.n)} ${fmt(s[2])}개`; } const e = D.ev[s[0]]; return `비상 조우 <button type="button" class="crln" data-rgo="${e.key}">${E(title(e))}</button>에서 가끔`; };
  const curOf = i => D.shops.map(s => s.cur).find(c => c.id === i);
  const sec = v => v >= 60 && v % 60 === 0 ? v / 60 + '분' : v + '초';
  function jobHtml() {
    const b = B(), o = D.job[b.j], n = Object.keys(b.jm).length, sum = o.x.reduce((a, v) => a + v, 0);
    const G = [['처음 받는 잡', x => 'sq'.includes(x.s[0])], ['남부에서 얻어요', x => !'sq'.includes(x.s[0]) && !(x.s[0] === 'b' ? x.s[1] > 50000 : +x.s[0].slice(1) > 48)], ['북부에서 얻어요', x => !'sq'.includes(x.s[0]) && (x.s[0] === 'b' ? x.s[1] > 50000 : +x.s[0].slice(1) > 48)]];
    return `<div class="crhd"><h3 class="nw">🎭 서포트 잡 ${D.jobs.length}</h3>${pill(n ? 'ok' : '', `통달 ${n}/24 · 주는 피해 +${n * 2}%`)}${lz('job', '잡 배우기')}</div>
      <p>지금 직업에 하나를 더 얹어 쓰는 섬 전용 잡이에요. 끝까지 키우면 「통달」이 되고, 하나마다 주는 피해가 2% 늘어요.</p>
      <div class="crup"><b class="nw">뭐부터 키울까요?</b><ol><li><button type="button" class="crln" data-rj="1">나이트</button> 레벨 2 <span class="sub">받는 피해 10% 감소</span></li><li><button type="button" class="crln" data-rj="6">음유시인</button> 레벨 2 <span class="sub">서포트 경험치 10% 증가</span></li><li><button type="button" class="crln" data-rj="3">몽크</button> 레벨 3 <span class="sub">이동 속도 증가</span></li><li><button type="button" class="crln" data-rj="15">무도가</button> 레벨 2 <span class="sub">주는 피해 2% 증가</span></li><li>그다음은 하나씩 통달</li></ol><p>앞의 넷은 지식 크리스탈 옆에서 쓰면 파티 모두에게 30분 동안 걸려요. 자유직을 15까지 올리면 「탐구심」 한 번으로 네 가지를 모두 걸 수 있어요.</p></div>
      <div class="crjw"><div>${G.map(g => `<div class="cap">${g[0]}</div><div class="crjg">${D.jobs.filter(g[1]).map(x => `<button type="button" class="crjb${x.i === b.j ? ' on' : ''}${b.jm[x.i] ? ' ms' : ''}" data-rj="${x.i}" aria-pressed="${x.i === b.j}">${jic(x, 36)}<span class="nw">${E(x.n)}</span></button>`).join('')}</div>`).join('')}</div>
      <div class="crjd"><div class="crj1">${jic(o, 52)}<div><h4 class="nw">${E(o.n)}</h4><p>${E(o.t)}</p></div><button type="button" class="crms${b.jm[o.i] ? ' on' : ''}" data-rjm="${o.i}" aria-pressed="${!!b.jm[o.i]}"><span class="ck${b.jm[o.i] ? ' on' : ''}">${b.jm[o.i] ? '✓' : ''}</span><span class="nw">통달</span></button></div>
        <div class="crtg">${o.g.map(t => pill('ac', t)).join('')}${pill('', `가장 높은 레벨 ${o.mx}`)}${sum ? pill('', `통달까지 ${fmt(sum)}`) : ''}</div>
        <div class="rw ka"><b class="nw">얻는 법</b> <span>${how(o)}</span></div>${o.i === 0 ? '<div class="rw ka sub">다른 잡을 하나 통달할 때마다 레벨이 1씩 올라요.</div>' : `<div class="crxp">${o.x.map((v, i) => `<span><small>레벨 ${i + 2}</small>${fmt(v)}</span>`).join('')}</div>`}
        ${o.a.map(a => `<div class="crak"><img src="${ICO(a[2])}" alt="" loading="lazy" width="40" height="40"><div><b>${E(a[1])}</b><span class="crps">${pill('ac', '레벨 ' + a[0])}${a[3] ? pill('', '재사용 ' + sec(a[3])) : ''}</span><p>${a[4].map(E).join('<br>')}</p></div></div>`).join('')}
        ${o.p.length ? `<div class="cap crtc">저절로 붙는 특성</div>${o.p.map(t => `<div class="crak"><img src="${ICO(t[2])}" alt="" loading="lazy" width="40" height="40"><div><b>${E(t[1])}</b><span class="crps">${pill('ac', '레벨 ' + t[0])}</span><p>${t[3].map(E).join('<br>')}</p></div></div>`).join('')}` : ''}
        ${o.bl ? `<div class="cap crtc">배우는 마물 (확인된 것만)</div>${o.bl.map(l => `<div class="rw ka"><b class="nw">${E(l[0])}</b> <button type="button" class="crln" data-rgo="${l[3]}">${E(l[1])}</button> <span class="sub nw">레벨 ${l[2]}</span></div>`).join('')}` : ''}</div></div>`;
  }

  /* ---------- 퀘스트 · 포크 타워 · 화폐 · 기록 ---------- */
  function questHtml() {
    const b = B();
    return D.quests.map((g, i) => { const dn = g.l.filter(q => b.qs[q[0]]).length;
      return C.acc('cr-q-' + g.k, `${['🌙', '❄️'][i]} ${E(g.n)} <span class="pl">${dn}/${g.l.length}</span>`, g.l.map((q, j) => `<div class="crq${b.qs[q[0]] ? ' dn' : ''}"><button type="button" class="ck${b.qs[q[0]] ? ' on' : ''}" data-rqs="${q[0]}" aria-pressed="${!!b.qs[q[0]]}" aria-label="${E(q[1])} 마침">${b.qs[q[0]] ? '✓' : ''}</button><div><b>${j + 1}. ${E(q[1])}</b><p><span class="nw">${E(q[3])}</span> · <span class="nw">${E(q[2])}</span> ${xy(q[4], q[5])}</p>${q[7] ? `<p>${E(q[7])}</p>` : ''}${q[6] ? `<p class="un">🔓 ${E(q[6])}</p>` : ''}</div></div>`).join(''), true); }).join('');
  }
  function raidHtml() {
    const b = B(), r = D.raids[b.r | 0] || D.raids[0], i = D.raids.indexOf(r), bs = r.b.length ? r.b : [];
    return `<div class="crhd"><h3 class="nw">🗼 포크 타워</h3>${lz('raid', '보스 요령 배우기')}</div><div class="bands crrt">${D.raids.map((x, k) => `<button type="button" class="lvb${k === i ? ' on' : ''}" data-rr="${k}">${E(x.n.replace('포크 타워: ', ''))}</button>`).join('')}</div>
      <div class="crrd"><div class="ddi"><h4>${E(r.n)}</h4><div class="ddw">${pill('ac', '지식 레벨 ' + r.lv + '부터')}${pill('', r.p)}</div>${phFig(r.ph, 'crrp')}${r.l.map(l => kv(E(l[0]), E(l[1]))).join('')}</div>
      <div class="ddi"><h4>받는 것</h4>${r.get.map(g => `<div class="crgt">${iti(g[0])}<span class="sub ka">${E(g[1])}</span></div>`).join('')}</div>
      ${bs.map((o, k) => `<div class="ddi"><h4>${k + 1}. ${E(o.n)}</h4><ul class="mech crme">${o.m.map(t => `<li>${t[0] ? `<b class="nw">${E(t[0])}</b> ` : ''}${E(t[1])}</li>`).join('')}</ul></div>`).join('')}
      ${bs.length ? '' : `<div class="ddi"><h4>보스</h4><p>마의 탑과 같은 넷이 나와요. 먼저 마의 탑에서 익히고 오세요.</p></div>`}</div>`;
  }
  function shopHtml() {
    const g = D.gear, m = g.m, st = (o, k) => `<div class="ddi"><h4>${E(o.n)}</h4><div class="ddw">${pill('ac', '아이템 레벨 ' + o.il)}${pill('', '한 부위 ' + fmt(o.p) + '개')}</div><p>${E(o.cur.n)}로 바꿔요. 섬 안에서 주는 능력치가 한 번 올릴 때마다 커져요.</p><ul class="crup2">${o.st.map(s => `<li><b class="nw">+${s[0]}</b> ${Object.entries(s[1]).map(([a, c]) => iti(m[a], c[c.length - 1])).join('')}</li>`).join('')}</ul>${k ? '<p>+1이나 +2로 올린 남부 장비는 같은 단계의 북부 장비로 바로 바꿀 수 있어요.</p>' : ''}</div>`;
    return `<h3 class="nw h3l">🪙 화폐와 장비</h3><div class="crrd">${st(g.s, 0)}${st(g.n, 1)}</div>
      ${D.shops.map((s, i) => C.acc('cr-sh' + i, `<img class="crci" src="${ICO(s.cur.ic)}" alt="" width="24" height="24" loading="lazy">${E(s.cur.n)} <span class="pl">${s.z ? '북부' : '남부'}</span>`, `<p>${CUR[s.cur.id]}</p>` + s.g.map(x => (x[0] ? `<h5>${E(x[0])}</h5>` : '') + `<div class="crsh">${x[1].map(r => `<div>${iti(r[0].n.startsWith('하이') ? { ...r[0], n: r[0].n + ' (종류마다)' } : r[0], r[1])}<em class="nw">${fmt(r[2])}</em></div>`).join('')}</div>`).join(''))).join('')}`;
  }
  const CUR = { 45043: '남부의 비상 조우와 돌발 임무에서 받아요.', 45044: '남부에서 나보다 높은 마물을 연속으로 잡으면 나와요.', 47868: '힘의 탑 상자에서 나와요.', 51975: '북부의 비상 조우와 돌발 임무에서 받아요.', 51976: '북부에서 나보다 높은 마물을 연속으로 잡으면 나와요.', 51977: '마의 탑과 극 마의 탑 상자에서 나와요.' };
  function recHow(o) {
    const s = o.s, ln = k => { const e = D.ev[k]; return `<button type="button" class="crln" data-rgo="${k}">${E(title(e))}</button>`; };
    if (s[0] === 'q') return `${pill('ok', '퀘스트')} <span class="ka">${E(s[1])}</span>`;
    if (s[0] === 'v') return `${pill('ok', '신기루 마을')} ${xy(s[1], s[2])}`;
    if (s[0] === 'p') return `${pill('ac', '탐사 지점')} <button type="button" class="crln" data-rgo="l${o.i}" data-gz="${s[1]}">${s[1] ? '북부' : '남부'}</button> ${xy(s[2], s[3])}`;
    if (s[0] === 'c') return `${pill('', '비상 조우')} ${ln('c' + s[1])}`;
    if (s[0] === 'f') return `${pill('', '돌발 임무')} <span class="ka">마법 항아리 넷</span>`;
    return `${pill('warn', RT[s[1]][1])} <span class="ka">${E(RT[s[1]][0][s[2]])}</span>`;
  }
  function noteHtml() {
    const b = B(), dn = D.lore.filter(n => b.nt[n.i]).length, G = [['남부', 1, 30], ['북부', 31, 60]];
    return `<div class="crhd"><h3 class="nw">📖 탐사기록</h3>${pill(dn === 60 ? 'ok' : '', dn + '/60')}<span class="ord"><button type="button" class="${b.nl ? '' : 'on'}" data-rnl="0">모두</button><button type="button" class="${b.nl ? 'on' : ''}" data-rnl="1">안 모은 것</button></span></div><p>섬의 이야기를 모으는 책이에요. 탐사 지점은 가서 조사하면 바로, 비상 조우와 포크 타워의 기록은 가끔 나와요.</p>
      ${G.map(g => { const L = D.lore.filter(n => n.i >= g[1] && n.i <= g[2] && !(b.nl && b.nt[n.i])); return L.length ? `<h4 class="bt4">${g[0]} <span class="pl">${g[1]}~${g[2]}</span></h4><div class="crnt">${L.map(n => `<div class="crn${b.nt[n.i] ? ' dn' : ''}"><button type="button" class="ck${b.nt[n.i] ? ' on' : ''}" data-rn="${n.i}" aria-pressed="${!!b.nt[n.i]}" aria-label="${E(n.n)} 모음">${b.nt[n.i] ? '✓' : ''}</button><div><b class="ka">${n.i}. ${E(n.n)}</b><div>${recHow(n)}</div></div></div>`).join('')}</div>` : ''; }).join('') || '<div class="none">60개를 모두 모았어요!</div>'}`;
  }

  /* ---------- 전체 ---------- */
  function html(now) {
    if (!D) { data(); return `<div class="card"><div class="none">${err ? err + ' <button type="button" class="bt gh" data-rre>다시 받기</button>' : '초승달 자료 받는 중…'}</div></div>`; }
    const b = B(), z = zone(); if (b.s && !find(z, b.s)) b.s = '';
    return `<div class="crx"><div class="lecbar"><div><b class="nw">🌙 초승달 섬이 처음이라면</b><span class="sub">${LECT}</span></div><button type="button" class="lecgo" data-crlec="1">📖 강의 시작</button></div>
      <div class="zbar crz" role="tablist" aria-label="초승달 구역">${D.zones.map((x, i) => `<button type="button" role="tab" aria-selected="${!b.bx && i === b.z}" class="zt${!b.bx && i === b.z ? ' on' : ''}" data-rz="${i}"><span class="nw">${E(x.name)}</span><i>레벨 ${x.lv}</i></button>`).join('')}<button type="button" role="tab" aria-selected="${!!b.bx}" class="zt${b.bx ? ' on' : ''}" data-rzx><span class="nw">상자 확률</span></button></div>${b.bx ? '<div data-bxx="cr"><div class="card"><div class="none">상자 확률 화면 받는 중…</div></div></div>' : `
      <div class="card now" data-r="strip">${strip(z, now)}</div>
      <div class="grid"><div class="card side">${sideHtml(z, now)}</div><div class="card mapc" data-r="map">${mapCard(z, now)}</div></div>
      <div class="row2"><div class="card"><h3 class="nw h3l">🧭 처음 가면 이 순서로${lz('first', '그림으로 보기')}</h3>${firstHtml()}</div><div class="card"><h3 class="nw">📘 알아 두기</h3>${knowHtml()}</div></div>
      <div class="card ba" data-r="job">${jobHtml()}</div>
      <div class="card ba"><h3 class="nw">📜 퀘스트 순서</h3><div class="crqg" data-r="quest">${questHtml()}</div></div>
      <div class="card ba" data-r="raid">${raidHtml()}</div>
      <div class="card ba">${shopHtml()}</div>
      <div class="card ba" data-r="note">${noteHtml()}</div>
      <div class="card ba crrel"><div><h3 class="nw">🗡️ 팬텀 웨폰</h3><p>초승달 섬을 돌면 함께 만들 수 있는 유물 무기예요. 돌발 임무와 비상 조우에서 나오는 데미아트마가 재료예요. 단계마다 모을 것은 퀘스트 페이지에 정리해 두었어요.</p></div><button type="button" class="bt" data-rgq>유물 무기 보러 가기</button></div>`}</div>`;
  }
  /* 📖 입문 강의 — field-crdeck.js 를 누를 때만 받아 옴 · data-crlec: 처음 열 장 또는 부 이름 */
  const LECT = '10부 57장 · 그림을 넘기면서 하나씩 따라가는 첫 탐사';
  const lz = (n, t) => `<button type="button" class="lecz" data-crlec="${n}">📖 ${t}</button>`;
  let dkP = null;
  function deckJs() {
    if (window.JamCrDeck) return Promise.resolve();
    return dkP || (dkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = C.BASE + 'field-crdeck.js?v=' + C.VER; s.onload = () => (window.JamCrDeck ? ok() : no(new Error('강의를 못 열었어요'))); s.onerror = () => { s.remove(); no(new Error('강의를 못 받았어요')); }; document.head.appendChild(s); }).catch(e => { dkP = null; throw e; }));
  }
  const relic = () => { try { sessionStorage.setItem('jamkeon.quest.go', 'phantom'); } catch (e) {} if (window.JamHub) window.JamHub.go('quest'); };
  function lecture(btn) {
    if (document.querySelector('.jlec') || !C.can('field.cr')) return;
    const start = btn.dataset.crlec, t0 = btn.dataset.t0 || (btn.dataset.t0 = btn.textContent);
    if (!window.JamCrDeck) btn.textContent = '강의 여는 중…';
    deckJs().then(() => { btn.textContent = t0; if (!document.querySelector('.jlec')) window.JamCrDeck.open({ base: C.BASE, start: +start || window.JamCrDeck.at[start] || 1, go: relic }); })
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
    const sd = r.querySelector('.side'); if (sd) { const l = sd.querySelector('.lst'), y = l ? l.scrollTop : 0; sd.innerHTML = sideHtml(z, now); const n = sd.querySelector('.lst'); if (n) n.scrollTop = y; C.slide(); }
    const mp = r.querySelector('[data-r="map"]'); if (!mp) return;
    const img = mp.querySelector('.map img'); mp.innerHTML = mapCard(z, now);
    const n = mp.querySelector('.map img'); if (img && n && img.getAttribute('src') === n.getAttribute('src')) { n.replaceWith(img); mp.querySelector('.map').classList.add('ok'); }
    C.wire();
  }
  function select(key, from) {
    const b = B(), z = zone(); b.s = b.s === key && from === 'pin' ? '' : key;
    const e = find(z, b.s); if (e && z.map2) b.u = e.u ? 1 : 0;
    if (e && 'cfm'.includes(e.k) && from !== 'list') { if (b.k !== e.k) b.k = e.k; if (e.k === 'm' && !inBand(e, b)) b.bd = -1; }
    C.save(); redo();
    const r = C.root(), it = r.querySelector('.it.sel'), ls = r.querySelector('.side .lst');
    if (e && from !== 'list' && it && ls && ls.scrollHeight > ls.clientHeight) ls.scrollTop = it.offsetTop - ls.offsetTop - 80;
    if (e && e.k === 'n' && window.JamPZ && window.JamPZ.set) { const m = r.querySelector('.map'), x = C.pct(e.x, z) / 100, y = C.pct(e.y, z) / 100, k = 5; if (m) window.JamPZ.set(m, k, x * k - .5, y * k - .5); }
    const mc = r.querySelector('.mapc'), q = mc && mc.getBoundingClientRect(); if (e && from !== 'pin' && q && (q.top < 0 || q.top > innerHeight * .5)) mc.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function goKey(key) { // 다른 구역이면 먼저 옮겨서 고름
    const s = B(), i = D.zones.findIndex(z => find(z, key)); if (i < 0) return; if (i !== s.z) { s.z = i; s.u = 0; s.bd = -1; s.s = ''; C.draw(); } select(key, 'link');
  }
  function click(b) {
    const d = b.dataset, s = B();
    if (d.rre != null) { data(); C.draw(); return true; }
    if (!D) return false;
    if (d.rzx != null) { s.bx = 1; s.s = ''; C.save(); C.draw(); return true; }
    if (d.rz != null) { s.bx = 0; s.z = +d.rz; s.u = 0; s.s = ''; s.bd = -1; Q = ''; C.save(); C.draw(); return true; }
    if (d.ru != null) { s.u = +d.ru; const e = find(zone(), s.s); if (e && !!e.u !== !!s.u) s.s = ''; if (s.u) s.L.m = 1; C.save(); redo(); return true; }
    if (d.rs) { select(d.rs, b.classList.contains('nm') ? 'pin' : b.classList.contains('ib') ? 'list' : 'link'); return true; }
    if (d.rgo) { goKey(d.rgo); return true; }
    if (d.rx != null) { s.s = ''; C.save(); redo(); return true; }
    if (d.rk) { s.k = d.rk; s.s = ''; s.L[d.rk] = 1; C.save(); redo(); return true; }
    if (d.rl) { s.L[d.rl] = s.L[d.rl] ? 0 : 1; C.save(); redo(); return true; }
    if (d.rbd != null) { s.bd = +d.rbd; s.L.m = 1; C.save(); redo(); return true; }
    if (d.rj != null) { s.j = +d.rj; C.save(); part('job', jobHtml()); const r = C.root(), e = b.classList.contains('crjb') ? (innerWidth <= 900 ? r.querySelector('.crjd') : null) : r.querySelector('[data-r="job"] .crjd'); if (e) { const q = e.getBoundingClientRect(); if (q.top < 0 || q.top > innerHeight * .6) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return true; }
    if (d.rjm != null) { if (s.jm[d.rjm]) delete s.jm[d.rjm]; else s.jm[d.rjm] = 1; C.save(); part('job', jobHtml()); return true; }
    if (d.rr != null) { s.r = +d.rr; C.save(); part('raid', raidHtml()); C.slide(); return true; }
    if (d.rqs) { if (s.qs[d.rqs]) delete s.qs[d.rqs]; else s.qs[d.rqs] = 1; C.save(); part('quest', questHtml()); return true; }
    if (d.rn) { if (s.nt[d.rn]) delete s.nt[d.rn]; else s.nt[d.rn] = 1; C.save(); part('note', noteHtml()); if (b.closest('.pop') || s.L.lo) redo(); return true; }
    if (d.rnl != null) { s.nl = +d.rnl; C.save(); part('note', noteHtml()); return true; }
    if (d.rgq != null) { relic(); return true; }
    if (d.crlec != null) { lecture(b); return true; }
    return false;
  }
  function input(t) {
    if (!D || !t.dataset || t.dataset.rq == null) return false;
    Q = t.value; const r = C.root(), ls = r.querySelector('[data-r="list"]'), b = B(); if (ls) ls.innerHTML = listHtml(zone(), Date.now()); C.slide();
    r.querySelectorAll('.map .mk.nm').forEach(p => { const e = find(zone(), p.dataset.rs), q = Q.trim(); if (e && e.k !== 'l') p.classList.toggle('dim', (!!q && !hit(e, q)) || (e.k === 'm' && !inBand(e, b))); }); return true;
  }
  // 겹치는 번호를 화면에서만 조금 벌림 (확대하면 제자리로)
  function spread(map) {
    const N = [...map.querySelectorAll('.mk.nm')], P = N.concat([...map.querySelectorAll('.mk.ae,.mk.crbig')]); if (!N.length) return;
    N.forEach(p => { p.style.marginLeft = p.style.marginTop = ''; });
    const R = map.getBoundingClientRect(), o = P.map(p => { const r = p.getBoundingClientRect(), x = r.left + r.width / 2 - R.left, y = r.top + r.height / 2 - R.top; return { p, x, y, r: r.width / 2, x0: x, y0: y, fix: !p.classList.contains('nm') }; });
    for (let t = 0; t < 20; t++) { let mv = false; for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) { const a = o[i], b = o[j], need = a.r + b.r - 1; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= need || (a.fix && b.fix)) continue; if (d < .5) { dx = 1; dy = -.6; d = Math.hypot(dx, dy); } const s = (need - d) / d, sa = a.fix ? 0 : b.fix ? s : s / 2, sb = b.fix ? 0 : a.fix ? s : s / 2; a.x -= dx * sa; a.y -= dy * sa; b.x += dx * sb; b.y += dy * sb; mv = true; } if (!mv) break; }
    o.forEach(a => { if (a.fix) return; const dx = a.x - a.x0, dy = a.y - a.y0, d = Math.hypot(dx, dy); if (d < .6) return; const m = Math.min(1, 24 / d); a.p.style.marginLeft = (dx * m * 2).toFixed(1) + 'px'; a.p.style.marginTop = (dy * m * 2).toFixed(1) + 'px'; });
  }

  const X = '.jfd .crx ';
  const CSS = `
@media(max-width:520px){.jfd .crx .zbar.crz.crz{grid-template-columns:repeat(3,auto)}}
${X}.card.ba{margin-top:16px}${X}.pl.pl{height:24px;line-height:24px;font-size:13px;padding:1px 9px 0}${X}.xy.xy{height:22px;line-height:22px;font-size:13px;padding:1px 7px 0}${X}.wt span,${X}.cl span,${X}.cap,${X}.wc small,${X}.mleg,${X}.lay em,${X}.zt i,${X}.mmsg{font-size:13px}${X}.wc b{font-size:14px}${X}.lvb.lvb{height:30px;line-height:30px;font-size:13.5px}${X}.ord.ord button{height:28px;line-height:28px;font-size:13px;padding:1px 10px 0}
${X}.lecbar .sub{font-size:14px}${X}.lecz{font-size:13.5px}${X}.card p,${X}.bd,${X}.phint,${X}.none,${X}.step p,${X}.mech,${X}.kv{font-size:14px;line-height:22px}${X}.tip,${X}.note.note{font-size:14px;line-height:22px}${X}.st{font-size:14px}${X}.fk .pl{margin-left:0}${X}.kv .pl{margin-top:-1px}${X}.bd h5{font-size:14px}${X}.phint{line-height:22px}
${X}.lvn.lvn{width:30px;height:24px;line-height:24px;font-size:13px;padding-top:1px}${X}.lvn.crlv{width:auto;min-width:30px;padding:1px 6px 0}${X}.r2{padding-left:0}${X}.nmn{font-size:14.5px}${X}.step .dot.dot{font-size:13px;line-height:24px;padding-top:2px}${X}.bt.bt{height:34px;line-height:34px;font-size:14px;padding-top:.5px}${X}.step h4{font-size:15px}
${X}.crel{background:color-mix(in srgb,var(--c) 14%,transparent);color:color-mix(in srgb,var(--c) 82%,var(--tx))}
${X}.lvn:is(.crc,.crf,.crp,.crlo){color:#fff}${X}.crc{background:#b3324a!important}${X}.crf{background:#2f6fb5!important}${X}.crp{background:#b0561c!important}${X}.crlo{background:#1f7d6c!important}
${X}.mk.nm{font-size:11.5px;padding-top:1px}${X}.mk.nm.crc{border-radius:8px;z-index:3}${X}.mk.nm.crm{background:var(--c);width:22px;height:22px;z-index:1;border-width:1.5px}${X}.mk.nm.crlo{border-radius:6px;width:22px;height:22px}${X}.mk.nm.sel.sel{width:32px;height:32px;font-size:13px;z-index:4}${X}.mk.nm.crlo.dn{opacity:.55}
${X}.mk.ar{font-size:12px}${X}.mk.tl{font-size:13px;height:24px;line-height:24px;padding:1px 9px 0;z-index:5}
${X}.mk.crbx{width:11px;height:9px;border-radius:2px;background:#a5652f;border:1.5px solid #3b2412;pointer-events:none}${X}.mk.crbx.s{background:#e8eef8;border-color:#44506a}${X}.mk.crca{font-size:14px;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}${X}.mk.crpt{width:10px;height:10px;border-radius:50%;background:#ff7fb0;border:1.5px solid #5c1435;pointer-events:none}${X}.mk.crpt.p1{background:#ffd1e2}
${X}.mk.crbig{width:28px;height:28px;border-radius:50%;background:#1d1a2b;font-size:15px;border:2px solid #ffd76a;pointer-events:none}
${X}.crsw{width:12px;height:12px;border-radius:50%;display:inline-block;flex:none}${X}.crsw.crc,${X}.crsw.crlo{border-radius:3px}${X}.crsw.crm{background:#5b5870}${X}.crsw.crbx{width:13px;height:10px;border-radius:2px;background:#a5652f;border:1.5px solid #3b2412}${X}.crsw.crbx.s{background:#e8eef8;border-color:#44506a}${X}.crsw.crpt{background:#ff7fb0;border:1.5px solid #5c1435}
${X}.crk{margin:0;width:100%}${X}.ord.crk.crk button{flex:1;height:32px;line-height:32px}${X}.crbd{width:100%;margin-top:4px}${X}.cru{margin-left:auto}
${X}.side .lst{max-height:590px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}${X}.side .lh{position:sticky;top:0;background:var(--card);z-index:2;padding-top:2px}
${X}.crnp{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px;margin-top:14px}${X}.crnp .cap{grid-column:1/-1;margin:0}${X}.crnb{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;flex-wrap:wrap;gap:2px 8px;padding:8px 11px;border-radius:12px;background:var(--in);border:1px solid var(--ln);font-size:14px;line-height:22px}${X}.crnb span:not(.xy){color:var(--sub);word-break:keep-all;font-size:13px}${X}.crnb .xy{margin-left:auto}${X}.crnb.on{border-color:var(--ac);background:var(--acb)}
${X}.ph1 [data-rx]{margin-left:auto}${X}.ph1 b{white-space:normal;line-height:21px}
${X}.crln{all:unset;cursor:pointer;color:var(--act);font-weight:700;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--ln);word-break:keep-all}${X}.crln:hover{text-decoration-color:currentColor}
${X}.crfr{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;height:32px;padding:0 10px 0 6px;border-radius:9px;background:var(--soft);font-weight:700;font-size:13px;color:var(--tx)}${X}.crfr:hover{background:var(--acb)}
.jfd .crx :is(.crln,.crfr,.crnb,.crjb,.crms,.px):focus-visible{outline:2px solid var(--ac);outline-offset:2px}
${X}.crme li{margin:5px 0}${X}.crit{display:inline-flex;align-items:center;gap:7px;color:var(--tx);font-weight:600;font-size:14px;min-width:0;line-height:20px;word-break:keep-all}${X}.crit img{object-fit:contain;flex:none}
${X}.crph figure{flex:1}${X}.crph img{object-fit:contain}.jfd .crx :is(.crph,.crrp) figcaption{position:absolute;left:6px;bottom:6px;height:24px;line-height:24px;padding:1px 9px 0;box-sizing:border-box;border-radius:12px;background:rgba(20,17,30,.78);color:#fff;font-size:13px;font-weight:600;max-width:calc(100% - 12px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${X}.crrp{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;margin:10px 0}${X}.crrp figure{position:relative;margin:0;min-width:0;height:120px;border-radius:12px;overflow:hidden;background:#17151f}${X}.crrp img{display:block;width:100%;height:100%;object-fit:contain}
${X}.crhd{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin-bottom:8px}${X}.crhd h3{margin:0}${X}.crhd .lecz{margin-left:auto}${X}.crhd .ord{margin-left:0}
${X}.crup{background:var(--soft);border-radius:16px;padding:12px 16px;margin:12px 0 14px}${X}.crup ol{margin:6px 0 0;padding:0;list-style:none;counter-reset:n;display:flex;flex-wrap:wrap;gap:6px}${X}.crup li{counter-increment:n;background:var(--in);border:1px solid var(--ln);border-radius:12px;padding:6px 12px;font-size:14px;line-height:22px}${X}.crup li:before{content:counter(n) ". ";color:var(--act);font-weight:800}${X}.crup li .sub{font-size:13px;margin-left:4px}
${X}.crjw{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:20px;align-items:start}${X}.crjw .cap{margin:12px 0 6px}${X}.crjw>div>.cap:first-child{margin-top:0}
${X}.crjg{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px}${X}.crjb{all:unset;cursor:pointer;box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 4px 8px;border-radius:14px;background:var(--in);border:1px solid var(--ln);font-weight:700;font-size:13.5px;line-height:18px;transition:transform .15s,border-color .15s}${X}.crjb:hover{transform:translateY(-2px)}${X}.crjb.on{border-color:var(--ac);background:var(--acb);color:var(--act)}${X}.crjb.ms:after{content:"✓";position:absolute;right:6px;top:6px;width:18px;height:18px;border-radius:50%;background:var(--ok);color:#fff;font:900 11px/18px system-ui;text-align:center}
${X}.crjd{background:var(--in);border:1px solid var(--ln);border-radius:18px;padding:16px 18px;min-width:0;scroll-margin-top:80px}${X}.crj1{display:flex;align-items:center;gap:12px}${X}.crj1 h4{margin:0;font-size:19px;line-height:26px}${X}.crj1 p{margin:0}${X}.crms{all:unset;cursor:pointer;margin-left:auto;display:inline-flex;align-items:center;gap:7px;height:36px;box-sizing:border-box;padding:0 12px 0 8px;border-radius:12px;background:var(--soft);font-weight:700;font-size:14px;flex:none}${X}.crms.on{background:var(--okb);color:var(--okt)}
${X}.crtg{display:flex;gap:5px;flex-wrap:wrap;margin:12px 0 4px}${X}.crjd .rw{margin-top:8px;font-size:14px}${X}.crxp{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0 4px}${X}.crxp span{display:flex;flex-direction:column;align-items:center;padding:5px 11px;border-radius:10px;background:var(--soft);font-weight:700;font-size:14px;line-height:19px;font-variant-numeric:tabular-nums;white-space:nowrap}${X}.crxp small{font-size:13px;color:var(--sub);font-weight:600}
${X}.crak{display:flex;gap:12px;padding:12px 0 10px;border-top:1px solid var(--ln);margin-top:10px}${X}.crak+.crak{margin-top:0}${X}.crak>img{border-radius:9px;flex:none;background:var(--soft)}${X}.crak>div{min-width:0}${X}.crak b{font-size:15px;margin-right:8px;white-space:nowrap}${X}.crak p{margin:4px 0 0}${X}.crps{display:inline-flex;gap:4px;flex-wrap:wrap;vertical-align:middle}${X}.crjd .crtc{margin:14px 0 -4px}
${X}.crqg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 34px;align-items:start}${X}.crqg>.acc{border-top:0}${X}.crq{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--ln)}${X}.crq:first-child{border-top:0}${X}.crq b{color:var(--tx);font-size:14.5px;word-break:keep-all}${X}.crq p{margin:2px 0 0!important}${X}.crq .un{color:var(--okt);font-weight:600}${X}.crq.dn b{color:var(--sub);text-decoration:line-through}
${X}.crrt{margin-bottom:12px}${X}.crrd{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:12px;align-items:start}${X}.crrd h4{font-size:16px}${X}.crrd .kv:first-of-type{border-top:0}${X}.crgt{display:flex;flex-direction:column;gap:2px;padding:9px 0;border-top:1px solid var(--ln)}${X}.crgt .sub{padding-left:31px;font-size:13.5px}${X}.crup2{list-style:none;margin:8px 0 0;padding:0}${X}.crup2 li{display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px;padding:7px 0;border-top:1px solid var(--ln)}${X}.crup2 li>b{min-width:26px;color:var(--act)}${X}.crci{margin-right:7px;vertical-align:-6px;object-fit:contain}
${X}.crsh{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:5px;margin-bottom:10px}${X}.crsh>div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border-radius:10px;background:var(--in);border:1px solid var(--ln);min-width:0}${X}.crsh em{font-style:normal;font-weight:800;color:var(--act);font-size:14px}
${X}.crnt{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}${X}.crn{display:flex;gap:11px;align-items:flex-start;padding:11px 13px;border-radius:14px;background:var(--in);border:1px solid var(--ln);min-width:0}${X}.crn>div{min-width:0;font-size:14px;line-height:22px;color:var(--sub)}${X}.crn b{color:var(--tx);font-size:14.5px}${X}.crn>div>div{margin-top:5px}${X}.crn.dn{opacity:.62}
${X}.crrel{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}${X}.crrel>div{flex:1;min-width:240px}
@media(max-width:1100px){${X}.side .lst{max-height:520px}${X}.crqg{grid-template-columns:1fr}}
@media(max-width:900px){${X}.crjw,${X}.crrd{grid-template-columns:minmax(0,1fr)}}
@media(max-width:520px){${X}.mk.nm{width:21px;height:21px;font-size:10px}${X}.mk.nm.crm,${X}.mk.nm.crlo{width:18px;height:18px;font-size:9px}${X}.mk.nm.sel.sel{width:28px;height:28px;font-size:12px}${X}.mk.ar{font-size:10px}${X}.mk.crbx{width:8px;height:7px}${X}.mk.crca{font-size:11px}${X}.mk.crpt{width:7px;height:7px}${X}.mk.crbig{width:22px;height:22px;font-size:12px}
${X}.crnp,${X}.crnt,${X}.crsh{grid-template-columns:minmax(0,1fr)}${X}.ord.crk.crk button{padding:1px 2px 0;font-size:13px}${X}.crjg{grid-template-columns:repeat(4,minmax(0,1fr))}${X}.crjb{padding:8px 0 7px;font-size:13px;letter-spacing:-.03em}${X}.crhd .lecz{margin-left:0}${X}.crjd{padding:14px 12px}${X}.crrd .ddi{padding:13px 12px}${X}.zt{height:50px}${X}.h3l{flex-wrap:wrap}}
`;
  let css = null;
  function init(ctx) { C = ctx; if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); } }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'field' || o.tab !== 'cr' || !D || !C || !C.root() || !C.root().querySelector('[data-r="job"]')) return; window.JamOpenAt = null; const s = B(), fl = q => { const e = C.root().querySelector(q); if (e) window.JamHub.flash(e); };
    if ('cfm'.includes(o.kind || '-')) { s.z = o.z ? 1 : 0; s.u = 0; s.s = ''; s.bd = -1; s.k = o.kind; s.L[o.kind] = 1; Q = ''; C.save(); C.draw(); select(o.kind + o.id, 'link'); setTimeout(() => fl('.it.sel'), 60); }
    else if (o.kind === 'j') { s.j = +o.id || 0; C.save(); part('job', jobHtml()); fl('[data-r="job"] .crjd'); }
    else if (o.kind === 'n') { s.nl = 0; part('note', noteHtml()); const b = C.root().querySelector(`[data-r="note"] [data-rn="${+o.id}"]`); if (b) window.JamHub.flash(b.parentNode); }
    else if (o.kind === 'r') { s.r = Math.max(0, D.raids.findIndex(r => r.n === o.n)); C.save(); part('raid', raidHtml()); C.slide(); fl('[data-r="raid"]'); }
  }
  addEventListener('jam:openat', openAt);
  window.JamFieldCr = { init, html, tick, click, input, spread, openAt };
})();
