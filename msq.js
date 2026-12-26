/* 📖 메인퀘스트 (퀘스트 게시판의 탭) — 한 줄 노선도(어디까지 왔나 · 무엇이 열리나) + 장마다 이야기 읽기
 *   window.JamMsq.mount(el, {toast}) / unmount() — quest.js 가 탭을 처음 누를 때 이 파일을 받아 부름 · 권한 quest.msq
 *   자료: data/msq/msq.json (tools/msq-build.py · 퀘스트 · 장 · 열리는 것 · 사진 짝 I) · data/msq/story.json (장마다 줄거리 · 사람 · 곳 · sp 1 = 스포일러)
 *   저장: { c 시작 도시 1~3 (0 = 아직 안 고름), q 마지막으로 마친 퀘스트 번호(0 = 없음), h 스포일러 가리기 0|1, u 고친 때 }
 *         이 브라우저(jamkeon.quest.msq) + 로그인하고 권한 quest.sync 가 「쓰기」면 계정(/api/msq · 나중에 고친 것이 이김)
 *   바로 열기: JamHub.open('quest', { tab: 'msq', ch: 장 번호 }) → 그 장 이야기
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now()), KEY = 'jamkeon.quest.msq', RM = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CITY = ['', '그리다니아', '림사 로민사', '울다하'], BIG = 'dtj';
  const TN = { d: '던전', t: '토벌전', r: '레이드', a: '연합', u: '절', o: '특수', z: '지역', f: '비행', m: '탈것', e: '감정 표현', y: '기능', j: '직업', b: '우호부족', c: '단골손님', w: '무기', h: '이야기' };
  const OO = '<svg viewBox="0 0 20 20" class="ic" aria-hidden="true"><circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>', CK = '<svg viewBox="0 0 20 20" class="ic" aria-hidden="true"><path pathLength="1" d="M4.5 10.5l3.7 3.7 7.3-8.4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>', LK = '<svg viewBox="0 0 20 20" class="ic" aria-hidden="true"><path d="M6.5 9V6.8a3.5 3.5 0 0 1 7 0V9M5 9h10v7.5H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>', BM = '<svg viewBox="0 0 20 20" class="ic" aria-hidden="true"><path d="M5.5 3h9v14l-4.5-3.5L5.5 17z" fill="currentColor"/></svg>', AR = d => `<svg viewBox="0 0 20 20" class="ic" aria-hidden="true"><path d="${d > 0 ? 'M7.5 4.5L13 10l-5.5 5.5' : 'M12.5 4.5L7 10l5.5 5.5'}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  let D = null, T = null, root = null, toast = null, PATH = [], AT = new Map(), CH = [], pos = 0, ro = null, wid = 0;
  let ui = null; // { ep 보는 편, ch 아래 목록에 보는 장(칸), rd 읽는 장(칸 · -1 = 노선도), pop 연 역(PATH 칸), mv 위치 옮기기 창, map 지도, rv 가려도 열어 본 장, op 폰에서 펼친 장, all }
  /* ---------- 저장 (이 브라우저 + 계정) ---------- */
  const AU = () => window.JamAuth, uid = () => { const a = AU(), u = a && a.active && a.ready && a.user; return u && a.msqGet && a.can('quest.sync') === 'w' ? String(u.id) : ''; };
  const okS = o => ({ c: [1, 2, 3].includes(o && o.c) ? o.c : 0, q: Number.isInteger(o && o.q) && o.q >= 65536 && o.q < 1e5 ? o.q : 0, h: o && o.h === 0 ? 0 : 1, u: +(o && o.u) || 0 });
  let st = okS({}), acc = '', srv = 0, sv = '', pT = 0, busy = false, again = 0;
  const lk = () => acc ? KEY + '.u' + acc : KEY, rd = () => { try { return JSON.parse(localStorage.getItem(lk())) || {}; } catch (e) { return {}; } }, wr = () => { try { localStorage.setItem(lk(), JSON.stringify(st)); } catch (e) {} };
  const svTx = () => acc ? sv === 'er' ? '계정에 못 넣었어요 · 이 브라우저에는 있어요' : sv === 'ok' ? '내 계정에 저장돼요' : '계정에 저장하는 중이에요' : '이 브라우저에만 저장돼요', svUp = () => { const e = root && root.querySelector('.sv'); if (e) e.textContent = svTx(); };
  function save() { st.u = Date.now(); wr(); if (acc) { sv = 'wt'; svUp(); clearTimeout(pT); pT = setTimeout(push, 600); } }
  async function push() {
    if (!acc) return; if (busy) { again = 1; return; } busy = true; const id = acc, sent = JSON.stringify(st); let more = 0;
    try { const r = await AU().msqSave({ d: st, s: srv }); if (acc === id) { srv = r.t || 0; if (r.x) { const f = okS(r.d); if (f.u > st.u) { st = f; wr(); reset(); draw(); sv = 'ok'; } else more = 1; } else { sv = 'ok'; if (JSON.stringify(st) !== sent) more = 1; } } }
    catch (e) { if (acc === id) { if (e.status === 404 || e.status === 403) { acc = ''; sv = ''; wr(); } else sv = 'er'; } }
    busy = false; svUp(); if (acc && (more || again)) { again = 0; clearTimeout(pT); pT = setTimeout(push, 300); }
  }
  function loadSt() {
    acc = ''; const loc = okS(rd()); acc = uid(); const own = okS(rd()); st = own.u >= loc.u ? own : loc; srv = 0; sv = ''; if (!acc) return; const id = acc; sv = 'wt';
    AU().msqGet().then(r => { if (acc !== id) return; srv = r.t || 0; const f = okS(r.d); if (f.u > st.u) { st = f; wr(); if (D) { reset(); draw(); } } else if (st.u > f.u) push(); sv = 'ok'; svUp(); }, e => { if (acc !== id) return; if (e.status === 404 || e.status === 403) { acc = ''; sv = ''; } else sv = 'er'; svUp(); });
  }
  function reAu() { const n = uid(); if (n === acc) return; loadSt(); if (D) { reset(); draw(); } }
  /* ---------- 자료 → 내가 걷는 길 ---------- */
  const get = f => fetch(`./data/msq/${f}.json?v=${VER}`).then(r => { if (!r.ok) throw 0; return r.json(); });
  const load = () => D && T ? Promise.resolve() : Promise.all([get('msq'), get('story')]).then(([a, b]) => { D = a; T = b; });
  function path() { // 고른 도시의 길만 · 하나만 하는 퀘스트 묶음은 한 칸으로
    const c = st.c || 1; PATH = []; AT = new Map(); CH = []; const grp = new Map(); D.V.forEach(([ids], i) => ids.forEach(q => grp.set(q, i))); const seen = new Map();
    D.C.forEach((x, i) => {
      if (x[8] && x[8] !== c) return; const a = PATH.length;
      for (const q of D.Q.slice(x[5], x[5] + x[6])) { const g = grp.get(q[0]); if (g !== undefined && seen.has(g)) { AT.set(q[0], seen.get(g)); continue; } if (g !== undefined) seen.set(g, PATH.length); AT.set(q[0], PATH.length); PATH.push({ id: q[0], n: g === undefined ? q[1] : q[1].replace(/\((쌍사당|흑와단|불멸대)\)$/, ''), lv: q[2], npc: g === undefined ? D.N[q[4]] : '', p: D.P[q[5]], x: q[6], y: q[7], ch: CH.length, alt: g === undefined ? 0 : D.V[g][1], A: (D.A[q[0]] || []).filter(r => g === undefined || r[0] !== 'j'), S: D.S[q[0]] || [] }); }
      CH.push({ no: x[0], ep: x[1], pt: x[2], l0: x[3], l1: x[4], a, b: PATH.length, i: CH.length, t: T.C[x[0]].t, s: T.C[x[0]], fork: x[8] });
    });
    pos = st.q && AT.has(st.q) ? AT.get(st.q) + 1 : 0;
  }
  const curC = () => CH[Math.min(pos < PATH.length ? PATH[pos].ch : CH.length - 1, CH.length - 1)];
  const done = c => pos >= c.b, hid = c => !!st.h && c.i > curC().i && !ui.rv.has(c.i); // 아직 안 간 장
  const lvT = c => c.l0 === c.l1 ? `레벨 ${c.l0}` : `레벨 ${c.l0}~${c.l1}`;
  const epN = i => D.E[i][0], numIn = c => c.i - CH.findIndex(x => x.ep === c.ep) + 1, title = c => hid(c) ? `${epN(c.ep)} ${numIn(c)}장` : c.t;
  const hideU = (r, c) => hid(c) && 'tzjo'.includes(r[0]); // 이름만 봐도 스포일러인 것
  const uName = (r, c) => hideU(r, c) ? '이름 가림' : r[0] === 'f' ? `${r[1]} 비행` : r[1];
  const sortU = a => [...a].sort((x, y) => 'durtajzfymeobcwh'.indexOf(x[0]) - 'durtajzfymeobcwh'.indexOf(y[0]));
  const pic = r => { const d = (r[0] === 'd' || r[0] === 't' ? r[3] : r[5]) || []; for (const i of d) if (D.I[i]) return `./assets/raids/${D.I[i][0]}.webp`; return ''; };
  const pill = (k, x) => `<span class="k k-${k}">${x || TN[k] || k}</span>`;
  const pct = () => PATH.length ? pos / PATH.length * 100 : 0;
  function reset() { path(); const c = curC(); ui = { ep: c.ep, ch: c.i, rd: -1, pop: -1, mv: false, map: false, rv: new Set(), op: new Set([c.i]), all: false, qs: '' }; }
  /* ---------- 위쪽: 얼마나 왔나 ---------- */
  function top() {
    const xs = D.X.map((n, x) => { const cs = CH.filter(c => D.E[c.ep][1] === x), a = cs[0].a, b = cs[cs.length - 1].b; return { n, x, a, b, w: Math.max(0, Math.min(1, (pos - a) / (b - a))) }; }), cx = xs.findIndex(x => pos < x.b), sx = D.E[ui.ep][1], nx = xs[cx];
    return `<section class="m-all"><div class="n"><b>${pos.toLocaleString()}개 완료</b><span>${cx < 0 ? '메인퀘스트를 끝까지 마쳤어요' : `전체 ${PATH.length.toLocaleString()}개 · ${esc(nx.n)} 끝까지 ${nx.b - pos}개`}</span></div>
      <div class="ov">${xs.map(x => `<button type="button" class="x${x.x === sx ? ' on' : ''}" data-m="x" data-i="${x.x}" style="flex:${x.b - x.a} 1 0" aria-pressed="${x.x === sx}" aria-label="${esc(x.n)} ${Math.round(x.w * 100)}% 완료 · 퀘스트 ${x.b - x.a}개"><span class="bar"><i style="width:${x.w * 100}%"></i>${x.x === cx ? `<u style="left:${x.w * 100}%"></u>` : ''}</span><span class="t"><b>${esc(nar() && wid < 700 ? x.n.split(' ')[0].replace(/의$/, '') : x.n)}</b></span></button>`).join('')}</div></section>
      <div class="m-ep">${D.E.map((e, i) => e[1] === sx ? `<button type="button" class="${i === ui.ep ? 'on' : ''}" data-m="ep" data-i="${i}" aria-pressed="${i === ui.ep}">${esc(e[0])}${CH.filter(c => c.ep === i).every(done) ? CK : ''}</button>` : '').join('')}<span class="sv">${svTx()}</span><button type="button" class="msw${st.h ? ' on' : ''}" data-m="h" role="switch" aria-checked="${!!st.h}"><i></i>스포일러 가리기</button></div>`;
  }
  /* ---------- 처음 한 번: 도시 · 어디까지 ---------- */
  function setup() {
    const first = !st.c, L = ui.qs.replace(/\s/g, ''), hit = L.length > 1 ? PATH.map((q, i) => [q, i]).filter(([q]) => q.n.replace(/\s/g, '').includes(L)).slice(0, 8) : [];
    return `<section class="m-set"><div class="mhd"><h2>${first ? '어디까지 했어요?' : '지금 위치 바꾸기'}</h2>${first ? '' : `<button type="button" class="b2" data-m="mv">닫기</button>`}</div>
      <div class="r"><span class="lb">시작한 도시</span><div class="ct">${[1, 2, 3].map(i => `<button type="button" class="${st.c === i ? 'on' : ''}" data-m="c" data-i="${i}" aria-pressed="${st.c === i}">${CITY[i]}</button>`).join('')}</div></div>
      ${first ? '' : `<div class="r"><span class="lb">지금 하는 퀘스트</span><div class="fi"><input type="search" value="${esc(ui.qs)}" placeholder="퀘스트 이름을 적어 주세요" aria-label="지금 하는 퀘스트 이름" autocomplete="off"><div class="hits">${hits(hit, L)}</div></div></div>
      <div class="r"><span class="lb">통째로 마쳤으면</span><div class="ct"><button type="button" data-m="go" data-i="0">이제 시작</button>${D.X.map((n, x) => { const b = CH.filter(c => D.E[c.ep][1] === x).pop().b; return `<button type="button" data-m="go" data-i="${b}">${esc(n)} 끝</button>`; }).join('')}</div></div>`}</section>`;
  }
  const hits = (h, L) => h.length ? h.map(([q, i]) => `<button type="button" data-m="go" data-i="${i}"><b>${esc(q.n)}</b><span>${esc(CH[q.ch].pt)} · 레벨 ${q.lv}</span></button>`).join('') : L.length > 1 ? '<p>그 이름의 메인퀘스트가 없어요</p>' : '';
  /* ---------- 오른쪽: 지금 할 것 · 다음에 열리는 곳 · 이야기 ---------- */
  const place = q => q.alt ? ['', '클래스마다 받는 곳이 달라요', '도시마다 받는 곳이 달라요', '총사령부마다 받는 곳이 달라요'][q.alt] : `${esc(q.npc)} · ${esc(q.p && q.p[0])} <span class="co">${q.x.toFixed(1)}, ${q.y.toFixed(1)}</span>`;
  function qmap(q) { if (q.alt || !q.p || !q.p[1]) return ''; const s = q.p[2] / 100, f = v => ((v - 1) * s / 41 * 100).toFixed(2); return `<div class="mqm" data-pz="msq:${q.id}"><div data-pz-layer><img src="https://v2.xivapi.com/api/asset/map/${q.p[1]}" alt="${esc(q.p[0])} 지도" decoding="async" draggable="false"><i style="left:${f(q.x)}%;top:${f(q.y)}%"></i></div></div>`; }
  function nowB() {
    const q = PATH[pos]; if (!q) return `<div class="now"><small>지금 할 퀘스트</small><h2>끝까지 왔어요</h2><p>새 메인퀘스트가 나오면 여기에 이어져요.</p><div class="mbt"><button type="button" class="b2" data-m="back">한 칸 되돌리기</button><button type="button" class="b2" data-m="mv">위치 바꾸기</button></div></div>`;
    return `<div class="now"><small>지금 할 퀘스트 · 레벨 ${q.lv}</small><h2>「${esc(q.n)}」</h2><p>${place(q)}</p>${ui.map ? qmap(q) : ''}<button type="button" class="b1" data-m="next">${CK}여기까지 했어요</button><div class="mbt">${q.alt || !q.p || !q.p[1] ? '' : `<button type="button" class="b2" data-m="map" aria-pressed="${ui.map}">${ui.map ? '지도 접기' : '지도 보기'}</button>`}${pos ? '<button type="button" class="b2" data-m="back">한 칸 되돌리기</button>' : ''}<button type="button" class="b2" data-m="mv">위치 바꾸기</button></div></div>`;
  }
  function nextB() {
    let i = pos; while (i < PATH.length && !PATH[i].A.some(r => 'dtzj'.includes(r[0]))) i++; if (i >= PATH.length) return '';
    const q = PATH[i], c = CH[q.ch], l = sortU(q.A).filter(r => 'dtzj'.includes(r[0])), r = l[0], p = hideU(r, c) ? '' : pic(r);
    return `<div class="nx"><small>다음에 열리는 곳 · ${i === pos ? '이 퀘스트를 마치면' : `퀘스트 ${i - pos + 1}개 뒤`}</small>${p ? `<img src="${p}?v=${VER}" alt="" loading="lazy" decoding="async">` : ''}${l.slice(0, 3).map(r => `<div class="r">${pill(r[0])}<b>${esc(uName(r, c))}</b></div>`).join('')}</div>`;
  }
  const got = c => done(c) || !st.h ? c.s.s.length : hid(c) ? 0 : Math.max(1, Math.ceil((pos - c.a) / (c.b - c.a) * c.s.s.length)); // 이 장 이야기를 몇 토막까지 보여 주나 (한 만큼)
  function stB() { const c = curC(), k = pos > c.a || c.i === 0 ? c : CH[c.i - 1], s = k.s.s.slice(0, got(k)).filter(x => done(k) || !st.h || !x.sp), x = s[s.length - 1] || k.s.s[0]; return `<div class="sy"><small>${pos ? '지금까지 이야기' : '이야기의 시작'}</small><p>${esc((pos ? x : k.s.s[0]).x)}</p><button type="button" class="b2 w" data-m="rd" data-i="${k.i}">이야기 읽기</button></div>`; }
  /* ---------- 노선도 (넓은 화면) ---------- */
  let cx2 = null; const tw = (t, s) => { cx2 = cx2 || document.createElement('canvas').getContext('2d'); cx2.font = s; return cx2.measureText(t).width; };
  const stOf = c => { const o = []; for (let i = c.a; i < c.b; i++) if (PATH[i].A.length || PATH[i].S.length) o.push(i); return o; };
  function rowsOf() { const cs = CH.filter(c => c.ep === ui.ep), rs = []; for (const c of cs) { const n = stOf(c).filter(i => PATH[i].A.some(r => 'dtzj'.includes(r[0]))).length, l = rs[rs.length - 1]; if (l && l.cs.length < 2 && l.n + n <= 4 && l.cs[0].b - l.cs[0].a < 20 && c.b - c.a < 20) { l.cs.push(c); l.n += n; } else rs.push({ cs: [c], n }); } return rs; }
  function map() {
    const W = Math.max(560, wid - 2), L = 92, R = W - 92, C = 80, GP = 160, F = '700 15px "Pretendard Variable",Pretendard,sans-serif', rs = rowsOf(), Y = i => 116 + i * GP, H = Y(rs.length - 1) + 92, end = rs[rs.length - 1], hasNext = end.cs[end.cs.length - 1].i < CH.length - 1;
    let s = '', h = '', here = null; const off = 'var(--off)', on = 'var(--v2)', P = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w || 9}" fill="none" stroke-linecap="round"/>`; let base = '', lit = '', dots = '', nodes = '';
    rs.forEach((r, ri) => {
      const a = r.cs[0].a, b = r.cs[r.cs.length - 1].b, n = b - a, y = Y(ri), dir = ri % 2 ? -1 : 1, X = v => dir > 0 ? v : W - v, des = i => L + 60 + (i - a + .5) / n * (R - L - 90);
      // 역: 이름 붙일 것부터 자리 잡기
      const S = []; r.cs.forEach(c => stOf(c).forEach(i => { const u = sortU(PATH[i].A), top = u.slice(0, 1); S.push({ i, c, u, top, big: u.some(z => BIG.includes(z[0])), mid: u.some(z => 'zfm'.includes(z[0])), w: 24 }); }));
      let room = R - L - 40 - S.length * 24; const lab = (z, k) => k > 1 ? Math.max(...z.u.slice(0, 2).map(u => tw(uName(u, z.c), F) + tw(TN[u[0]], '700 12px "Pretendard Variable",Pretendard,sans-serif') + 22)) : Math.max(tw(uName(z.u[0], z.c), F) + 4, 54);
      for (const pass of ['big', 'mid', 'u']) for (const z of S) { if (z.lab || !z.u.length || !(pass === 'u' ? 1 : z[pass])) continue; const w = lab(z, 1); if (room - w < (pass === 'big' ? -30 : 0)) continue; z.lab = 1; z.w = w + 16; room -= w - 8; }
      for (const z of S) if (z.lab && z.u.length > 1) { const w = lab(z, 2) + 16, m = Math.max(0, w - z.w); if (m <= room) { room -= m; z.w += m; z.top = z.u.slice(0, 2); } }
      let lo = L + 4; S.forEach(z => { z.x = Math.max(des(z.i), lo + z.w / 2); lo = z.x + z.w / 2; }); let hi = R + 34; for (let k = S.length; k--;) { const z = S[k]; z.x = Math.min(z.x, hi - z.w / 2); hi = z.x - z.w / 2; }
      // 퀘스트 자리: 역 사이를 고르게
      const an = [[a - 1, L - 6], ...S.map(z => [z.i, z.x]), [b, R + 6]], at = i => { let k = 0; while (k < an.length - 2 && an[k + 1][0] < i) k++; const [i0, x0] = an[k], [i1, x1] = an[k + 1]; return x0 + (x1 - x0) * (i - i0) / Math.max(1, i1 - i0); };
      const x0 = ri ? L : L - 40, x1 = ri < rs.length - 1 || hasNext ? R : R + 10; base += P(`M${X(x0)} ${y}H${X(x1)}`, off); if (ri < rs.length - 1) base += P(`M${X(R)} ${y}a${C} ${C} 0 0 ${dir > 0 ? 1 : 0} 0 ${GP}`, off);
      if (pos > a) { const full = pos >= b, px = full ? x1 : at(pos); lit += P(`M${X(x0)} ${y}H${X(px)}`, on); if (full && ri < rs.length - 1) lit += P(`M${X(R)} ${y}a${C} ${C} 0 0 ${dir > 0 ? 1 : 0} 0 ${GP}`, on); }
      const si = new Set(S.map(z => z.i)); for (let i = a; i < b; i++) if (!si.has(i) && i !== pos) dots += `<circle cx="${X(at(i)).toFixed(1)}" cy="${y}" r="2.2" fill="var(--cd)"/>`;
      S.forEach(z => {
        const x = X(z.x), dn = z.i < pos, cl = `${dn ? ' d' : ''}${hid(z.c) ? ' off' : ''}${ui.pop === z.i ? ' on' : ''}`, ex = z.u.length - z.top.length, cu = z.i === pos;
        nodes += z.u.length ? `<circle cx="${x}" cy="${y}" r="${z.big ? 10 : 7.5}" fill="var(--cd)" stroke="${dn ? 'var(--v)' : 'var(--of2)'}" stroke-width="${z.big ? 5 : 4}"${cu ? ' opacity="0"' : ''}/>` : `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--cd)" stroke="${dn ? 'var(--v)' : 'var(--of2)'}" stroke-width="3"${cu ? ' opacity="0"' : ''}/>`;
        const nm = z.u.length ? z.u.map(u => uName(u, z.c)).join(', ') : `부가 콘텐츠 ${z.i < pos || !hid(z.c) ? z.S || PATH[z.i].S.length : ''}개`;
        h += `<button type="button" class="st${z.lab ? '' : ' nl'}${cl}" data-m="pop" data-i="${z.i}" style="left:${x.toFixed(1)}px;top:${y}px;width:${z.lab ? z.w - 6 : 26}px" aria-label="${esc(nm)}"${z.lab ? '' : ` title="${esc(nm)}"`}>${z.lab ? `<span class="lbx${z.top.length > 1 ? ' two' : ''}">${z.top.map(u => `<span class="ln">${pill(u[0])}<b>${esc(uName(u, z.c))}</b></span>`).join('')}${ex > 0 ? `<em>외 ${ex}개</em>` : ''}</span>` : ''}</button>`;
      });
      if (pos >= a && pos < b) here = { x: X(at(pos)), y };
      r.cs.forEach((c, k) => { const fx = k ? at(c.a) - 8 : L - 26; if (k) nodes += `<path d="M${X(fx)} ${y - 11}v22" stroke="var(--cd)" stroke-width="5"/>`; c._x = X(fx); c._y = y; c._d = dir; });
    });
    if (hasNext) { const ri = rs.length - 1, y = Y(ri), dir = ri % 2 ? -1 : 1, X = v => dir > 0 ? v : W - v; base += P(`M${X(R)} ${y}H${X(R + 44)}`, off); }
    if (here) s = `<circle class="pul" cx="${here.x}" cy="${here.y}" r="24" fill="var(--rose)" opacity=".160"/><circle cx="${here.x}" cy="${here.y}" r="12" fill="var(--cd)" stroke="var(--rose)" stroke-width="8"/>`;
    let hb = null; if (here) { const nw = Math.min(250, tw(`「${PATH[pos].n}」`, F) * 1.04 + 10), x = Math.max(nw / 2 + 10, Math.min(W - nw / 2 - 10, here.x)); hb = { a: x - nw / 2, b: x + nw / 2, y: here.y }; h += `<div class="here" style="left:${x}px;top:${here.y + 25}px;max-width:250px"><b>지금 여기</b><span>「${esc(PATH[pos].n)}」</span></div>`; }
    rs.forEach(r => r.cs.forEach((c, k) => { const t = title(c), w = Math.min(290, Math.max(tw(t, '700 17px "Gowun Batang",serif') + 26, 150)); let x = c._x; const hit = () => hb && hb.y === c._y && (c._d > 0 ? x < hb.b + 14 && x + w > hb.a - 14 : x > hb.a - 14 && x - w < hb.b + 14); if (hit()) x = c._d > 0 ? hb.b + 18 : hb.a - 18; if (c._d > 0 ? x + w > W - 6 : x - w < 6) return; h += `<button type="button" class="cn${c._d < 0 ? ' r' : ''}${done(c) ? ' d' : ''}" data-m="ch" data-i="${c.i}" style="${c._d < 0 ? `right:${W - x}px` : `left:${x}px`};top:${c._y + 20}px;max-width:290px"><b>${esc(t)}</b><span>${lvT(c)} · ${done(c) ? '완료' : `퀘스트 ${c.b - c.a}개`}</span></button>`; }));
    return { W, H, html: `<svg width="${W}" height="${H}" aria-hidden="true">${base}${lit}${dots}${nodes}${s}</svg>${h}` };
  }
  /* ---------- 역을 누르면: 여기서 열리는 것 ---------- */
  const duOf = r => ('dt'.includes(r[0]) ? r[3] : r[5]) || [];
  function link(r, c) { if (hideU(r, c)) return ''; const d = duOf(r), x = d.map(i => D.I[i]).find(Boolean); return `${x && x[1] ? `<button type="button" class="b3" data-m="gd" data-r="${esc(x[0])}">공략</button>` : ''}${d.length ? `<button type="button" class="b3" data-m="un" data-d="${d[0]}">여는 길</button>` : ''}`; }
  function detail(i) {
    const q = PATH[i], c = CH[q.ch], hq = hid(c), so = q.S;
    return `<div class="dt"><div class="mhd"><small>${i < pos ? '마친 퀘스트' : i === pos ? '지금 할 퀘스트' : `퀘스트 ${i - pos}개 뒤`} · 레벨 ${q.lv}</small><b>${hq ? '이름 가림' : `「${esc(q.n)}」`}</b></div>
      ${q.A.length ? `<ul>${sortU(q.A).map(r => { const p = 'dt'.includes(r[0]) && !hideU(r, c) ? pic(r) : ''; return `<li>${p ? `<img src="${p}?v=${VER}" alt="" loading="lazy">` : ''}<span class="tx">${pill(r[0])}<b>${esc(uName(r, c))}</b></span>${link(r, c)}</li>`; }).join('')}</ul>` : ''}
      ${so.length && !hq ? `<h4>이제 받을 수 있는 부가 퀘스트로 열리는 곳 ${so.length}개</h4><ul class="s">${sortU(so).slice(0, 8).map(r => `<li><span class="tx">${pill(r[0])}<b>${esc(r[1])}</b></span>${link(r, c)}</li>`).join('')}</ul>${so.length > 8 ? `<button type="button" class="b2 w" data-m="more" data-i="${c.i}">${so.length - 8}개 더 보기</button>` : ''}` : ''}</div>`;
  }
  /* ---------- 장: 퀘스트 목록 + 이 장에서 열리는 부가 콘텐츠 ---------- */
  const qrow = (i, nm) => { const q = PATH[i], u = sortU(q.A).filter(r => 'dtzjf'.includes(r[0]))[0] || q.A[0]; return `<button type="button" class="q${i < pos ? ' d' : i === pos ? ' cur' : ''}" data-m="set" data-i="${i}" aria-label="${esc(nm ? q.n : '퀘스트')} ${i < pos ? '완료' : '까지 했어요'}"><i>${CK}</i><span>${nm ? esc(q.n) : `퀘스트 ${i - CH[q.ch].a + 1}`}</span>${u ? pill(u[0]) : ''}</button>`; };
  function side(c) { const m = []; for (let i = c.a; i < c.b; i++) PATH[i].S.forEach(r => m.push([r, i])); return m; }
  function subs(c) {
    if (hid(c)) return ''; const m = side(c).sort((x, y) => 'durtajzfymeobcwh'.indexOf(x[0][0]) - 'durtajzfymeobcwh'.indexOf(y[0][0])); if (!m.length) return ''; const l = ui.all ? m : m.slice(0, 9);
    return `<div class="sub"><h4>메인 말고, 이 장부터 받을 수 있는 퀘스트로 열리는 곳 <em>${m.length}</em></h4><div class="sg">${l.map(([r, i]) => { const b = D.B[r[3]]; return `<div class="${i < pos ? 'd' : ''}"><span class="tx">${pill(r[0])}<b>${esc(r[1])}</b></span><p>${b ? `「${esc(b[0])}」 · 레벨 ${b[1]}<br>${esc(D.P[b[3]] ? D.P[b[3]][0] : '')}${b[3] >= 0 ? ` <span class="co">${b[4].toFixed(1)}, ${b[5].toFixed(1)}</span>` : ''}` : `레벨 ${r[2]}`}</p>${duOf(r).length ? `<span class="lk">${link(r, c)}</span>` : ''}</div>`; }).join('')}</div>${m.length > 9 ? `<button type="button" class="b2 w" data-m="all">${ui.all ? '접기' : `${m.length - 9}개 더 보기`}</button>` : ''}</div>`;
  }
  function chap() {
    const c = CH[ui.ch], h = hid(c), dn = Math.max(0, Math.min(c.b, pos) - c.a), p = CH[c.i - 1], n = CH[c.i + 1];
    return `<section class="m-li"><div class="mhd"><div class="tt"><small>${esc(epN(c.ep))} · ${numIn(c)}장</small><h3>${esc(title(c))}</h3><span>${lvT(c)} · ${c.b - c.a}개 가운데 ${dn}개 완료</span></div><div class="ac"><button type="button" class="b2" data-m="rd" data-i="${c.i}">이야기 읽기</button><button type="button" class="mar" data-m="ch" data-i="${c.i - 1}" aria-label="앞 장"${p ? '' : ' disabled'}>${AR(-1)}</button><button type="button" class="mar" data-m="ch" data-i="${c.i + 1}" aria-label="다음 장"${n ? '' : ' disabled'}>${AR(1)}</button></div></div>
      ${h ? `<div class="veil">${LK}<b>아직 안 간 장이라 퀘스트 이름을 가렸어요</b><button type="button" class="b2" data-m="rv" data-i="${c.i}">이 장만 보기</button></div>` : `<div class="ql">${Array.from({ length: c.b - c.a }, (_, k) => qrow(c.a + k, 1)).join('')}</div>`}${subs(c)}</section>`;
  }
  /* ---------- 세로 노선도 (폰) ---------- */
  function vline() {
    return `<div class="m-v">${CH.filter(c => c.ep === ui.ep).map(c => {
      const o = ui.op.has(c.i), h = hid(c), dn = Math.max(0, Math.min(c.b, pos) - c.a); let b = '';
      if (o) {
        const f = (a, z) => { if (z <= a) return ''; const k = 'f' + a, op = ui.op.has(k); return op ? Array.from({ length: z - a }, (_, j) => `<div class="v s${a + j < pos ? ' d' : ''}"><i></i>${qrow(a + j, !h)}</div>`).join('') : `<div class="v f${z <= pos ? ' d' : ''}"><i></i><button type="button" data-m="fd" data-k="${k}">퀘스트 ${z - a}개<em>펼치기</em></button></div>`; };
        let a = c.a; for (let i = c.a; i < c.b; i++) { const q = PATH[i], isH = i === pos; if (!isH && !q.A.length) continue; b += f(a, i); a = i + 1;
          if (isH) b += `<div class="v cur"><i></i><div class="nb"><small>지금 여기</small><b>「${esc(q.n)}」</b>${q.A.length ? `<p class="ul">${sortU(q.A).slice(0, 3).map(r => `<span class="tx">${pill(r[0])}<b>${esc(uName(r, c))}</b></span>`).join('')}</p>` : ''}</div></div>`;
          else { const l = sortU(q.A); b += `<div class="v${i < pos ? ' d' : ''}"><i></i><button type="button" class="a" data-m="pop" data-i="${i}" aria-expanded="${ui.pop === i}">${l.slice(0, 2).map(r => `<span class="tx">${pill(r[0])}<b>${esc(uName(r, c))}</b></span>`).join('')}${l.length > 2 ? `<small>외 ${l.length - 2}개</small>` : ''}</button>${ui.pop === i ? detail(i) : ''}</div>`; } }
        b += f(a, c.b); b = `${h ? '' : `<button type="button" class="b2 w" data-m="rd" data-i="${c.i}">이야기 읽기</button>`}<div class="vl">${b}</div>${subs(c)}`;
      }
      return `<section class="vc${o ? ' op' : ''}" data-c="${c.i}"><button type="button" class="vh" data-m="op" data-i="${c.i}" aria-expanded="${o}">${done(c) ? CK : c.i === curC().i ? BM : hid(c) ? LK : OO}<b>${esc(title(c))}</b><span>${done(c) ? '완료' : `${dn}/${c.b - c.a}`}</span></button>${b}</section>`; }).join('')}</div>`;
  }
  /* ---------- 이야기 읽기 ---------- */
  function read() {
    const c = CH[ui.rd], h = hid(c), dn = done(c), X = D.E[c.ep][1], part = !dn && c.i === curC().i;
    const plates = []; for (let i = c.a; i < c.b; i++) PATH[i].A.forEach(r => { if ('dt'.includes(r[0]) && pic(r)) plates.push([r, i]); });
    const plate = ([r, i]) => `<div class="mpl"><img src="${pic(r)}?v=${VER}" alt="" loading="lazy" decoding="async"><div>${pill(r[0])}<b>${esc(uName(r, c))}</b><small>${i < pos ? '이 장에서 열렸어요' : `퀘스트 ${i - pos + 1}개 뒤에 열려요`}</small></div></div>`;
    const V = x => !st.h || dn || !x.sp, ps = c.s.s, step = Math.max(1, Math.ceil(ps.length / Math.max(1, plates.length))); let body = '', k = 0;
    if (h) body = `<div class="veil b">${LK}<b>아직 안 간 이야기예요</b><p>퀘스트를 여기까지 하면 저절로 열려요.</p><button type="button" class="b2" data-m="rv" data-i="${c.i}">그래도 읽기</button></div>`;
    else {
      const mk = part && PATH[pos] ? `<div class="mk"><small>책갈피 · 지금 여기</small><div><div><h3>「${esc(PATH[pos].n)}」</h3><p>${place(PATH[pos])}</p></div><button type="button" class="b1" data-m="next">${CK}여기까지 했어요</button></div></div>` : '', n = part ? got(c) : ps.length;
      ps.slice(0, n).forEach((x, i) => { body += V(x) ? `<p>${esc(x.x)}</p>` : `<div class="vb">${LK}<span>결말에 가까운 이야기라 가렸어요</span><button type="button" class="b2" data-m="sp" data-k="${i}">보기</button></div>`; if ((i + 1) % step === 0 && plates[k]) body += plate(plates[k++]); });
      body += mk; if (n < ps.length) body += `<div class="vb">${LK}<span>다음 이야기는 퀘스트를 하면 이어서 보여요</span></div>`; while (plates[k]) body += plate(plates[k++]);
      const w = c.s.w.filter(V), m = c.s.m.filter(V);
      if (m.length) body += `<h4>기억해 두면 좋은 것</h4><ul class="mm">${m.map(x => `<li>${esc(x.x)}</li>`).join('')}</ul>`;
      if (w.length) body += `<h4>나오는 사람</h4><div class="ww">${w.map(x => `<div><b>${esc(x.n)}</b><span>${esc(x.d)}</span></div>`).join('')}</div>`;
      if (c.s.p.length) body += `<h4>가는 곳</h4><p class="pp">${c.s.p.map(x => `<span>${esc(x)}</span>`).join('')}</p>`;
    }
    const p = CH[c.i - 1], n = CH[c.i + 1], toc = `<nav class="toc" aria-label="목차">${D.X.map((nm, x) => { const cs = CH.filter(z => D.E[z.ep][1] === x); return `<details${x === X ? ' open' : ''}><summary>${esc(nm)}<span>${cs.every(done) ? '완료' : `${cs.length}장`}</span></summary>${cs.map(z => `<button type="button" class="${z.i === c.i ? 'on' : done(z) ? '' : z.i === curC().i ? '' : 'off'}" data-m="rd" data-i="${z.i}"${z.i === c.i ? ' aria-current="true"' : ''}>${done(z) ? CK : z.i === curC().i ? BM : hid(z) ? LK : OO}<span>${esc(title(z))}</span></button>`).join('')}</details>`; }).join('')}</nav>`;
    return `<div class="m-rd"><div class="bk"><button type="button" class="b2" data-m="cl">${AR(-1)}노선도로</button><button type="button" class="msw${st.h ? ' on' : ''}" data-m="h" role="switch" aria-checked="${!!st.h}"><i></i>스포일러 가리기</button></div><div class="g"><details class="tm"><summary>${BM}목차<span>${esc(epN(c.ep))}</span></summary>${toc}</details>${toc}
      <article><header><small>${esc(epN(c.ep))} · ${numIn(c)}장</small><h2>${esc(title(c))}</h2><span>${lvT(c)} · ${dn ? '다 마친 장' : part ? `퀘스트 ${c.b - c.a}개 가운데 ${pos - c.a}개 완료` : `퀘스트 ${c.b - c.a}개`}</span></header>${body}
      <footer>${p ? `<button type="button" data-m="rd" data-i="${p.i}">${AR(-1)}<span><small>앞 장</small><b>${esc(title(p))}</b></span></button>` : '<i></i>'}${n ? `<button type="button" class="n" data-m="rd" data-i="${n.i}"><span><small>다음 장</small><b>${esc(title(n))}</b></span>${AR(1)}</button>` : '<i></i>'}</footer></article></div></div>`;
  }
  /* ---------- 그리기 ---------- */
  const nar = () => wid < 960;
  function draw(o) {
    if (!root || !D || !ui) return; wid = root.clientWidth; const keep = o && o.top;
    if (ui.rd >= 0) { root.innerHTML = read(); if (keep) goTop(); return; }
    const set = !st.c || ui.mv ? setup() : '';
    if (nar()) root.innerHTML = `${top()}${set}${st.c ? `<section class="m-nx">${nowB()}${nextB()}</section>` : ''}${st.c ? vline() : ''}`;
    else { root.innerHTML = `${top()}${set}<section class="m-main"><div class="mp"></div><aside>${st.c ? nowB() + nextB() + stB() : ''}</aside></section>${chap()}`; line(); }
    if (keep) goTop();
  }
  function line() { const e = root && root.querySelector('.mp'); if (!e) return; const w0 = wid; wid = e.clientWidth; const m = map(); wid = w0; e.style.height = m.H + 'px'; e.innerHTML = m.html; popUp(); }
  function popUp() {
    const e = root && root.querySelector('.mp'); if (!e) return; const o = e.querySelector('.pop'); if (o) o.remove(); e.querySelectorAll('.st.on').forEach(x => x.classList.remove('on')); if (ui.pop < 0) return; const b = e.querySelector(`.st[data-i="${ui.pop}"]`); if (!b) return; b.classList.add('on');
    const p = document.createElement('div'); p.className = 'pop'; p.innerHTML = `<button type="button" class="xx" data-m="px" aria-label="닫기">✕</button>${detail(ui.pop)}`; e.appendChild(p); const x = parseFloat(b.style.left), y = parseFloat(b.style.top), W = e.clientWidth, w = p.offsetWidth; p.style.left = Math.max(8, Math.min(W - w - 8, x - w / 2)) + 'px'; p.style.top = y + 24 + 'px'; const ov = y + 24 + p.offsetHeight - e.clientHeight; if (ov > -8) e.style.height = e.clientHeight + ov + 12 + 'px';
  }
  function goTop() { const y = root.getBoundingClientRect().top; const sc = root.closest('.jb,.jb-sc,[data-scroll]'); if (sc && sc.scrollHeight > sc.clientHeight + 4 && getComputedStyle(sc).overflowY !== 'visible') sc.scrollTo({ top: sc.scrollTop + y - 80, behavior: 'auto' }); else window.scrollBy({ top: y - 80, behavior: 'auto' }); }
  /* ---------- 누르기 ---------- */
  function setPos(n, say) {
    const old = st.q, op = pos; n = Math.max(0, Math.min(PATH.length, n)); st.q = n ? PATH[n - 1].id : 0; pos = n; save(); const c = curC(), pc = ui.ch; ui.mv = false; ui.map = false; ui.pop = -1; ui.qs = ''; if (ui.rd < 0) { ui.ep = c.ep; if (say || pc < c.i) ui.ch = c.i; if (say) ui.op = new Set([c.i]); ui.op.add(c.i); } draw();
    if (Math.abs(n - op) > 1 || say) undo(old, n > op ? `「${PATH[n - 1].n}」까지 마친 걸로 했어요` : n ? `「${PATH[n].n}」부터 다시 해요` : '처음으로 돌아갔어요');
  }
  let uT = 0; function undo(q, t) { let e = root.querySelector('.m-say'); if (!e) { e = document.createElement('div'); e.className = 'm-say'; e.setAttribute('role', 'status'); root.appendChild(e); } e.innerHTML = `<span>${esc(t)}</span><button type="button" data-m="ud" data-q="${q}">되돌리기</button>`; requestAnimationFrame(() => e.classList.add('on')); clearTimeout(uT); uT = setTimeout(() => e.classList.remove('on'), 6000); }
  function click(e) {
    const b = e.target.closest('[data-m]'); if (!b || !root.contains(b)) { if (ui && ui.pop >= 0 && !nar() && !e.target.closest('.pop')) { ui.pop = -1; popUp(); } return; } const a = b.dataset.m, i = +b.dataset.i;
    if (a === 'x') { ui.ep = D.E.findIndex(x => x[1] === i); const c = curC(); if (D.E[c.ep][1] === i) ui.ep = c.ep; pickEp(); }
    else if (a === 'ep') { ui.ep = i; pickEp(); }
    else if (a === 'h') { st.h = st.h ? 0 : 1; save(); ui.rv.clear(); draw(); }
    else if (a === 'c') { const n = !st.c; st.c = i; save(); path(); if (pos === 0 && st.q) st.q = 0; ui.ep = curC().ep; ui.ch = curC().i; ui.op = new Set([curC().i]); ui.mv = n || ui.mv; draw(); }
    else if (a === 'go') setPos(i, 1);
    else if (a === 'next') { pop1(b); setPos(pos + 1); }
    else if (a === 'back') setPos(pos - 1);
    else if (a === 'set') setPos(i < pos ? i : i + 1);
    else if (a === 'ud') { const q = +b.dataset.q; setPos(q ? AT.get(q) + 1 : 0); const s = root.querySelector('.m-say'); if (s) s.classList.remove('on'); }
    else if (a === 'mv') { ui.mv = !ui.mv; ui.qs = ''; draw(); if (ui.mv) { const s = root.querySelector('.m-set'); if (s) s.scrollIntoView({ block: 'nearest', behavior: RM.matches ? 'auto' : 'smooth' }); } }
    else if (a === 'map') { ui.map = !ui.map; draw(); }
    else if (a === 'pop') { ui.pop = ui.pop === i ? -1 : i; if (nar()) draw(); else popUp(); }
    else if (a === 'px') { ui.pop = -1; popUp(); }
    else if (a === 'ch') { if (!CH[i]) return; ui.ch = i; ui.all = false; if (CH[i].ep !== ui.ep) { ui.ep = CH[i].ep; ui.pop = -1; draw(); } else { const n = document.createElement('div'); n.innerHTML = chap(); root.querySelector('.m-li').replaceWith(n.firstElementChild); } if (b.classList.contains('cn')) root.querySelector('.m-li').scrollIntoView({ block: 'start', behavior: RM.matches ? 'auto' : 'smooth' }); }
    else if (a === 'more') { ui.ch = i; ui.all = true; ui.pop = -1; draw(); const s = root.querySelector('.m-li .sub') || root.querySelector(`.vc[data-c="${i}"] .sub`); if (s) s.scrollIntoView({ block: 'start', behavior: RM.matches ? 'auto' : 'smooth' }); }
    else if (a === 'all') { ui.all = !ui.all; draw(); }
    else if (a === 'rv') { ui.rv.add(i); draw(); }
    else if (a === 'sp') { const q = document.createElement('p'); q.textContent = CH[ui.rd].s.s[+b.dataset.k].x; b.closest('.vb').replaceWith(q); }
    else if (a === 'rd') { ui.rd = i; draw({ top: 1 }); }
    else if (a === 'cl') { const c = CH[ui.rd]; ui.rd = -1; ui.ep = c.ep; ui.ch = c.i; ui.op.add(c.i); draw({ top: 1 }); }
    else if (a === 'op') { ui.op.has(i) ? ui.op.delete(i) : ui.op.add(i); draw(); }
    else if (a === 'fd') { ui.op.add(b.dataset.k); draw(); }
    else if (a === 'gd') window.JamHub && window.JamHub.open('notes', { raid: b.dataset.r });
    else if (a === 'un') window.JamHub && window.JamHub.open('quest', { tab: 'unlock', duty: +b.dataset.d });
  }
  function pickEp() { const c = curC(), cs = CH.filter(x => x.ep === ui.ep); ui.ch = c.ep === ui.ep ? c.i : cs[0].i; ui.op.add(ui.ch); ui.pop = -1; ui.all = false; draw(); }
  function pop1(b) { if (!RM.matches && b.animate) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }], 180); }
  function input(e) { if (!e.target.matches('.m-set input')) return; ui.qs = e.target.value; const L = ui.qs.replace(/\s/g, ''), h = L.length > 1 ? PATH.map((q, i) => [q, i]).filter(([q]) => q.n.replace(/\s/g, '').includes(L)).slice(0, 8) : []; root.querySelector('.hits').innerHTML = hits(h, L); }
  function openAt() { const o = window.JamOpenAt; if (!o || o.k !== 'quest' || o.tab !== 'msq' || !D || !ui) return; window.JamOpenAt = null; const c = CH.find(x => x.no === +o.ch); if (c) { ui.rd = c.i; draw({ top: 1 }); } }
  /* ---------- 모양 ---------- */
  function css() {
    if (document.getElementById('jmq-css')) return; const s = document.createElement('style'); s.id = 'jmq-css'; const B = '"Gowun Batang",serif';
    s.textContent = `.jmq{--ink:#1d1a2b;--sub:#5d5870;--ln:#e6e2ef;--v:#4a2fbd;--v2:#6a4fe0;--vl:#efecfd;--off:#d6d0e6;--of2:#aaa1c4;--bg:#f4f1f8;--cd:#fff;--rose:#c2255c;--rl:#fdf0f5;color:var(--ink);font-size:15px;line-height:1.6;word-break:keep-all;position:relative}
.jmq *{box-sizing:border-box}.jmq :is(h2,h3,h4,p,ul){margin:0;padding:0}.jmq button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0;margin:0;text-align:inherit}.jmq button:focus-visible,.jmq summary:focus-visible{outline:3px solid var(--v2);outline-offset:2px}.jmq .ic{width:18px;height:18px;flex:none;display:block}
.jmq>section,.jmq article{background:var(--cd);border-radius:20px;box-shadow:0 0 0 1px var(--ln),0 6px 24px rgba(60,40,120,.05)}
.jmq .k{display:inline-block;height:22px;line-height:22px;padding:.5px 8px 0;border-radius:7px;font-size:12.5px;font-weight:700;white-space:nowrap;flex:none;background:#eceef2;color:#444c5b}.jmq .k-d{background:#e4eefc;color:#2159ae}.jmq .k-t{background:#fce7e1;color:#a83519}.jmq .k-r,.jmq .k-u{background:#ece6fd;color:#5a34bd}.jmq .k-a{background:#dcf2ef;color:#09695e}.jmq .k-j{background:#fde8f1;color:#a81e56}.jmq .k-z,.jmq .k-f{background:#e4f4e6;color:#1f6b35}
.jmq .co{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600}
.jmq .b1{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:50px;line-height:50px;padding:1px 18px 0;border-radius:14px;background:var(--v);color:#fff;font-weight:700;font-size:16px;white-space:nowrap;transition:background .15s}.jmq .b1:hover{background:#3b23a3}
.jmq .b2{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:36px;line-height:36px;padding:.5px 14px 0;border-radius:11px;background:var(--vl);color:var(--v);font-weight:700;font-size:14px;white-space:nowrap;flex:none}.jmq .b2:hover{background:#e3ddfb}.jmq .b2.w{width:100%}.jmq .b3{height:30px;line-height:30px;padding:.5px 11px 0;border-radius:9px;background:var(--vl);color:var(--v);font-weight:700;font-size:13.5px;white-space:nowrap;flex:none}
.jmq .m-all{display:flex;align-items:center;gap:30px;padding:18px 26px 14px;margin-bottom:12px}.jmq .m-all .n{flex:none}.jmq .m-all .n b{display:block;font-size:25px;line-height:32px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}.jmq .m-all .n span{font-size:14px;color:var(--sub);white-space:nowrap}
.jmq .ov{flex:1;display:flex;gap:5px;min-width:0}.jmq .ov .x{min-width:0;display:block;padding:7px 0 0}.jmq .ov .bar{display:block;position:relative;height:11px;border-radius:9px;background:var(--off)}.jmq .ov .bar i{position:absolute;inset:0 auto 0 0;border-radius:9px;background:var(--v2);transition:width .45s cubic-bezier(.2,.8,.2,1)}.jmq .ov .bar u{position:absolute;top:50%;width:22px;height:22px;margin:-11px;border-radius:50%;background:var(--cd);border:6px solid var(--rose);box-shadow:0 2px 8px rgba(150,20,70,.35);transition:left .45s cubic-bezier(.2,.8,.2,1);z-index:1}
.jmq .ov .t{display:flex;justify-content:space-between;gap:6px;margin-top:9px;height:24px;line-height:24px;font-size:14px;white-space:nowrap;overflow:hidden}.jmq .ov .t b{font-weight:700}.jmq .ov .on .t b{color:var(--v)}.jmq .ov .on .bar{box-shadow:0 0 0 2px var(--cd),0 0 0 4px var(--v2)}
.jmq .m-ep{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 0 12px}.jmq .m-ep>button:not(.msw){display:inline-flex;align-items:center;gap:5px;height:36px;line-height:36px;padding:.5px 15px 0;border-radius:99px;background:var(--cd);box-shadow:0 0 0 1px var(--ln);font-weight:700;font-size:14.5px;white-space:nowrap}.jmq .m-ep .ic{width:15px;height:15px;color:var(--v2);margin-right:-3px}.jmq .m-ep>button.on:not(.msw){background:var(--ink);color:var(--cd);box-shadow:none}.jmq .m-ep .on .ic{color:inherit}
.jqs .jmq .sv,.jmq .sv{all:unset;margin-left:auto;font-size:14px;color:var(--sub);white-space:nowrap}
.jmq .msw{display:inline-flex;align-items:center;gap:9px;height:36px;font-size:14px;font-weight:650;white-space:nowrap;flex:none;margin-left:10px}.jmq .msw i{width:40px;height:24px;border-radius:99px;background:var(--of2);position:relative;transition:background .2s}.jmq .msw i:after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}.jmq .msw.on i{background:var(--v2)}.jmq .msw.on i:after{transform:translateX(16px)}
.jmq .m-set{padding:20px 26px 22px;margin-bottom:14px}.jmq .m-set .mhd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.jmq .m-set h2{font-size:21px;line-height:30px}.jmq .m-set .r{display:flex;align-items:flex-start;gap:16px;margin-top:12px}.jmq .m-set .lb{width:124px;flex:none;line-height:42px;font-weight:700;font-size:15px;white-space:nowrap}.jmq .ct{display:flex;gap:7px;flex-wrap:wrap}.jmq .ct button{height:42px;line-height:42px;padding:0 17px;border-radius:12px;background:var(--bg);font-weight:700;white-space:nowrap}.jmq .ct button:hover{background:var(--vl);color:var(--v)}.jmq .ct .on{background:var(--v)!important;color:#fff!important}
.jmq .fi{flex:1;max-width:560px}.jmq .fi input{width:100%;height:42px;padding:0 15px;border-radius:12px;border:1.5px solid var(--ln);background:var(--cd);color:inherit;font:inherit;font-size:16px}.jmq .fi input:focus{outline:0;border-color:var(--v2)}.jmq .hits button{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;padding:6px 14px;border-radius:10px}.jmq .hits button:hover{background:var(--vl)}.jmq .hits button span{margin-left:auto;font-size:14px;color:var(--sub);white-space:nowrap}.jmq .hits p{padding:9px 14px;color:var(--sub)}
.jmq .m-main{display:grid;grid-template-columns:minmax(0,1fr) 344px;margin-bottom:14px}.jmq .mp{position:relative;min-height:100%}.jmq .mp svg{position:absolute;left:0;top:0}.jmq aside{border-left:1px solid var(--ln)}
.jmq .st{position:absolute;transform:translate(-50%,-100%);padding-bottom:18px!important;text-align:center!important}.jmq .st:after{content:"";position:absolute;left:50%;bottom:-15px;width:32px;height:32px;margin-left:-16px;border-radius:50%}.jmq .st.nl{height:32px;padding:0!important;transform:translate(-50%,-50%)}.jmq .st.nl:after{bottom:0;left:50%}.jmq .st .lbx{display:block}.jmq .st .ln{display:block;line-height:20px;margin-top:3px}.jmq .st .ln b{display:block;font-size:15px;font-weight:700;line-height:20px}.jmq .st .k{height:20px;line-height:20px;font-size:12px;padding:.5px 7px 0;margin-bottom:2px}.jmq .st em{font-style:normal;font-size:13px;color:var(--sub);line-height:18px;display:block}.jmq .st.off b{color:var(--sub)}.jmq .st:hover b,.jmq .st.on b{color:var(--v)}.jmq .st:hover:after,.jmq .st.on:after{box-shadow:0 0 0 4px var(--v2);opacity:.45}
.jmq .st .ln b{white-space:nowrap}.jmq .st .two .ln{display:flex;justify-content:center;align-items:center;gap:5px;height:22px}.jmq .st .two .k{margin:0}
.jmq .cn{position:absolute;line-height:21px}.jmq .cn b{display:block;font:700 17px/25px ${B};text-decoration:underline transparent;text-underline-offset:4px;transition:text-decoration-color .15s}.jmq .cn:hover b{text-decoration-color:currentColor;color:var(--v)}.jmq .cn span{font-size:14px;color:var(--sub)}.jmq .cn.r{text-align:right!important}
.jmq .here{position:absolute;transform:translateX(-50%);text-align:center;pointer-events:none;width:max-content}.jmq .here b{display:inline-block;height:27px;line-height:27px;padding:.5px 13px 0;border-radius:99px;background:var(--rose);color:#fff;font-size:14px;font-weight:700;white-space:nowrap}.jmq .here span{display:block;font-weight:700;margin-top:3px;line-height:21px}
.jmq .pul{transform-box:fill-box;transform-origin:center;animation:jmqP 2.4s ease-in-out infinite}@keyframes jmqP{50%{transform:scale(1.25);opacity:.07}}
.jmq .pop{position:absolute;z-index:5;width:384px;max-width:calc(100% - 16px);background:var(--cd);border-radius:18px;box-shadow:0 0 0 1px var(--ln),0 18px 50px rgba(40,25,90,.24);padding:16px 16px 14px;animation:jmqI .16s ease-out}@keyframes jmqI{from{opacity:0;transform:translateY(-6px)}}.jmq .pop .xx{position:absolute;right:10px;top:10px;width:34px;height:34px;line-height:34px;text-align:center;border-radius:50%;color:var(--sub)}.jmq .pop .xx:hover{background:var(--bg)}
.jmq .dt .mhd{padding-right:36px;margin-bottom:8px}.jmq .dt small{display:block;color:var(--sub);font-size:14px}.jmq .dt .mhd b{font-size:17px;line-height:25px}.jmq .dt ul{list-style:none}.jmq .dt li{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--ln)}.jmq .dt li img{width:74px;height:44px;object-fit:cover;border-radius:8px;flex:none}.jmq .tx{display:flex;align-items:center;gap:7px;min-width:0;flex:1;flex-wrap:wrap}.jmq .tx b{font-weight:700;line-height:21px}.jmq .dt h4{font-size:14px;color:var(--sub);margin:12px 0 5px}.jmq .dt .b2{margin-top:6px}
.jmq .now{background:var(--vl);padding:20px 22px 20px;border-radius:0 20px 0 0}.jmq aside small,.jmq .m-nx small{display:block;font-size:14px;font-weight:700;color:var(--v);line-height:22px}.jmq .now h2{font-size:22px;line-height:31px;margin:3px 0 6px;letter-spacing:-.02em}.jmq .now p{margin-bottom:14px}.jmq .now .mbt{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.jmq .now .b2{background:var(--cd);font-size:13.5px;padding:.5px 11px 0;height:34px;line-height:34px}
.jmq .mqm{position:relative;overflow:hidden;aspect-ratio:1;border-radius:14px;background:#cdbf8f;margin-bottom:12px}.jmq .mqm [data-pz-layer]{position:absolute;inset:0}.jmq .mqm img{width:100%;height:100%;display:block}.jmq .mqm i{position:absolute;width:22px;height:22px;margin:-11px;border-radius:50%;background:#fff;border:6px solid var(--rose);box-shadow:0 2px 8px #0008;transform:scale(calc(1/var(--pz,1)))}
.jmq .nx{padding:17px 22px 18px;border-bottom:1px solid var(--ln)}.jmq .nx img{width:100%;height:118px;object-fit:cover;border-radius:13px;display:block;margin:8px 0 10px}.jmq .nx .r{display:flex;align-items:center;gap:8px;font-size:16px;margin-top:5px;line-height:23px}
.jmq .sy{padding:17px 22px 22px}.jmq .sy p{margin:4px 0 12px;line-height:1.7}
.jmq .m-li{padding:22px 26px 24px;scroll-margin-top:84px}.jmq .m-li>.mhd{display:flex;align-items:flex-end;gap:16px;margin-bottom:12px}.jmq .m-li .tt{min-width:0}.jmq .m-li .tt small{font-size:14px;color:var(--v);font-weight:700}.jmq .m-li h3{font:700 23px/32px ${B}}.jmq .m-li .tt span{font-size:14px;color:var(--sub)}.jmq .m-li .ac{margin-left:auto;display:flex;gap:6px}.jmq .mar{width:36px;height:36px;border-radius:11px;background:var(--vl)!important;color:var(--v)!important;display:grid!important;place-items:center}.jmq .mar:disabled{opacity:.35;cursor:default}
.jmq .ql{columns:3 260px;column-gap:28px}.jmq .q{break-inside:avoid;display:flex;align-items:center;gap:10px;width:100%;min-height:42px;padding:6px 4px;border-bottom:1px solid var(--ln);line-height:21px}.jmq .q>span:not(.k){min-width:0}.jmq .q i{width:22px;height:22px;border-radius:50%;flex:none;display:grid;place-items:center;border:2px solid var(--of2);color:transparent}.jmq .q i .ic{width:16px;height:16px}.jmq .q:hover i{border-color:var(--v2);color:var(--of2)}.jmq .q.d{color:var(--sub)}.jmq .q.d i{background:var(--v2);border-color:var(--v2);color:#fff}.jmq .q.cur{font-weight:700}.jmq .q.cur i{border:6px solid var(--rose)}.jmq .q.cur i .ic{display:none}.jmq .q .k{margin-left:auto}
.jmq .veil{display:flex;align-items:center;gap:12px;padding:22px;border-radius:14px;background:var(--bg)}.jmq .veil .b2{margin-left:auto;background:var(--cd)}.jmq .veil .ic{color:var(--of2);width:22px;height:22px}.jmq .veil.b{flex-direction:column;text-align:center;padding:52px 20px;gap:8px}.jmq .veil.b .b2{margin:10px 0 0}.jmq .veil.b .ic{width:34px;height:34px}
.jmq .sub{margin-top:22px;scroll-margin-top:90px}.jmq .sub h4{font-size:16px;line-height:24px;margin-bottom:10px}.jmq .sub h4 em{font-style:normal;color:var(--v)}.jmq .sg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.jmq .sg>div{background:var(--bg);border-radius:14px;padding:13px 14px 12px;display:flex;flex-direction:column;gap:5px}.jmq .sg .tx{flex:none}.jmq .sg p{font-size:14px;color:var(--sub);line-height:21px}.jmq .sg .lk{display:flex;gap:6px;margin-top:auto;padding-top:4px}.jmq .sg .b3{background:var(--cd)}.jmq .sub .b2{margin-top:10px}
.jmq .m-rd .bk{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.jmq .m-rd .g{display:grid;grid-template-columns:272px minmax(0,1fr);gap:22px;align-items:start}.jmq .toc details{margin-bottom:4px}.jmq .toc summary{display:flex;align-items:center;height:38px;padding:0 12px;font-weight:700;cursor:pointer;list-style:none;border-radius:10px;white-space:nowrap}.jmq summary::-webkit-details-marker{display:none}.jmq .toc summary:hover{background:var(--vl)}.jmq .toc summary span{margin-left:auto;font-size:14px;font-weight:500;color:var(--sub)}.jmq .toc button{display:flex;align-items:center;gap:9px;width:100%;min-height:36px;padding:6px 12px;border-radius:10px;line-height:21px}.jmq .toc button:hover{background:var(--vl)}.jmq .toc .ic{width:16px;height:16px;color:var(--v2)}.jmq .toc .off{color:var(--sub)}.jmq .toc .off .ic{color:var(--of2)}.jmq .toc .on{background:var(--ink)!important;color:var(--cd);font-weight:700}.jmq .toc .on .ic{color:#ff8fb4}.jmq .tm{display:none}
.jmq article{padding:46px 62px 34px;max-width:860px;animation:jmqA .25s ease-out}@keyframes jmqA{from{opacity:0;transform:translateY(8px)}}.jmq article header{text-align:center;margin-bottom:30px}.jmq article header small{font-size:14px;font-weight:700;color:var(--v)}.jmq article h2{font:700 34px/46px ${B};margin:3px 0 4px;letter-spacing:-.02em}.jmq article header span{color:var(--sub)}
.jmq article>p{font:400 18px/2 ${B};margin-bottom:18px}.jmq article h4{font:700 19px/28px ${B};margin:32px 0 10px}.jmq .mpl{display:flex;align-items:center;gap:16px;background:var(--bg);border-radius:16px;padding:10px;margin:4px 0 22px}.jmq .mpl img{width:190px;height:98px;object-fit:cover;border-radius:10px;flex:none}.jmq .mpl b{display:block;font-size:17px;line-height:25px;margin-top:4px}.jmq .mpl small{font-size:14px;color:var(--sub)}
.jmq .vb{display:flex;align-items:center;gap:10px;margin:0 0 20px;padding:12px 14px;border-radius:14px;background:var(--bg);color:var(--sub)}.jmq .vb .ic{color:var(--of2)}.jmq .vb .b2{margin-left:auto;background:var(--cd)}
.jmq .mk{margin:30px -62px 26px;padding:18px 62px 20px 55px;background:var(--rl);border-left:7px solid var(--rose)}.jmq .mk small{font-size:14px;font-weight:700;color:var(--rose)}.jmq .mk>div{display:flex;align-items:center;justify-content:space-between;gap:20px}.jmq .mk h3{font-size:21px;line-height:30px}.jmq .mk .b1{width:auto;flex:none;padding:1px 22px 0}
.jmq .mm{list-style:none}.jmq .mm li{position:relative;padding:3px 0 7px 20px;line-height:1.750;font-size:16px}.jmq .mm li:before{content:"";position:absolute;left:3px;top:14px;width:7px;height:7px;border-radius:50%;background:var(--v2)}.jmq .ww{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.jmq .ww div{background:var(--bg);border-radius:13px;padding:11px 15px 12px}.jmq .ww b{display:block;font-size:16px}.jmq .ww span{color:var(--sub);line-height:21px;display:block}.jmq article>.pp{display:flex;flex-wrap:wrap;gap:7px;margin:0}.jmq .pp span{height:34px;line-height:34px;padding:.5px 14px 0;border-radius:99px;background:var(--bg);font:650 15px/34px "Pretendard Variable",Pretendard,sans-serif;white-space:nowrap}
.jmq footer{display:flex;justify-content:space-between;gap:12px;margin-top:38px;padding-top:18px;border-top:1px solid var(--ln)}.jmq footer button{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;min-width:0}.jmq footer button:hover{background:var(--vl)}.jmq footer small{display:block;font-size:14px;color:var(--sub)}.jmq footer b{display:block;line-height:22px}.jmq footer .n{text-align:right!important}
.jmq .m-say{position:fixed;left:50%;bottom:28px;z-index:60;display:flex;align-items:center;gap:14px;max-width:calc(100vw - 32px);padding:9px 9px 9px 20px;border-radius:18px;background:#221d3d;color:#fff;font-weight:600;line-height:21px;opacity:0;pointer-events:none;transform:translate(-50%,14px);transition:opacity .2s,transform .2s}.jmq .m-say.on{opacity:1;pointer-events:auto;transform:translate(-50%,0)}.jmq .m-say button{height:36px;line-height:36px;padding:.5px 14px 0;border-radius:11px;background:#ffffff22;font-weight:700;white-space:nowrap}
.jmq .m-nx{margin-bottom:10px}.jmq .m-nx .nx{border:0;padding:15px 16px 16px}.jmq .m-nx .now{border-radius:20px 20px 0 0;padding:16px}
.jmq .m-v .vc{background:var(--cd);border-radius:18px;box-shadow:0 0 0 1px var(--ln);margin-bottom:9px;padding:0 14px}.jmq .vh{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:8px 0!important}.jmq .vh .ic{color:var(--v2)}.jmq .vh b{font:700 18px/25px ${B};min-width:0}.jmq .vh span{margin-left:auto;font-size:14px;color:var(--sub);white-space:nowrap}.jmq .op{padding-bottom:16px!important}.jmq .vl{margin-top:16px}
.jmq .v{position:relative;padding:0 0 15px 38px;min-height:36px}.jmq .v:before{content:"";position:absolute;left:10px;top:12px;bottom:-12px;width:6px;background:var(--off)}.jmq .v.d:before{background:var(--v2)}.jmq .v:last-child:before{display:none}.jmq .v>i{position:absolute;left:1px;top:-1px;width:24px;height:24px;border-radius:50%;background:var(--cd);border:5px solid var(--off);z-index:1}.jmq .v.d>i{border-color:var(--v2)}.jmq .v.f>i,.jmq .v.s>i{left:6px;top:5px;width:14px;height:14px;border-width:3px}.jmq .v.cur>i{left:-2px;top:-3px;width:30px;height:30px;border:8px solid var(--rose)}
.jmq .v .a{display:block;width:100%}.jmq .v .a .tx{line-height:22px;margin-bottom:3px;font-size:16px}.jmq .v .a small{color:var(--sub);font-size:14px}.jmq .v.f button{display:flex;justify-content:space-between;width:100%;color:var(--sub);line-height:24px;font-size:14.5px}.jmq .v.f em{font-style:normal;font-weight:700;color:var(--v)}.jmq .v.s{padding-bottom:0;min-height:0}.jmq .v.s>i{top:14px}.jmq .v.s:last-of-type{padding-bottom:12px}.jmq .v .dt{background:var(--bg);border-radius:14px;padding:12px 13px;margin-top:8px}.jmq .v .dt .mhd{padding:0}
.jmq .nb{background:var(--vl);border-radius:16px;padding:14px 15px 15px}.jmq .nb small{color:var(--rose);font-weight:700;font-size:14px}.jmq .nb>b{font-size:19px;display:block;line-height:27px}.jmq .nb p{margin:3px 0 11px}.jmq .nb .ul{display:grid;gap:4px}
@media(max-width:1000px){.jmq .sg{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:960px){.jmq .m-rd .g{grid-template-columns:minmax(0,1fr);gap:10px}.jmq .m-rd .g>.toc{display:none}.jmq .tm{display:block;background:var(--cd);border-radius:16px;box-shadow:0 0 0 1px var(--ln)}.jmq .tm>summary{display:flex;align-items:center;gap:9px;height:50px;padding:0 15px;font-weight:700;list-style:none;cursor:pointer}.jmq .tm>summary .ic{color:var(--v2)}.jmq .tm>summary span{margin-left:auto;font-weight:500;font-size:14px;color:var(--sub);white-space:nowrap}.jmq .tm .toc{padding:0 6px 8px}}
@media(max-width:700px){.jmq .m-all{display:block;padding:16px 16px 12px}.jmq .m-all .n{display:flex;align-items:baseline;gap:9px;flex-wrap:wrap}.jmq .m-all .n b{font-size:22px}.jmq .ov{margin-top:6px;gap:4px}.jmq .ov .x{flex:1 1 0!important}.jmq .ov .t{justify-content:center}.jmq .ov .t b{font-size:13px;letter-spacing:-.04em;max-width:100%;overflow:hidden}.jmq .m-ep{gap:6px}.jmq .m-ep .msw{margin-left:auto}.jmq .m-ep .sv{order:9;width:100%;margin:0 0 0 4px;font-size:14px}
.jmq .m-set{padding:16px}.jmq .m-set .r{display:block}.jmq .m-set .lb{line-height:30px;display:block}.jmq .ct button{padding:.5px 13px 0}.jmq .hits button{display:block}.jmq .hits button span{display:block;margin:0}
.jmq .sg{grid-template-columns:minmax(0,1fr)}.jmq article{padding:26px 18px 18px}.jmq article header{margin-bottom:20px}.jmq article h2{font-size:27px;line-height:38px}.jmq article>p{font-size:17px;line-height:1.9;margin-bottom:15px}.jmq .mpl{gap:12px;padding:8px}.jmq .mpl img{width:112px;height:70px}.jmq .mpl b{font-size:15.5px;line-height:21px}.jmq .mk{margin:22px -18px;padding:15px 18px 18px 11px}.jmq .mk>div{display:block}.jmq .mk .b1{width:100%;margin-top:12px}.jmq .ww{grid-template-columns:minmax(0,1fr)}.jmq .vb{flex-wrap:wrap}.jmq .veil{flex-wrap:wrap}.jmq .m-say{bottom:16px;width:max-content}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jmq{--ink:#eceaf3;--sub:#a9a4bd;--ln:#38344a;--v:#b9abff;--v2:#8a72f0;--vl:#2b2642;--off:#443e5c;--of2:#6f6790;--bg:#262232;--cd:#1d1a28;--rose:#f0709f;--rl:#38202d}:root:not([data-theme="light"]) .jmq .b1,:root:not([data-theme="light"]) .jmq .ct .on{background:#5a3fd0!important;color:#fff!important}:root:not([data-theme="light"]) .jmq .b2:hover{background:#3a3358}:root:not([data-theme="light"]) .jmq .here b{color:#2a0a18}:root:not([data-theme="light"]) .jmq .k{background:#383d48;color:#d5dae4}:root:not([data-theme="light"]) .jmq .k-d{background:#1f3a60;color:#b5d3ff}:root:not([data-theme="light"]) .jmq .k-t{background:#5a2a1c;color:#ffc4b2}:root:not([data-theme="light"]) .jmq .k-r,:root:not([data-theme="light"]) .jmq .k-u{background:#40306e;color:#d6c8ff}:root:not([data-theme="light"]) .jmq .k-a{background:#1b4a45;color:#aee9e0}:root:not([data-theme="light"]) .jmq .k-j{background:#5a2140;color:#ffc2da}:root:not([data-theme="light"]) .jmq .k-z,:root:not([data-theme="light"]) .jmq .k-f{background:#21492c;color:#b5e8c2}}
@media(prefers-reduced-motion:reduce){.jmq *{animation:none!important;transition:none!important}}`; document.head.appendChild(s);
  }
  function mount(el, o) {
    css(); toast = o && o.toast; el.innerHTML = '<div class="jmq"></div>'; root = el.firstChild; root.innerHTML = '<p style="padding:30px;text-align:center">불러오는 중…</p>'; root.addEventListener('click', click); root.addEventListener('input', input); addEventListener('jam:auth', reAu); addEventListener('jam:openat', openAt); const me = root;
    load().then(() => { if (root !== me) return; loadSt(); reset(); wid = root.clientWidth; draw(); openAt(); let w = root.clientWidth; ro = new ResizeObserver(() => { if (!root || Math.abs(root.clientWidth - w) < 2) return; const n = nar(); w = root.clientWidth; wid = w; if (ui.rd >= 0) return; if (nar() !== n) draw(); else if (!nar()) line(); }); ro.observe(root); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root === me && ui.rd < 0 && !nar()) line(); }); })
      .catch(() => { if (root === me) root.innerHTML = '<p style="padding:30px;text-align:center">자료를 못 받았어요. 새로고침 해 주세요.</p>'; });
  }
  function unmount() { if (ro) { ro.disconnect(); ro = null; } clearTimeout(uT); removeEventListener('jam:auth', reAu); removeEventListener('jam:openat', openAt); if (acc && pT) { clearTimeout(pT); if (sv === 'wt') push(); } if (root && root.parentNode) root.parentNode.innerHTML = ''; root = null; }
  window.JamMsq = { mount, unmount };
})();
