/* gath-sslog.js — 📘 채집 도우미 8단계: 탐험수첩 (지금 볼 수 있는 곳 · 곧 · 나중 · 언제든)
 *
 * 데이터: data/gather/sslog.json (tools/sslog-build.js 가 만듦)
 *   Z[지역] = {ko, region, map, sf, wr(날씨표), ae[]} · R[날씨표] = [[날씨, 확률]...] · W[날씨] = 이름
 *   E = [id, no, exp, 이름, 지역, x, y, 시작(ET 분), 끝(ET 분, 포함 안 함), [날씨...], 감정표현, 설명, 요령, 요령종류]
 *
 * ── 붙이는 법 ──
 *   window.JamGathSS.mount(el, ctx) — ctx: ICO · ga() · toast · mapBox · wireMap (gath.js 가 넘김)
 *   window.JamGathSS.unmount()     — 1초 시계 멈춤
 *
 * 시간: 1 ET 시간 = 175초, 날씨는 8 ET 시간(1400초)마다 바뀜. 시간 창이 날씨 바뀌는 때를 넘으면 이어 붙임.
 * 본 곳 체크: gath-alarm.js(ssMap · ssSet) 가 도감 체크와 같이 계정에 저장(권한 book.sync) · 없으면 이 브라우저에만.
 * 권한: 수첩 페이지(book.js)의 book.sslog (auth.js 가 숨김). 알람 버튼은 알람 엔진이 있을 때만
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.gath.sslog', LSS = 'jamkeon.gath.ss';
  const EMS = 175000 / 60, PER = 1400000, MIN = 60000, AID = 4000000, SOON = 30 * MIN, LEAD = 5;
  const EXP = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const KIND = { climb: '오르기', jump: '점프', fly: '비행', hidden: '숨은 길', quest: '퀘스트', swim: '물속' };
  const WXI = { 1: '☀️', 2: '🌤️', 3: '☁️', 4: '🌫️', 5: '💨', 6: '🌪️', 7: '🌧️', 8: '⛈️', 9: '⚡', 10: '🌩️', 11: '🔥', 14: '⛈️', 15: '❄️', 16: '🌨️', 17: '🌌' };
  let host = null, root = null, body = null, C = {}, D = null, dP = null, dErr = null, tick = 0;
  let S = { exp: 0, und: false, q: '', open: 0 }; // exp: 처음 열면 언제나 신생(0) · 이번 방문 동안만 기억 (저장 안 함)
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  function readS() { const o = rd(KEY, {}); S.und = !!o.und; }
  const saveS = () => wr(KEY, { und: S.und });
  const GA = () => C.ga && C.ga();
  const seenMap = () => { const G = GA(); return G && G.ssMap ? G.ssMap() : rd(LSS, {}); };
  function setSeen(id, on) { const G = GA(); if (G && G.ssSet) return G.ssSet(id, on); const m = rd(LSS, {}); if (on) m[id] = Date.now(); else delete m[id]; wr(LSS, m); return on; }

  /* ---------- 시간 · 날씨 ---------- */
  const etMinOf = ms => Math.floor(ms / EMS) % 1440;
  function target(ms) { const u = Math.floor(ms / 1000), b = Math.floor(u / 175), inc = (b + 8 - (b % 8)) % 24, d = Math.floor(u / 4200); const base = d * 100 + inc; const s1 = ((base << 11) ^ base) >>> 0; const s2 = ((s1 >>> 8) ^ s1) >>> 0; return s2 % 100; }
  function wxAt(rate, ms) { const R = D.R[rate] || []; const t = target(ms); let a = 0; for (const [w, p] of R) { a += p; if (t < a) return w; } return R.length ? R[R.length - 1][0] : 0; }
  const cond = e => e[7] != null || e[9].length;
  // 다음 창 [시작, 끝] (현실 ms) — 날씨 칸(1400초)마다 시간 창과 겹치는 부분을 구해 이어 붙임
  const WC = new Map();
  function nextWin(e, now) {
    const c = WC.get(e[0]); if (c && c[1] > now && c[2] <= now) return c;
    const z = D.Z[e[4]], ws = e[9], a = e[7], b = e[8];
    const R = a == null ? [[0, 1440]] : b > a ? [[a, b]] : [[a, 1440], [0, b]];
    let p0 = Math.floor(now / PER) * PER, cur = null;
    for (let i = 0; i < 3800; i++, p0 += PER) { // 날씨 칸 1400초 × 3800 ≈ 61일
      const m0 = Math.round(etMinOf(p0 + 1000) / 480) * 480 % 1440, ok = !ws.length || ws.includes(wxAt(z.wr, p0 + 1000));
      const segs = []; if (ok) R.forEach(([x, y]) => { const s = Math.max(x, m0), t = Math.min(y, m0 + 480); if (t > s) segs.push([p0 + (s - m0) * EMS, p0 + (t - m0) * EMS]); });
      for (const [rs, rt] of segs) {
        if (rt <= now) continue;
        if (cur && rs - cur[1] < 1500) { cur[1] = rt; continue; }
        if (cur) break;
        cur = [rs, rt];
      }
      if (cur && !(segs.length && Math.abs(segs[segs.length - 1][1] - (p0 + PER)) < 1500)) break; // 칸 끝까지 안 이어지면 여기서 끝
    }
    if (!cur) return null;
    const out = [Math.round(cur[0]), Math.round(cur[1]), now]; WC.set(e[0], out); return out;
  }
  const two = n => String(n).padStart(2, '0');
  const etTxt = m => `${two(Math.floor(m / 60) % 24)}:${two(m % 60)}`;
  const hmK = ms => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
  function dur(ms) { const m = Math.max(0, Math.round(ms / MIN)); if (m < 1) return '1분 안'; if (m < 60) return m + '분'; const h = Math.floor(m / 60); if (h < 24) return h + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : ''); const d = Math.floor(h / 24); return d + '일' + (h % 24 ? ' ' + (h % 24) + '시간' : ''); }

  /* ---------- 데이터 ---------- */
  function load(url) {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(url || './data/gather/sslog.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; dErr = null; return j; }, e => { dErr = e; dP = null; throw e; }));
  }

  /* ---------- 그리기 ---------- */
  function stateOf(e, now) {
    if (!cond(e)) return { g: 'any' };
    const w = nextWin(e, now); if (!w) return { g: 'late' };
    if (w[0] <= now) return { g: 'now', w };
    return { g: w[0] - now <= SOON ? 'soon' : 'late', w };
  }
  const wxPill = (id, hit) => `<span class="swx${hit ? ' shit' : ''}">${WXI[id] || '🌈'}${esc(D.W[id] || '')}</span>`;
  function condHtml(e, now) {
    const z = D.Z[e[4]], cw = cond(e) && e[9].length ? wxAt(z.wr, now) : 0, o = [];
    if (e[7] != null) o.push(`<span class="stm">ET ${etTxt(e[7])}~${etTxt(e[8])}</span>`);
    e[9].forEach(w => o.push(wxPill(w, w === cw)));
    return o.join('');
  }
  function cdHtml(st, now) {
    if (st.g === 'any') return '<span class="spl sany">언제든</span>';
    if (!st.w) return '<span class="spl smu">계산 못 함</span>';
    if (st.g === 'now') return `<span class="scd"><span class="spl sok">지금 가능</span><small>${dur(st.w[1] - now)} 남음</small></span>`;
    return `<span class="scd"><b data-ssat="${st.w[0]}">${dur(st.w[0] - now)} 뒤</b><small>${hmK(st.w[0])} 시작</small></span>`;
  }
  function bell(e) {
    const G = GA(); if (!G || !cond(e)) return '<span class="sib0"></span>';
    const id = AID + (e[0] % 1000000), on = !!G.get(id);
    return `<button type="button" class="sib${on ? ' son' : ''}" data-ssal="${e[0]}" aria-pressed="${on}" aria-label="${on ? '알람 지우기' : '다음 창 알람 걸기'}" data-jtip="${on ? '알람 지우기' : '다음에 볼 수 있을 때 알려 드려요'}">🔔</button>`;
  }
  function detail(e) {
    const z = D.Z[e[4]], mp = C.mapBox ? C.mapBox({ ko: z.ko, map: z.map, sf: z.sf }, { x: e[5], y: e[6], ae: nearAe(z, e), label: e[3] }) : '';
    return `<div class="sdt"><div class="sdm">${mp}</div><div class="sdx">
      ${e[12] ? `<div class="stp"><b>💡 가는 요령${e[13] ? ` <span class="spl skd">${esc(KIND[e[13].replace('?', '')] || '')}</span>` : ''}</b><p>${esc(e[12])}</p>${/\?$/.test(e[13]) ? '<small>한 곳에서만 확인한 요령이에요. 게임에서 조금 다를 수 있어요.</small>' : ''}</div>` : ''}
      <dl><dt>위치</dt><dd>${esc(z.region ? z.region + ' · ' : '')}${esc(z.ko)} ( ${e[5].toFixed(1)} , ${e[6].toFixed(1)} )</dd>
      <dt>감정표현</dt><dd>/${esc(e[10])}</dd>
      ${nearAe(z, e) ? `<dt>에테라이트</dt><dd>${esc(nearAe(z, e).ko)}</dd>` : ''}</dl>
      ${e[11] ? `<p class="sds">${esc(e[11])}</p>` : ''}</div></div>`;
  }
  function nearAe(z, e) { if (!z.ae || !z.ae.length) return null; let b = null, bd = Infinity; z.ae.forEach(a => { const d = Math.hypot(a.x - e[5], a.y - e[6]); if (d < bd) { bd = d; b = a; } }); return b; }
  function card(e, st, now, seen) {
    const z = D.Z[e[4]], on = S.open === e[0];
    return `<article class="sc${seen ? ' sdn' : ''}${on ? ' sop' : ''}" data-sid="${e[0]}">
      <div class="srw"><button type="button" class="sck${seen ? ' son' : ''}" data-ssck="${e[0]}" aria-pressed="${seen}" aria-label="${esc(e[3])} ${seen ? '본 표시 지우기' : '봤어요'}">${seen ? '✓' : ''}</button>
      <span class="sno">${EXP[e[2]]} ${e[1]}</span>
      <button type="button" class="snm" data-ssop="${e[0]}" aria-expanded="${on}"><b>${esc(e[3])}</b><span class="szn">${esc(z.ko)} · ${e[5].toFixed(1)}, ${e[6].toFixed(1)}</span></button>
      <span class="scw">${condHtml(e, now)}<span class="stg semo">/${esc(e[10])}</span>${e[12] ? (/\?$/.test(e[13]) ? '<span class="stg stp2 lo" data-jtip="한 곳에서만 확인한 요령">💡 참고</span>' : '<span class="stg stp2">💡 요령</span>') : ''}${e[9].length ? `<button type="button" class="wxgo" data-wxgo="ss:${e[0]}">날씨 보기</button>` : ''}</span>
      ${cdHtml(st, now)}${bell(e)}</div>
      ${on ? detail(e) : ''}</article>`;
  }
  function list(now) {
    const seen = seenMap(), q = S.q.trim();
    const L = D.E.filter(e => (S.exp < 0 || e[2] === S.exp) && (!S.und || !seen[e[0]]) && (!q || (e[3] + ' ' + D.Z[e[4]].ko + ' ' + e[10]).includes(q)));
    const G = { now: [], soon: [], late: [], any: [] };
    L.forEach(e => { const st = stateOf(e, now); G[st.g].push([e, st]); });
    G.now.sort((a, b) => a[1].w[1] - b[1].w[1]); G.soon.sort((a, b) => a[1].w[0] - b[1].w[0]);
    G.late.sort((a, b) => (a[1].w ? a[1].w[0] : 9e15) - (b[1].w ? b[1].w[0] : 9e15)); G.any.sort((a, b) => a[0][2] - b[0][2] || a[0][1] - b[0][1]);
    const H = [['now', '🟢 지금 가능', '창이 닫히기 전에'], ['soon', '⏳ 곧 (30분 안)', '미리 근처로'], ['late', '🕰️ 나중', '알람을 걸어 두면 편해요'], ['any', '♾️ 언제든', '시간·날씨 조건 없음']];
    const out = H.map(([k, t, h]) => G[k].length ? `<section class="sgp"><h3>${t} <span class="scn">${G[k].length}</span><span class="shn">${h}</span></h3>${G[k].map(([e, st]) => card(e, st, now, !!seen[e[0]])).join('')}</section>` : '').join('');
    if (!out) return '<div class="sem">조건에 맞는 곳이 없어요</div>';
    const all = L.every(e => seen[e[0]]);
    return `<div class="sall"><button type="button" class="sck${all ? ' son' : ''}" data-ssall aria-pressed="${all}" aria-label="지금 보이는 ${L.length}곳 ${all ? '모두 지우기' : '모두 봤어요'}">${all ? '✓' : ''}</button><span class="sallt" data-ssall>전체 체크</span><span class="sallc">지금 보이는 ${L.length}곳</span></div>` + out;
  }
  function timeline(now) {
    const H = 60 * MIN, B = 12, bw = H / B, cnt = new Array(B).fill(0), seen = seenMap();
    D.E.forEach(e => { if (!cond(e) || seen[e[0]]) return; const w = nextWin(e, now); if (!w || w[0] > now + H) return; for (let k = 0; k < B; k++) { const s = now + k * bw, t = s + bw; if (w[0] < t && w[1] > s) cnt[k]++; } });
    const mx = Math.max(1, ...cnt);
    let wl = ''; for (let t = Math.ceil(now / PER) * PER; t < now + H; t += PER) wl += `<span class="swl" style="left:${((t - now) / H * 100).toFixed(2)}%" data-jtip="날씨가 바뀌는 때 (${hmK(t)})"></span>`;
    const bars = cnt.map((c, k) => `<span class="sbk${c ? '' : ' z'}" style="--h:${(c / mx * 100).toFixed(0)}%" data-jtip="${hmK(now + k * bw)}~${hmK(now + (k + 1) * bw)} · 안 본 곳 ${c}곳"><i></i><em>${c || ''}</em></span>`).join('');
    const ax = [0, 15, 30, 45, 60].map(m => `<span class="stk" style="left:${m / 60 * 100}%">${m ? '+' + m + '분' : '지금'}</span>`).join('');
    return `<div class="stl"><div class="stlh"><b>앞으로 1시간</b><span class="ssb">에오르제아 ${etTxt(etMinOf(now))} · 5분마다 볼 수 있는 안 본 곳 수 · 점선 = 날씨 바뀌는 때</span></div>
      <div class="sbars">${bars}${wl}</div><div class="sax">${ax}</div></div>`;
  }
  function side(now) {
    const seen = seenMap(), G = GA();
    const pr = EXP.map((t, i) => { const L = D.E.filter(e => e[2] === i), n = L.filter(e => seen[e[0]]).length; return `<div class="spr"><span>${t}</span><span class="spb"><i style="width:${(n / L.length * 100).toFixed(1)}%"></i></span><span class="sv">${n}/${L.length}</span></div>`; }).join('');
    const al = G ? D.E.filter(e => G.get(AID + (e[0] % 1000000))).map(e => { const w = nextWin(e, now); return `<div class="sal"><b>${esc(e[3])}</b><span>${w ? (w[0] <= now ? '지금' : hmK(w[0])) : ''}</span></div>`; }).join('') : '';
    return `<div class="sbx"><h4>확장팩별 진행</h4>${pr}</div>${G ? `<div class="sbx"><h4>내 탐험수첩 알람</h4>${al || '<p class="smt">카드의 🔔 를 누르면 다음에 볼 수 있을 때 알려 드려요.</p>'}</div>` : ''}
      <div class="sbx shl"><h4>알아 두면 좋아요</h4><p class="smt">시간·날씨 조건은 신생 탐험수첩에만 있어요(홍련 2곳은 시간만). 창천부터는 언제든 볼 수 있어요. 자리에 서서 정해진 감정표현을 하면 기록돼요.</p></div>`;
  }
  const XCOL = { '-1': '#b8a6f4', '0': '#9fc4f6', '1': '#93d7ee', '2': '#f4a6ab', '3': '#d2aef1', '4': '#93dcc2', '5': '#f5cf88' }; // 파스텔
  function draw(anim) {
    if (!body) return;
    if (!D) { body.innerHTML = dErr ? `<div class="sem"><b>탐험수첩을 못 불러왔어요</b> ${esc(dErr.message)}</div>` : '<div class="sem">탐험수첩 불러오는 중…</div>'; return; }
    const now = Date.now(), seen = seenMap(), tot = D.E.filter(e => seen[e[0]]).length, G = GA();
    const chips = [['-1', '전체'], ...EXP.map((t, i) => [String(i), t])].map(([k, t]) => { const L = k === '-1' ? D.E : D.E.filter(e => e[2] === +k), pc = L.length ? (L.filter(e => seen[e[0]]).length / L.length * 100).toFixed(1) : 0; return `<button type="button" class="sfp pf${String(S.exp) === k ? ' son' : ''}" data-pk="x${k}" style="--p:${pc}%;--c:${XCOL[k] || XCOL['-1']}" data-ssx="${k}">${t}<span class="sn">${k === '-1' ? D.E.length : D.E.filter(e => e[2] === +k).length}</span></button>`; }).join('');
    const prevP = {}; body.querySelectorAll('[data-pk]').forEach(e => { prevP[e.dataset.pk] = e.style.getPropertyValue('--p'); });
    body.innerHTML = `<div class="shd"><h2>📘 탐험수첩 <small>${tot}/${D.E.length} 봤어요</small></h2><span class="ssp"></span>${G && G.syncHtml ? G.syncHtml() : ''}</div>
      <div class="sfl">${chips}<button type="button" class="sfp${S.und ? ' son' : ''}" data-ssu aria-pressed="${S.und}">안 본 곳만</button><input type="search" class="sq" data-ssq placeholder="이름 · 지역 · 감정표현" value="${esc(S.q)}"></div>
      <div class="sgr"><div class="smn">${timeline(now)}<div data-sslist>${list(now)}</div></div><aside class="ssd">${side(now)}</aside></div>`;
    if (S.open && C.wireMap) C.wireMap(body.querySelector('.sc.sop .map'));
    body.querySelectorAll('.pf').forEach(e => e.classList.toggle('full', parseFloat(e.style.getPropertyValue('--p')) >= 100));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) body.querySelectorAll('[data-pk]').forEach(e => { const o = prevP[e.dataset.pk], n = e.style.getPropertyValue('--p'); if (o == null || o === n) return; e.style.setProperty('--p', o); e.classList.add('wv'); requestAnimationFrame(() => requestAnimationFrame(() => { e.style.setProperty('--p', n); setTimeout(() => e.classList.remove('wv'), 1400); })); });
  }
  function drawList() { const el = body && body.querySelector('[data-sslist]'); if (!el) return draw(false); el.innerHTML = list(Date.now()); if (S.open && C.wireMap) C.wireMap(body.querySelector('.sc.sop .map')); }
  let lastMin = 0;
  function upd() {
    if (!root || !root.isConnected) { clearInterval(tick); tick = 0; return; }
    if (!D) return; const now = Date.now();
    body.querySelectorAll('[data-ssat]').forEach(b => { b.textContent = dur(+b.dataset.ssat - now) + ' 뒤'; });
    const m = Math.floor(now / 20000); if (m !== lastMin) { lastMin = m; const y = host.scrollTop; const tl = body.querySelector('.stl'); if (tl) tl.outerHTML = timeline(now); if (!body.querySelector('input:focus')) drawList(); host.scrollTop = y; }
  }
  function toggleAlarm(id) {
    const G = GA(); if (!G) return; const e = D.E.find(x => x[0] === id); if (!e) return; const aid = AID + (id % 1000000);
    if (G.get(aid)) { G.remove(aid); say('알람을 지웠어요'); return; }
    const w = nextWin(e, Date.now()); if (!w) return;
    const z = D.Z[e[4]];
    G.add({ id: aid, gaSnap: () => ({ r: { s: w[0], d: w[1] - w[0] }, nm: e[3], ic: 0, z: z.ko, cd: `${EXP[e[2]]} ${e[1]}번 · /${e[10]}`, x: e[5], y: e[6], k: 'sslog' }), gaOpt: () => ({ lead: LEAD }) });
    say(w[0] <= Date.now() ? '지금 볼 수 있어요! 다음 창부터 알려 드려요' : `${hmK(w[0])} 시작 ${LEAD}분 전에 알려 드려요 · 사이트를 열어 둔 동안만 울려요`);
  }
  const say = t => { if (C.toast) C.toast(t); else { const G = GA(); if (G && G.notice) G.notice(t); } };
  function onClick(ev) {
    const t = ev.target;
    const x = t.closest('[data-ssx]'); if (x) { S.exp = +x.dataset.ssx; saveS(); draw(false); return; }
    if (t.closest('[data-ssu]')) { S.und = !S.und; saveS(); draw(false); return; }
    if (t.closest('[data-ssall]')) { const seen = seenMap(), q = S.q.trim(); const L = D.E.filter(e => (S.exp < 0 || e[2] === S.exp) && (!S.und || !seen[e[0]]) && (!q || (e[3] + ' ' + D.Z[e[4]].ko + ' ' + e[10]).includes(q))); const on = !L.every(e => seen[e[0]]); L.forEach(e => { if (!!seen[e[0]] !== on) setSeen(e[0], on); }); const y = host.scrollTop; draw(false); host.scrollTop = y; return; }
    const ck = t.closest('[data-ssck]'); if (ck) { const id = +ck.dataset.ssck, on = !seenMap()[id]; setSeen(id, on); const y = host.scrollTop; draw(false); host.scrollTop = y; return; }
    const al = t.closest('[data-ssal]'); if (al) { toggleAlarm(+al.dataset.ssal); const y = host.scrollTop; draw(false); host.scrollTop = y; return; }
    const op = t.closest('[data-ssop]'); if (op) { const id = +op.dataset.ssop; S.open = S.open === id ? 0 : id; drawList(); const c = body.querySelector(`.sc[data-sid="${id}"]`); if (c && S.open && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  }
  function onInput(ev) { if (ev.target.matches('[data-ssq]')) { S.q = ev.target.value; drawList(); } }

  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.textContent = `
.jss{--ok:#16a36a;--okb:#effaf4;--pri:#6d4fe0;--ac2:#efedff;--line:#e7e3f3}
.jss .shd{display:flex;align-items:center;gap:10px;margin:2px 0 10px}.jss .shd h2{margin:0;font-size:19px;white-space:nowrap}.jss .shd h2 small{font-size:13px;color:var(--sub);font-weight:700;margin-left:6px}.jss .shd .ssp{flex:1}
.jss .sfl{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;align-items:center}
@property --p{syntax:'<percentage>';inherits:true;initial-value:0%}
.jss .sfp.pf{position:relative;isolation:isolate;overflow:hidden;transition:--p 1.1s cubic-bezier(.3,.7,.3,1)}
.jss .sfp.pf::before{content:'';position:absolute;left:-2px;right:-2px;bottom:0;height:calc(var(--p) * 1.12);z-index:-1;pointer-events:none;background:linear-gradient(0deg,var(--c),color-mix(in srgb,var(--c) 45%,#fff));opacity:.5;
 -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 8'%3E%3Cpath d='M0 4 Q10 0 20 4 T40 4 V8 H0Z'/%3E%3C/svg%3E") 0 0/36px 7px repeat-x,linear-gradient(#000 0 0) 0 5px/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 8'%3E%3Cpath d='M0 4 Q10 0 20 4 T40 4 V8 H0Z'/%3E%3C/svg%3E") 0 0/36px 7px repeat-x,linear-gradient(#000 0 0) 0 5px/100% 100% no-repeat;animation:jsswv 2.4s linear infinite}
.jss .sfp.pf.wv::before{animation-duration:1s}.jss .sfp.pf.full:not(.wv)::before{-webkit-mask:none;mask:none;animation:none;height:100%}
@keyframes jsswv{to{-webkit-mask-position:36px 0,0 5px;mask-position:36px 0,0 5px}}
@media(prefers-reduced-motion:reduce){.jss .sfp.pf{transition:none}.jss .sfp.pf::before{animation:none}}
.jss .sfp{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:32px;padding:1px 13px 0;line-height:1;border-radius:999px;border:1px solid var(--line);background:#fff;color:inherit;font:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}
.jss .sfp.son{background:var(--ac2);border-color:#d6cffc;color:var(--pri)}.jss .sfp .sn{font-size:11px;color:var(--sub);font-weight:700}.jss .sfp.son .sn{color:var(--pri)}
.jss .sq{height:32px;border-radius:999px;border:1px solid var(--line);padding:0 14px;font:inherit;font-size:13px;min-width:180px;flex:1;max-width:280px;background:#fff;color:inherit}
.jss .sgr{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:16px;align-items:start}.jss .ssd{position:sticky;top:8px;display:grid;gap:10px}
.jss .stl{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:14px}.jss .stlh{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:8px}.jss .stlh .ssb{font-size:12px;color:var(--sub)}
.jss .stk2{position:relative;height:18px;background:#f4f2fa;border-radius:6px;overflow:hidden}.jss .ssg{position:absolute;inset:3px 0}.jss .ssgi{position:absolute;top:0;bottom:0;background:#6d4fe02e;border-radius:3px;box-shadow:inset 0 0 0 1px #6d4fe055}
.jss .snw{position:absolute;top:0;bottom:0;width:3px;background:var(--pri);z-index:2}.jss .swl{position:absolute;top:0;bottom:0;border-left:2px dashed #9b93c4;z-index:1}
.jss .sax{position:relative;height:18px;font-size:10.5px;color:var(--sub);font-variant-numeric:tabular-nums}.jss .stk{position:absolute;top:3px;transform:translateX(-50%);white-space:nowrap}.jss .stk:first-child{transform:none}.jss .stk:last-child{transform:translateX(-100%)}.jss .sbars{margin-top:14px}
.jss .sgp h3{display:flex;align-items:center;gap:8px;font-size:15px;margin:14px 0 8px}.jss .sgp h3 .shn{font-size:12px;color:var(--sub);font-weight:500}
.jss .scn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:20px;min-width:22px;padding:1.5px 7px 0;border-radius:999px;font-size:11.5px;font-weight:800;line-height:1;background:#f1eff8;color:var(--sub)}
.jss .sc{background:#fff;border:1px solid var(--line);border-radius:12px;margin-bottom:6px;overflow:hidden}.jss .sc.sdn{background:var(--okb)}.jss .sc.sop{box-shadow:0 4px 14px rgba(60,40,140,.12)}
.jss .srw{display:grid;grid-template-columns:26px 64px minmax(150px,1.2fr) minmax(0,1.5fr) auto 30px;gap:10px;align-items:center;padding:9px 12px}
.jss .sall{display:flex;align-items:center;gap:10px;padding:4px 14px 10px;white-space:nowrap}.jss .sallt{font-size:13.5px;font-weight:800;cursor:pointer}.jss .sallc{font-size:12px;color:var(--sub)}
.jss .sck{width:24px;height:24px;border-radius:7px;border:1.5px solid #cfc9e4;background:#fff;color:#fff;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;line-height:1}.jss .sck.son{background:var(--ok);border-color:var(--ok)}
.jss .sno{font-size:11.5px;color:var(--sub);font-variant-numeric:tabular-nums;white-space:nowrap}
.jss .snm{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer;min-width:0}.jss .snm b{font-size:14px;white-space:nowrap;word-break:keep-all}.jss .snm .szn{font-size:12px;color:var(--sub);white-space:nowrap}.jss .snm:hover b{color:var(--pri)}
.jss .scw{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.jss .swx,.jss .stm,.jss .stg,.jss .spl{display:inline-flex;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;height:22px;padding:1.5px 8px 0;border-radius:999px;font-size:11.5px;font-weight:700;line-height:1;white-space:nowrap}
.jss .swx{background:#fff;border:1px solid var(--line);padding-left:5px}.jss .swx.shit{background:var(--okb);border-color:#b9e6cf;color:#127a4f}.jss .stm{background:#f1eff8;color:#4a3d9a}
.jss .stg{background:#f6f5f8;color:var(--sub)}.jss .stg.semo{background:#fff;border:1px solid var(--line);color:inherit}.jss .stg.stp2{background:#fff6e3;color:#a86a00}.jss .stg.stp2.lo{background:#f6f3ea;color:#9a8a66}@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jss .stg.stp2{background:#3a2f17;color:#f0c46a}:root:not([data-theme=light]) .jss .stg.stp2.lo{background:#2c2a26;color:#a89f8a}}:root[data-theme=dark] .jss .stg.stp2{background:#3a2f17;color:#f0c46a}:root[data-theme=dark] .jss .stg.stp2.lo{background:#2c2a26;color:#a89f8a}
.jss .spl.sok{background:#e4f7ee;color:var(--ok)}.jss .spl.sany{background:var(--ac2);color:var(--pri)}.jss .spl.smu{background:#efedf5;color:var(--sub)}.jss .spl.skd{height:20px;font-size:11px;background:#fff;color:#a86a00}
.jss .scd{display:flex;flex-direction:column;align-items:flex-end;gap:2px;white-space:nowrap}.jss .scd b{font-size:13px;font-variant-numeric:tabular-nums}.jss .scd small{font-size:11px;color:var(--sub)}
.jss .sib,.jss .sib0{width:30px;height:30px}.jss .sib{border-radius:9px;border:1px solid var(--line);background:#fff;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;font-size:14px;filter:grayscale(1);opacity:.6}.jss .sib.son{background:var(--ac2);border-color:#d6cffc;filter:none;opacity:1}
.jss .sdt{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:14px;padding:4px 12px 14px;animation:jssIn .25s ease}@keyframes jssIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.jss .sdx dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0 0 8px;font-size:13px}.jss .sdx dt{color:var(--sub);white-space:nowrap}.jss .sdx dd{margin:0}
.jss .stp{background:#fff8e8;border:1px solid #f4e2b5;border-radius:12px;padding:10px 12px;margin-bottom:10px}.jss .stp b{display:flex;align-items:center;gap:6px;font-size:13px;color:#8a5a00}.jss .stp p{margin:5px 0 0;font-size:13.5px;line-height:1.6}.jss .stp small{display:block;margin-top:4px;color:var(--sub);font-size:11.5px}
.jss .sds{margin:0;font-size:12.5px;color:var(--sub);line-height:1.6}
.jss .sbx{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px}.jss .sbx h4{margin:0 0 8px;font-size:13.5px}.jss .sbx.shl{background:#f6f4ff}.jss .smt{margin:0;font-size:12.5px;color:var(--sub);line-height:1.6}
.jss .spr{display:grid;grid-template-columns:34px 1fr 52px;gap:8px;align-items:center;font-size:12.5px;margin:4px 0}.jss .spb{height:6px;background:#f1eff8;border-radius:3px;overflow:hidden}.jss .spb i{display:block;height:100%;background:var(--pri);border-radius:3px}.jss .spr .sv{text-align:right;color:var(--sub);font-variant-numeric:tabular-nums}
.jss .sal{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:12.5px}.jss .sal b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jss .sem{padding:30px;text-align:center;color:var(--sub)}
.jss .sbars{position:relative;display:grid;grid-template-columns:repeat(12,1fr);gap:4px;height:54px;align-items:end}.jss .sbk{position:relative;height:100%;display:flex;align-items:flex-end;justify-content:center}.jss .sbk i{display:block;width:100%;height:max(4px,calc(var(--h) * .8));background:linear-gradient(180deg,#8b74f0,#6d4fe0);border-radius:5px 5px 3px 3px}.jss .sbk.z i{background:#ece9f5;height:4px}.jss .sbk em{position:absolute;bottom:calc(var(--h) * .8 + 3px);font-style:normal;font-size:11px;font-weight:800;color:#4a3d9a;line-height:1}.jss .sbars .swl{position:absolute;top:0;bottom:0;border-left:2px dashed #9b93c4;z-index:1}
@media(max-width:1000px){.jss .sgr{grid-template-columns:minmax(0,1fr)}.jss .ssd{position:static}}
@media(max-width:760px){.jss .srw{grid-template-columns:26px minmax(0,1fr) auto 30px;gap:6px 8px}.jss .sno{display:none}.jss .scw{grid-column:2/5;grid-row:2}.jss .sdt{grid-template-columns:minmax(0,1fr)}.jss .sq{max-width:none}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jss{--line:#3a3550;--okb:#1d3329;--ac2:#2c2750}:root:not([data-theme=light]) .jss .sc,:root:not([data-theme=light]) .jss .stl,:root:not([data-theme=light]) .jss .sbx,:root:not([data-theme=light]) .jss .sfp,:root:not([data-theme=light]) .jss .sq,:root:not([data-theme=light]) .jss .swx,:root:not([data-theme=light]) .jss .stg.semo,:root:not([data-theme=light]) .jss .sck,:root:not([data-theme=light]) .jss .sib{background:#24212f}:root:not([data-theme=light]) .jss .stp{background:#33291a;border-color:#57452a}:root:not([data-theme=light]) .jss .sbx.shl{background:#2a2645}}
:root[data-theme=dark] .jss{--line:#3a3550;--okb:#1d3329;--ac2:#2c2750}:root[data-theme=dark] .jss .sc,:root[data-theme=dark] .jss .stl,:root[data-theme=dark] .jss .sbx,:root[data-theme=dark] .jss .sfp,:root[data-theme=dark] .jss .sq,:root[data-theme=dark] .jss .swx,:root[data-theme=dark] .jss .stg.semo,:root[data-theme=dark] .jss .sck,:root[data-theme=dark] .jss .sib{background:#24212f}:root[data-theme=dark] .jss .stp{background:#33291a;border-color:#57452a}:root[data-theme=dark] .jss .sbx.shl{background:#2a2645}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 + 위 0.5px */
.jss .swx.swx,.jss .stm.stm,.jss .stg.stg,.jss .spl.spl{line-height:22px;padding-top:.5px;padding-bottom:0}.jss .scn.scn{line-height:20px;padding-top:.5px;padding-bottom:0}
`; document.head.appendChild(css);
  }
  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); readS(); addCss(); host = el;
    host.innerHTML = '<div class="jss"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    draw(false); clearInterval(tick); tick = setInterval(upd, 1000);
    if (!D) load().then(() => { draw(true); openAt(); }, () => draw(false)); else openAt();
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'book' || o.tab !== 'sslog' || !D || !root || !root.isConnected) return; window.JamOpenAt = null;
    const e = o.id && D.E.find(x => x[0] === o.id); if (!e) return; S.exp = e[2]; S.und = false; S.q = ''; S.open = e[0]; draw(false);
    setTimeout(() => { const el = body && body.querySelector(`.sc[data-sid="${e[0]}"]`); if (el) window.JamHub.flash(el); }, 80);
  }
  addEventListener('jam:openat', openAt);
  function unmount() { clearInterval(tick); tick = 0; }
  addEventListener('jam:gath-sync', () => { if (root && root.isConnected) draw(false); });
  window.JamGathSS = { mount, unmount, load, _nextWin: (e, t) => nextWin(e, t), _wx: (r, t) => wxAt(r, t), _data: () => D };
})();
