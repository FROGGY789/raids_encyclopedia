/* gath-intu.js — ⚡ 채집 도우미 「직감 낚시」 탭 (출발 안내판 + 진행 화면) · 낚시 상세 「직감 요령」의 도착 계산
 *
 * gath.js 가 탭을 처음 열 때, 또는 gath-fish.js 가 직감 물고기 상세를 열 때만 받음 (같은 ?v=).
 * 자료: data/gather/intuplan.json (tools/intu-build.js) — 「어부의 직감」이 있어야 낚이는 33종만 모은 작은 묶음.
 * 날씨 · 창 계산은 gath-alarm.js(JamGathAlarm.fishWins)를 그대로 씀. 여기서는 「몇 시까지 낚시터에 있어야 하는지」만 계산(plan).
 * 도착 시각에는 이동 시간 · 낚아 올리는 시간이 없음 (근거 자료 없음 · 화면에 적음).
 * 저장: localStorage 'jamkeon.gath.intu' = { v:1, snd, exp, view:'list'|'run', s: 진행 중인 한 마리 } — 이 브라우저에만.
 *   s = { id, o:{고른 창}, n:{물고기:마리}, h:[낚은 차례], at:직감 켜진 때, cast:던진 때, done, was, ts }
 * 도착 알람: 알람 엔진에 id = 5000000 + 품목 id 로 넣음 (n.av = 미리 계산한 도착 시각들).
 */
(function () {
  'use strict';
  if (window.JamGathIntu) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const KEY = 'jamkeon.gath.intu', MIN = 60e3, HR = 36e5, DAYS = 90, LEAD = 5, EM = 175000 / 60;
  const EXP = ['신생', '창천', '홍련', '칠흑', '효월', '황금'], WD = '일월화수목금토';
  const TUG = { 1: '!', 2: '!!', 3: '!!!' }, TUGN = { 1: '약한 입질', 2: '강한 입질', 3: '매우 강한 입질' }, LURE = { 1: '거대한 루어', 2: '소박한 루어' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const GA = () => window.JamGathAlarm;
  const z2 = n => String(n).padStart(2, '0');
  const hm = t => { const d = new Date(t); return z2(d.getHours()) + ':' + z2(d.getMinutes()); };
  const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
  const dayN = (t, now) => Math.round((day0(t) - day0(now)) / 864e5);
  const md = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  // 날짜까지: 오늘이면 「08:00」 · 내일이면 「내일 08:00」 · 그 뒤는 「1월 9일 08:00」
  const dhm = (t, now) => { const n = dayN(t, now); return (n === 0 ? '' : n === 1 ? '내일 ' : md(t) + ' ') + hm(t); };
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + z2(s % 60); };
  const left = ms => { const m = Math.max(0, Math.ceil(ms / MIN)); return m < 60 ? m + '분' : m < 1440 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : Math.floor(m / 1440) + '일'; };
  const big = ms => ms > HR ? left(ms) : mmss(ms);
  const durK = s => { const m = Math.floor(s / 60), r = s % 60; return [m ? m + '분' : '', r ? r + '초' : ''].filter(Boolean).join(' '); };
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };

  /* ---------- 자료 ---------- */
  let P = null, dP = null, FB = new Map(), LIM = [], ANY = [];
  function load() {
    return dP || (dP = fetch('./data/gather/intuplan.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => {
      P = j; FB = new Map(j.f.map(f => [f.id, f])); LIM = j.f.filter(f => cond(f) || f.pr.some(cond)); ANY = j.f.filter(f => !LIM.includes(f)); return j;
    }).catch(e => { dP = null; throw e; }));
  }
  const nm = id => (P.n[id] || [''])[0];
  const ico = (id, c) => `<img class="ji-ic${c ? ' ' + c : ''}" src="${ICO(P.n[id][1])}" alt="" decoding="async" onerror="this.style.visibility='hidden'">`;
  const wn = l => l.map(w => P.w[w]).join('·');
  const condTx = o => [o.t ? `에오르제아 ${o.t[0]}~${o.t[1]}시` : '', (o.w || []).length ? ((o.pw || []).length ? wn(o.pw) + ' → ' : '') + wn(o.w) : ''].filter(Boolean).join(' · ');
  const bTx = b => (b || []).map(nm).join(' → ');
  const tug = n => n ? `<i class="ji-tg" title="${TUGN[n]}">${TUG[n]}</i>` : '';
  // 다른 물고기의 생미끼가 되는 물고기를 먼저
  const order = f => f.pr.slice().sort((x, y) => (f.pr.some(q => q !== y && (q.b || []).includes(y.id)) ? 1 : 0) - (f.pr.some(q => q !== x && (q.b || []).includes(x.id)) ? 1 : 0));

  /* ---------- 도착 계획 ----------
   * 기회 하나 = { S, E 목표 창 · arrive 늦어도 도착 · safe 넉넉히 도착(없으면 null) · marks [{id, a, b}] 조건 있는 먼저 잡을 물고기의 창
   *   · trig 직감을 켜는 물고기 id(0 = 언제나 잡히는 것) · hold 소장품 창을 들고 기다림 · tight 한 창에 채우기 빠듯 · unk 어림 모자람 } */
  const cond = p => !!(p.t || p.w || p.pw);
  const W = (o, f, now, k) => GA().fishWins({ t: o.t || null, w: o.w || null, pw: o.pw || null, wr: P.wr[f.wr] }, now, k, DAYS);
  function plan(f, now, k) {
    const C = f.pr.filter(cond), F = f.pr.filter(p => !cond(p)), D = f.d * 1000, out = [];
    if (!cond(f) && !C.length) return [];
    if (!C.length) return W(f, f, now, k).map(([S, E]) => ({ S, E, arrive: f.lead ? S - f.lead * MIN : S, safe: null, marks: [], trig: 0, unk: !f.lead }));
    const L = C.map(p => ({ p, w: W(p, f, now, 400) })), pad = (F.length ? f.leadF || 0 : 0) * MIN, seen = new Set();
    for (const [S, E] of cond(f) ? W(f, f, now, 400) : L[0].w) {
      const pick = L.map(({ p, w }) => { let i = -1; for (let j = 0; j < w.length && w[j][0] < E; j++) i = j; return i < 0 ? null : { p, i, w, a: w[i][0], b: w[i][1] }; });
      if (pick.some(x => !x)) continue;
      // 직감을 켤 물고기: 창 안에서 잡히는 조건 물고기 > 언제나 잡히는 물고기의 마지막 1마리 > 창 직전까지 잡히는 것 > 소장품 창 들고 있기
      const late = pick.slice().sort((x, y) => Math.min(y.b, E) - Math.min(x.b, E) || y.a - x.a)[0];
      let trig = 0, hold = 0;
      if (late.b > S) trig = late.p.id; else if (!F.length) { if (late.b > S - D) trig = late.p.id; else if (late.p.coll) { trig = late.p.id; hold = 1; } else continue; }
      const key = pick.map(x => x.a).join(); if (seen.has(key)) continue; seen.add(key);
      // 조건 물고기 창이 어림보다 짧으면 한 번 앞 창부터가 넉넉함 (현실 3시간 안쪽에 있을 때만)
      let safe = null, tight = 0;
      pick.forEach(x => { const len = (Math.min(x.b, E) - Math.max(x.a, now)) / MIN; if ((x.p.lead || 0) <= len) return; tight = 1; if (x.i > 0 && S - x.w[x.i - 1][0] < 3 * HR) safe = Math.min(safe == null ? Infinity : safe, x.w[x.i - 1][0]); });
      out.push({ S, E, arrive: Math.min(S, ...pick.map(x => x.a)) - pad, safe: safe == null ? null : safe - pad, marks: pick.map(x => ({ id: x.p.id, a: x.a, b: Math.min(x.b, E) })), trig, hold, tight, unk: f.pr.some(p => !p.lead) });
      if (out.length >= k) break;
    }
    return out;
  }
  const PC = new Map(); // 창이 끝날 때까지 기억
  function opps(f, now, k) {
    const c = PC.get(f.id); if (c && c.at <= now) { const l = c.l.filter(o => o.E > now); if (l.length >= k) return l.slice(0, k); }
    const l = plan(f, now, 6); PC.set(f.id, { at: now, l }); return l.slice(0, k);
  }
  const anyO = now => ({ S: now, E: Infinity, arrive: now, safe: null, marks: [], trig: 0, any: 1 });
  const oppOf = (f, now) => ANY.includes(f) ? anyO(now) : opps(f, now, 1)[0] || null;
  const list = now => LIM.map(f => ({ f, o: opps(f, now, 1)[0] })).filter(x => x.o).sort((a, b) => a.o.arrive - b.o.arrive || a.o.S - b.o.S);
  const stOf = (o, now) => now >= o.S ? 'open' : now >= o.arrive ? 'go' : 'wait';

  /* ---------- 저장 ---------- */
  let ST = null, warned = false, CX = null;
  const say = t => { if (CX && box) CX.toast(t); else if (GA()) GA().notice(t); };
  function read() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    const o = Object.assign({ v: 1, snd: 0, exp: -1, view: 'list', s: null }, j && typeof j === 'object' && !Array.isArray(j) ? j : {}), s = o.s, now = Date.now();
    if (s) {
      if (!FB.has(+s.id) || !s.o || !s.n || !(s.o.S > 0) || !(s.o.any || s.o.E > 0)) o.s = null;
      else { if (s.o.any) s.o.E = Infinity; s.h = Array.isArray(s.h) ? s.h : []; if (s.o.any ? now - (s.ts || 0) > 12 * HR : now > s.o.E + HR && !(s.at && now < s.at + FB.get(+s.id).d * 1000)) o.s = null; }
    }
    if (!o.s) o.view = 'list';
    if (!(o.exp >= -1 && o.exp < EXP.length)) o.exp = -1;
    return o;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(ST)); warned = false; }
    catch (e) { if (!warned) { warned = true; say('저장 공간이 꽉 차서, 새로고침하면 진행이 사라져요'); } }
  }

  /* ---------- 진행 (한 마리) ---------- */
  const got = p => (ST.s && ST.s.n[p.id]) || 0;
  function start(id, o) { ST.s = { id: +id, o, n: {}, h: [], at: 0, cast: 0, done: 0, was: 0, ts: Date.now() }; ST.view = 'run'; }
  /* 지금 할 일 { ph, p 물고기, until 다음 때 }
   * before 도착 전 · fill 채우기 · wait 물고기 때 기다림 · last 마지막 1마리 참기 · pop 소장품 창 닫기 · intu 직감 · lost 직감 끝 · closed 창 닫힘 · miss 이번 창에는 더 못 채움 · done 잡음 */
  function task(now) {
    const S = ST.s, f = FB.get(S.id), o = S.o, d = f.d * 1000;
    if (S.done) return { ph: 'done', f };
    if (S.at) { const e = Math.min(S.at + d, o.E); return now < e ? { ph: 'intu', f, until: e } : { ph: now < o.E ? 'lost' : 'closed', f }; }
    if (now >= o.E) return { ph: 'closed', f };
    const need = order(f).filter(p => got(p) < p.n), tot = need.reduce((t, p) => t + p.n - got(p), 0);
    if (!tot) return { ph: 'pop', f, until: o.S };
    if (!S.go && !S.h.length && now < o.arrive) return { ph: 'before', f, until: o.safe && o.safe > now ? o.safe : o.arrive };
    const A = need.map(p => ({ p, w: cond(p) ? W(p, f, now, 1)[0] : [0, Infinity] })).filter(x => x.w);
    const on = A.filter(x => x.w[0] <= now).sort((a, b) => (cond(b.p) ? 1 : 0) - (cond(a.p) ? 1 : 0) || a.w[1] - b.w[1]);
    // 마지막 1마리: 낚는 순간 직감이 켜지므로 직감이 창에 닿는 때까지 참음 (소장품은 창을 연 채 들고 있을 수 있어 바로 낚아도 됨)
    if (tot === 1 && now < o.S && !need[0].coll) {
      const p = need[0]; let ok = o.S;
      if (cond(p)) { const w = W(p, f, now, 8).find(w => w[1] + d > o.S); if (w) ok = w[1] <= o.S ? Math.max(w[0], Math.min(o.S - d / 2, w[1] - 90e3)) : Math.max(w[0], o.S); } // 창 직전까지만 무는 물고기: 직감이 창에 넉넉히 걸치게
      if (now < ok) return { ph: 'last', f, p, until: ok };
    }
    if (!on.length) { A.sort((a, b) => a.w[0] - b.w[0]); return A[0] && A[0].w[0] < o.E ? { ph: 'wait', f, p: A[0].p, until: A[0].w[0] } : { ph: 'miss', f }; }
    return { ph: 'fill', f, p: on[0].p, on: on.map(x => x.p), until: isFinite(on[0].w[1]) ? Math.min(on[0].w[1], o.E) : now < o.S ? o.S : o.E };
  }
  function add(pid) {
    const S = ST.s, f = FB.get(S.id), p = f.pr.find(x => x.id === +pid), now = Date.now(); if (!p || S.at || S.done || got(p) >= p.n) return;
    S.n[p.id] = got(p) + 1; S.h.push(p.id); S.cast = 0; S.go = 1;
    if (f.pr.every(x => got(x) >= x.n) && !p.coll) S.at = now; // 소장품이면 창을 닫을 때 켜짐
  }
  function undo() { const S = ST.s, p = S.h.pop(); if (!p) return; S.n[p] = Math.max(0, (S.n[p] || 0) - 1); S.at = 0; S.cast = 0; }
  function nextOpp() { const f = FB.get(ST.s.id), now = Date.now(), l = opps(f, now, 3).filter(o => o.S > ST.s.o.S); if (l[0]) start(f.id, l[0]); else { ST.view = 'list'; ST.s = null; } }

  // 진행 화면 · 작은 창이 같이 쓰는 글
  function view(now) {
    const t = task(now), f = t.f, o = ST.s.o, p = t.p, up = t.until ? t.until - now : 0, T = x => dhm(x, now), NM = nm(f.id);
    let c = t.ph, num, say, sub = '', ab = '', plus = null, hot = 0;
    const B = (a, tx, g) => `<button type="button" class="ji-bt${g ? ' g' : ''}" data-a="${a}">${tx}</button>`;
    if (c === 'before') { const sf = o.safe && t.until === o.safe; num = big(up); say = sf ? `${T(o.safe)}까지 가면 넉넉해요` : `${T(t.until)}까지 낚시터로`; sub = sf ? `늦어도 ${T(o.arrive)}까지는 도착해 주세요` : `${f.z} · ${f.sp}`; ab = B('go', '도착했어요'); }
    else if (c === 'fill') { num = isFinite(up) ? big(up) : `${got(p)}/${p.n}`; say = `${jo(nm(p.id), '을', '를')} ${p.n - got(p)}마리 더 낚으세요`; sub = !isFinite(up) ? '창이 따로 없어서 언제든 채우면 돼요' : cond(p) ? `${nm(p.id)} 때가 ${T(t.until)}에 끝나요` : now < o.S ? `${T(o.S)}에 창이 열려요` : `${T(o.E)}에 창이 닫혀요`; plus = p; }
    else if (c === 'wait') { num = big(up); say = `${T(t.until)}부터 ${nm(p.id)}`; sub = '잡은 마릿수는 이 낚시터에 있으면 남아요'; }
    else if (c === 'last') { num = big(up); say = '마지막 1마리는 아껴 두세요'; sub = `${T(t.until)}${t.until === o.S ? '에 창이 열리면' : '부터'} ${jo(nm(p.id), '을', '를')} 낚아 주세요`; plus = p; }
    else if (c === 'pop') { const w = now < o.S; num = w ? big(o.S - now) : '지금'; say = w ? '소장품 창을 그대로 두세요' : '소장품 창을 닫으세요'; sub = '창을 닫는 순간 직감이 켜져요'; ab = B('on', '창 닫음 · 직감 시작'); }
    else if (c === 'intu') { num = mmss(up); say = now < o.S ? `${T(o.S)}에 창이 열려요` : `${jo(NM, '을', '를')} 노리세요`; sub = `${esc(bTx(f.b))}${f.b.length > 1 ? ' 생미끼' : ''} · 입질 ${TUG[f.tg]}`; if (up < 30e3) hot = 1; ab = B('ok', '낚았어요') + B('re', '직감 시간 갱신', 1); }
    else if (c === 'done') { num = '잡았어요'; say = NM; sub = '도감에 잡음으로 표시했어요'; ab = B('list', '목록으로') + B('und', '되돌리기', 1); }
    else if (c === 'lost') { num = isFinite(o.E) ? big(o.E - now) : '끝'; say = '직감이 끝났어요. 다시 채우세요'; sub = isFinite(o.E) ? `${T(o.E)}까지 한 번 더 할 수 있어요` : '언제든 다시 채우면 돼요'; ab = B('reset', '다시 채우기') + B('ok', '낚았어요', 1); }
    else { num = hm(o.E); say = c === 'miss' ? '이번 창에는 더 채울 수 없어요' : '이번 창이 닫혔어요'; sub = c === 'miss' ? '먼저 잡을 물고기의 때가 지났어요' : `${T(o.E)}에 닫혔어요`; ab = B('nx', '다음 창으로') + (ST.s.at ? B('ok', '낚았어요', 1) : ''); }
    return { t, f, o, c, cls: hot ? 'hot' : c, num, say: esc(say), sub, tg: p || f, ab, plus, now };
  }

  /* ---------- 소리 ---------- */
  let AC = null;
  function beep(n) {
    if (!n || !ST.snd) return;
    try { const C = window.AudioContext || window.webkitAudioContext; AC = AC || new C(); if (AC.state === 'suspended') AC.resume().catch(() => {}); for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + .03 + i * .25; o.frequency.value = 880; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.start(t); o.stop(t + .22); } } catch (e) {}
  }
  const BEEP = { intu: 3, hot: 4, lost: 2, closed: 1, miss: 1, fill: 1, wait: 1 };

  /* ---------- 화면 조각 ---------- */
  let box = null, root = null, sel = 0, sheet = false, qAll = false, sure = 0, LAST = '';
  // 바뀐 것만 다시 그림 (누르는 중에 단추가 바뀌지 않게) · 다시 그려도 초점은 같은 단추에
  function put(el, html) {
    if (!el || el._h === html) return; const doc = el.ownerDocument, ae = doc.activeElement, k = ae && ae !== el && el.contains(ae) ? ['a', 'p', 'id', 'fish', 'x'].filter(x => ae.dataset[x] != null).map(x => `[data-${x}="${ae.dataset[x]}"]`).join('') : '';
    el._h = html; el.innerHTML = html; if (k) { const b = el.querySelector(k); if (b) b.focus({ preventScroll: true }); }
  }
  const txt = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const cau = id => !!(GA() && GA().caught(id));
  const fishB = (id, c) => `<button type="button" class="ji-fl${c ? ' ' + c : ''}" data-fish="${id}">${esc(nm(id))}</button>`;
  const alarmOff = () => { const A = window.JamAuth; return !!(A && A.active && A.ready && A.can('gath.alarm') === 'h'); };

  function rowsHtml(now) {
    let d = null, h = '';
    for (const { f, o } of list(now)) {
      if (ST.exp >= 0 && f.exp !== ST.exp) continue;
      const st = stOf(o, now), dt = Math.max(o.arrive, now), n = dayN(dt, now);
      if (n !== d) { d = n; if (n) h += `<div class="ji-day">${n === 1 ? '내일 ' : ''}${md(dt)} ${WD[new Date(dt).getDay()]}</div>`; }
      const sf = o.safe && o.safe > now ? `넉넉히 ${dayN(o.safe, now) !== n ? dhm(o.safe, now) : hm(o.safe)}` : o.tight ? '채우기 빠듯' : o.unk ? '어림 모자람' : '';
      const tx = st === 'open' ? '창 열림' : st === 'go' ? '지금 출발' : left(o.arrive - now) + ' 뒤', al = GA().has(GA().IID + f.id);
      h += `<div class="ji-r${sel === f.id ? ' sel' : ''}${o.arrive - now > 6 * HR ? ' far' : ''}" data-id="${f.id}" role="button" tabindex="0" aria-label="${esc(nm(f.id))} 고르기"><span><span class="ji-t">${hm(o.arrive)}</span>${sf ? `<small class="sf">${sf}</small>` : ''}</span><span class="ji-f"><span class="ji-iw">${ico(f.id)}${cau(f.id) ? '<i class="ji-ck" title="잡았어요">✓</i>' : ''}</span><span><b><span data-fish="${f.id}">${esc(nm(f.id))}</span>${al ? '<i class="ji-al" title="도착 알람 켜짐">🔔</i>' : ''}</b><small>${esc(f.sp)}</small></span></span><span class="ji-pp">${order(f).map(p => `<span title="${esc(nm(p.id))}">${ico(p.id, 'm')}<em>${p.n}${p.t && String(p.t) !== String(f.t) ? `<small>${p.t[0]}~${p.t[1]}시</small>` : ''}</em></span>`).join('')}</span><span class="ji-w">${hm(o.S)} ~ ${hm(o.E)}<small>${dayN(o.S, now) !== n ? md(o.S) + ' · ' : ''}${Math.round((o.E - o.S) / MIN)}분 동안</small></span><span class="ji-st ${st}">${tx}</span></div>`;
    }
    return h || '<div class="ji-day">이 확장팩에는 시간을 맞출 물고기가 없어요</div>';
  }
  const active = now => { if (!ST.s) return null; const ph = task(now).ph; return ph === 'done' || ph === 'closed' || ph === 'miss' ? null : ST.s; };
  function ticket(now) {
    const f = FB.get(sel), o = f && oppOf(f, now); if (!f) return ''; if (!o) return `<div class="ji-tp">${ico(f.id, 'l')}<div>${fishB(f.id)}<small>90일 안에 창이 없어요</small></div></div>`;
    const T = t => dhm(t, now), st = stOf(o, now); let c = '', p1, sm;
    if (o.any) { p1 = '언제든 할 수 있어요'; sm = f.lead ? `채우는 데 약 ${f.lead}분 (입질 기다리는 시간만)` : '채우는 시간은 확인 안 됨'; }
    else if (st === 'open') { c = 'op'; p1 = '창이 열려 있어요 · 닫히기까지'; sm = `${T(o.E)}에 닫혀요`; }
    else if (st === 'go') { p1 = '지금 출발하세요 · 창 열리기까지'; sm = `${hm(o.arrive)} 도착이 알맞았어요. 창은 ${T(o.S)}에 열려요`; }
    else if (o.safe && o.safe > now) { p1 = '넉넉히 도착까지'; sm = `넉넉히 ${T(o.safe)} · 늦어도 ${T(o.arrive)}까지 도착`; }
    else { p1 = '늦어도 도착까지'; sm = `${T(o.arrive)}까지 낚시터에 도착해 주세요`; }
    const nt = o.any ? '' : o.tight ? '먼저 잡을 물고기를 채우기에 빠듯해요' : o.unk ? '채우는 시간 기록이 모자라요. 더 일찍 가면 좋아요' : '';
    const li = order(f).map(p => { const m = o.marks.find(x => x.id === p.id); return `<li>${ico(p.id, 'm')}${fishB(p.id)}<b class="ji-n">${p.n}마리</b><span class="d">${esc(bTx(p.b))}${p.tg ? ` · ${tug(p.tg)}` : ''}${p.bt ? ` · ${p.bt[0]}~${p.bt[1]}초` : ''}${p.lu ? ` · ${LURE[p.lu]}` : ''}${p.coll ? ' · 소장품' : ''}${cond(p) ? `<br>${condTx(p)}에만` : ''}${m ? `<br><em>${T(m.a)} ~ ${hm(m.b)}</em>` : ''}</span></li>`; }).join('');
    const mz = pc => (pc - 1) * (f.sf || 100) / 100 / 41 * 100, px = mz(f.x), py = mz(f.y), tx = Math.min(50, Math.max(0, px - 25)), ty = Math.min(84, Math.max(0, py - 8));
    const s = active(now), same = s && s.id === f.id && (o.any || s.o.S === o.S), a = GA().get(GA().IID + f.id);
    const nx = o.any ? [] : opps(f, now, 3).filter(x => x.S > o.S);
    return `<button type="button" class="ji-cl" data-a="cl" aria-label="닫기">×</button><div class="ji-mp"><img src="https://v2.xivapi.com/api/asset/map/${f.map}" alt="" decoding="async" style="transform:translate(-${tx.toFixed(2)}%,-${ty.toFixed(2)}%)" onerror="this.remove()"><i style="left:${((px - tx) * 2).toFixed(1)}%;top:${((py - ty) / .16).toFixed(1)}%"></i><span>${esc(f.z)} X ${f.x.toFixed(1)} Y ${f.y.toFixed(1)}</span></div>
      <div class="ji-tp">${ico(f.id, 'l')}<div>${fishB(f.id)}<small>${o.any ? '창 없음' : `창 ${T(o.S)} ~ ${hm(o.E)}`} · 직감 ${durK(f.d)}</small></div></div>
      <div class="ji-now ${c}"><p>${p1}</p><div class="big" data-big>${o.any ? '지금' : ''}</div><small>${sm}</small>${nt ? `<small class="nt">${nt}</small>` : ''}</div>
      <ol class="ji-sp">${li}<li>${ico(f.id, 'm')}${fishB(f.id)}<b class="ji-n">직감 ${durK(f.d)}</b><span class="d">${esc(bTx(f.b))} · ${tug(f.tg)}${f.bt ? ` · ${f.bt[0]}~${f.bt[1]}초` : ''}${cond(f) ? `<br>${condTx(f)}` : ''}</span></li></ol>
      <div class="ji-ac"><button type="button" class="ji-b1" data-a="${same ? 'cont' : 'arr'}">${same ? '이어서 하기' : sure === f.id ? '하던 진행을 지우고 시작' : '도착했어요'}</button>${o.any || alarmOff() ? '' : `<button type="button" class="ji-b2${a ? ' on' : ''}" data-a="alarm" aria-pressed="${!!a}">${a ? '도착 알람 켜짐' : '도착 알람 받기'}</button>`}</div>${nx.length ? `<p class="ji-nx">그다음 창 ${nx.map(x => dhm(x.S, now)).join(' · ')}</p>` : ''}`;
  }
  const upTo = (o, now) => { const st = stOf(o, now); return (st === 'open' ? o.E : st === 'go' ? o.S : o.safe && o.safe > now ? o.safe : o.arrive) - now; };

  function boardHtml(v) {
    const { f, o, c, t, tg, now } = v, MX = Math.max(45, tg.bt ? tg.bt[1] + 4 : 0), z = tg.bt, pl = ['fill', 'last', 'wait'].includes(c), T = x => dhm(x, now);
    const lamps = order(f).map(p => { const on = !pl || (t.on ? t.on.some(x => x.id === p.id) : t.p && t.p.id === p.id), full = got(p) >= p.n; return `<div class="ji-l${on ? '' : ' off'}">${ico(p.id)}<span>${fishB(p.id)}<small>${cond(p) ? condTx(p) : esc(bTx(p.b))}</small></span><span class="ji-lp${p.n > 6 ? ' sm' : ''}" role="img" aria-label="${p.n}마리 가운데 ${got(p)}마리">${Array.from({ length: p.n }, (_, i) => `<i class="${i < got(p) ? 'on' : ''}"></i>`).join('')}</span>${pl ? `<button type="button" class="ji-pl" data-a="+" data-p="${p.id}"${full ? ' disabled' : ''} aria-label="${esc(nm(p.id))} 한 마리 낚음">+1</button>` : '<i></i>'}</div>`; }).join('');
    const cs = z && ['fill', 'last', 'intu'].includes(c), on = !!ST.s.cast, ub = ST.s.h.length && c !== 'done' ? '<button type="button" class="ji-bt g" data-a="undo">방금 것 빼기</button>' : '';
    return `<div class="ji-h">${ico(f.id, 'l')}<div>${fishB(f.id)}<small>${esc(f.sp)} · ${o.any ? '언제든' : `창 ${T(o.S)}~${hm(o.E)}`}</small></div><div class="sp"><button type="button" class="ji-tl" data-a="list">목록</button><button type="button" class="ji-tl${ST.snd ? ' on' : ''}" data-a="snd" aria-pressed="${!!ST.snd}">소리 ${ST.snd ? '켬' : '끔'}</button><button type="button" class="ji-tl${miniOn() ? ' on' : ''}" data-a="pip">${miniOn() ? '작은 창 닫기' : '작은 창으로'}</button></div></div>
      <div class="ji-bg"><div class="ji-num${/^\d+[:/]\d+$/.test(v.num) ? '' : ' tx'}" data-num></div><div class="ji-say">${v.say}<small>${v.sub}</small></div></div><div class="ji-lm">${lamps}</div>
      ${cs ? `<div class="ji-cs"><div class="l"><b>${esc(nm(tg.id))} 입질 ${TUG[tg.tg] || ''} ${z[0]}~${z[1]}초</b><span>${on ? '' : '낚싯대를 던질 때 눌러 주세요'}</span><button type="button" class="ji-tl${on ? ' on' : ''}" data-a="cast"><span data-cast>${on ? '' : '던졌어요'}</span></button></div><div class="ji-sc"><i class="z" style="left:${(z[0] / MX * 100).toFixed(2)}%;width:${((z[1] - z[0]) / MX * 100).toFixed(2)}%"></i>${on ? `<i class="nd" data-nd data-mx="${MX}"></i>` : ''}</div></div>` : ''}
      ${v.ab || ub ? `<div class="ji-ab">${v.ab}${ub}</div>` : ''}`;
  }
  function queueHtml(now) {
    const L = list(now), n = qAll ? 99 : 9;
    return '<h2>다음에 열리는 물고기</h2>' + L.slice(0, n).map(({ f, o }) => { const st = stOf(o, now), dn = dayN(o.arrive, now); return `<button type="button" data-id="${f.id}" class="${ST.s && ST.s.id === f.id ? 'sel' : ''}">${ico(f.id)}<span><b>${esc(nm(f.id))}</b><small>${esc(f.sp)}</small></span><span class="r"><b>${hm(o.arrive)}</b><small>${st === 'open' ? '창 열림' : st === 'go' ? '지금 출발' : dn > 0 ? (dn === 1 ? '내일' : md(o.arrive)) : left(o.arrive - now) + ' 뒤'}</small></span></button>`; }).join('') + `<button type="button" data-a="more" class="ji-mo">${qAll ? '접기' : '모두 보기'}</button>`;
  }
  const miniHtml = (v, flo) => `<div class="ji-mini ji-bd ${v.cls}"><div class="a">${ico(v.f.id, 's')}<b>${esc(nm(v.f.id))}</b><span>${v.o.any ? '' : `창 ${hm(v.o.S)}~${hm(v.o.E)}`}</span>${flo ? '<button type="button" class="x" data-a="pip" aria-label="작은 창 닫기">×</button>' : ''}</div><div class="n${/^\d+[:/]\d+$/.test(v.num) ? '' : ' tx'}" data-num></div><div class="s">${v.c === 'intu' ? `입질 ${TUG[v.f.tg]} ${v.f.bt[0]}~${v.f.bt[1]}초` : v.say}</div><div class="k">${v.plus ? `<button type="button" data-a="+" data-p="${v.plus.id}">${ico(v.plus.id, 's')}${got(v.plus)} / ${v.plus.n} · 낚음</button>` : v.ab.replace(/class="ji-bt( g)?"/g, '').replace(' · 직감 시작', '').replace('직감 시간 ', '')}</div></div>`;

  /* ---------- 작은 창: 항상 위(되는 브라우저) · 안 되면 화면 안 ---------- */
  let PIP = null, FLO = null, mTick = '';
  const miniOn = () => !!(PIP || FLO);
  function miniClose() { if (PIP) { const p = PIP; PIP = null; try { p.close(); } catch (e) {} } if (FLO) { FLO.remove(); FLO = null; } loop(); }
  function floOpen() { FLO = document.createElement('div'); FLO.className = 'jgi-m jgi-flo'; FLO.addEventListener('click', act); document.body.appendChild(FLO); }
  async function miniOpen() {
    if (miniOn()) { miniClose(); return; }
    if (!('documentPictureInPicture' in window)) { floOpen(); return; }
    try {
      const w = await documentPictureInPicture.requestWindow({ width: 344, height: 236 }), d = w.document;
      d.documentElement.lang = 'ko'; d.title = '직감 낚시';
      const st = d.createElement('style'); st.textContent = [...document.styleSheets].map(s => { try { return [...s.cssRules].filter(r => r.type === 5 && /Pretendard/.test(r.cssText)).map(r => r.cssText).join(''); } catch (e) { return ''; } }).join('') + css + 'html,body{margin:0;height:100%;overflow:hidden}'; d.head.appendChild(st);
      d.body.className = 'jgi-m pip'; d.body.addEventListener('click', act); w.addEventListener('pagehide', () => { if (PIP === w) { PIP = null; loop(); tick(); } }); PIP = w;
    } catch (e) { floOpen(); }
  }

  /* ---------- 1/4초마다 ---------- */
  function tick() {
    if (!P || !GA() || !ST) return; const now = Date.now();
    if (box && !box.isConnected) { box = root = null; loop(); }
    const run = ST.view === 'run' && ST.s, need = run || (miniOn() && ST.s), v = need ? view(now) : null;
    if (v) { const k = ST.s.id + '|' + ST.s.o.S + '|', c = k + v.cls; if (LAST && LAST !== c && LAST.startsWith(k)) beep(BEEP[v.cls] || 0); LAST = c; } else LAST = '';
    if (miniOn() && !v) miniClose();
    if (root) {
      root.classList.toggle('run', !!run);
      const L = root.querySelector('.ji-list'), R = root.querySelector('.ji-run'); L.hidden = !!run; R.hidden = !run;
      if (run) {
        const b = R.querySelector('.ji-bd'); if (b.className !== 'ji-bd ' + v.cls) b.className = 'ji-bd ' + v.cls;
        put(b, boardHtml(v)); put(R.querySelector('.ji-q'), queueHtml(now));
        if (ST.s.cast) { const el = (now - ST.s.cast) / 1000, nd = b.querySelector('[data-nd]'); if (nd) nd.style.left = Math.min(100, el / nd.dataset.mx * 100).toFixed(2) + '%'; txt(b.querySelector('[data-cast]'), `${Math.min(999, Math.floor(el))}초째 · 다시`); }
      } else {
        if (!sel || !FB.has(sel)) { const l = list(now); sel = l[0] ? l[0].f.id : ANY[0].id; }
        const s = active(now); put(root.querySelector('.ji-rs'), s ? `<b>${esc(nm(s.id))}</b><span>낚는 중이에요</span><button type="button" class="ji-tl on" data-a="cont">이어서 하기</button>` : ''); root.querySelector('.ji-rs').hidden = !s;
        put(root.querySelector('.ji-rows'), rowsHtml(now)); put(root.querySelector('.ji-tk'), ticket(now));
        const f = FB.get(sel), o = oppOf(f, now); if (o && !o.any) txt(root.querySelector('[data-big]'), big(upTo(o, now)));
        root.querySelectorAll('.ji-any [data-id]').forEach(b => b.classList.toggle('on', +b.dataset.id === sel));
        root.querySelector('.ji-tk').classList.toggle('open', sheet); const h = root.closest('.jgt-host'); if (h && sheet && h.style.zIndex !== '75') h.style.zIndex = '75';
      }
      root.querySelectorAll('.ji-bd [data-num]').forEach(e => txt(e, v ? v.num : ''));
    }
    if (v) for (const m of [PIP && PIP.document.body, FLO]) if (m) { put(m, miniHtml(v, m === FLO)); txt(m.querySelector('[data-num]'), v.num); }
  }
  // 창을 가려 두면 브라우저가 시계를 1분에 한 번으로 늦춤 → 소리를 켠 진행 중에는 일꾼(Worker) 시계를 같이 씀
  let iv = 0, wk = null;
  function loop() {
    const on = !!(box || miniOn()), w = on && ST && ST.snd && ST.s && ST.view === 'run';
    if (on && !iv) iv = setInterval(tick, 250); else if (!on && iv) { clearInterval(iv); iv = 0; }
    if (w && !wk) { try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),500)'], { type: 'text/javascript' })); wk = new Worker(u); URL.revokeObjectURL(u); wk.onmessage = () => { if (document.hidden) tick(); }; } catch (e) { wk = null; } }
    else if (!w && wk) { wk.terminate(); wk = null; }
  }

  /* ---------- 도착 알람 ---------- */
  const qOf = (f, now) => { const q = []; plan(f, now, 60).forEach(o => { const a = o.safe != null ? o.safe : o.arrive; if (!q.length || a > q[q.length - 1][0]) q.push([a, o.E]); }); return q; };
  function alarm(id) {
    const G = GA(), f = FB.get(id), aid = G.IID + id, now = Date.now();
    if (G.has(aid)) { G.remove(aid); say('도착 알람을 지웠어요'); return; }
    G.add({ id: aid, gaSnap: () => ({ av: qOf(f, now), nm: nm(id), ic: P.n[id][1], z: f.z, x: f.x, y: f.y, cd: f.sp, k: 'intu' }), gaOpt: () => ({ lead: LEAD }) });
    let ok = false; try { ok = JSON.parse(localStorage.getItem('jamkeon.gath.alarm')).list.some(a => a.id === aid); } catch (e) {}
    say(ok ? `도착 시각 ${LEAD}분 전에 알려 드려요 · 오른쪽 위 🔔 에서 바꿀 수 있어요` : '저장 공간이 꽉 차서, 새로고침하면 알람이 사라져요');
  }
  // 탭을 열 때 앞으로의 도착 시각을 다시 채움 (이미 시작된 것은 그대로 두어 두 번 울리지 않게)
  function fillAlarms() {
    const G = GA(), now = Date.now();
    G.list().filter(a => a.n.av).forEach(a => { const f = FB.get(a.id - G.IID); if (!f) return; const cur = a.n.av.filter(x => x[0] <= now && x[1] > now).slice(-1), l = cur.length ? cur[0][1] : 0; G.setQ(a.id, cur.concat(qOf(f, now).filter(x => x[1] > l))); });
  }

  /* ---------- 누르기 ---------- */
  function setSheet(on) {
    if (on && box) { box.classList.remove('in'); if (root && !sheet) root.querySelector('.ji-tk').scrollTop = 0; } // 탭 등장 움직임이 남긴 transform 이 전체 화면 시트를 가두지 않게
    sheet = on; if (!on && root) { const h = root.closest('.jgt-host'); if (h) h.style.zIndex = ''; } }
  function toTop() { const h = root && root.closest('.jgt-host'); if (h && root.getBoundingClientRect().top < 0) h.scrollTop += root.getBoundingClientRect().top - 84; }
  // 어느 물고기 이름이든 그 직감 물고기의 낚시터 기준으로 상세를 열기
  const spotOf = el => { const r = el.closest('.ji-r'), f = FB.get(r ? +r.dataset.id : el.closest('.ji-run') && ST.s ? ST.s.id : sel); return f ? f.s : null; };
  async function act(e) {
    const fi = e.target.closest('[data-fish]');
    if (fi && CX && (fi.tagName === 'BUTTON' || matchMedia('(min-width:701px)').matches)) { CX.openFish(+fi.dataset.fish, fi.tagName === 'BUTTON' ? fi : fi.closest('[data-id]'), spotOf(fi)); return; }
    const b = e.target.closest('[data-a],[data-id],[data-x]'); if (!b || b.disabled) return; const a = b.dataset.a, s = ST.s, now = Date.now();
    if (b.dataset.id) { sel = +b.dataset.id; sure = 0; const r = ST.view === 'run'; if (r) { ST.view = 'list'; toTop(); } setSheet(matchMedia('(max-width:700px)').matches); }
    else if (b.dataset.x) { ST.exp = +b.dataset.x; root.querySelectorAll('.ji-flt button').forEach(x => { const on = +x.dataset.x === ST.exp; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }
    else if (a === 'cl') { setSheet(false); tick(); const r = root.querySelector(`.ji-r[data-id="${sel}"]`); if (r) r.focus({ preventScroll: true }); return; }
    else if (a === 'more') { qAll = !qAll; tick(); return; }
    else if (a === 'alarm') { alarm(sel); tick(); return; }
    else if (a === 'arr') {
      const ac = active(now); if (ac && ac.h.length && sure !== sel) { sure = sel; tick(); setTimeout(() => { sure = 0; tick(); }, 5000); return; }
      const f = FB.get(sel), o = oppOf(f, now); if (!o) return; start(sel, o); ST.s.go = 1; sure = 0; setSheet(false); toTop();
    }
    else if (a === 'cont') { ST.view = 'run'; setSheet(false); toTop(); }
    else if (a === 'list') { sel = s ? s.id : sel; ST.view = 'list'; if (s && s.done) { ST.s = null; } if (miniOn() && !ST.s) miniClose(); }
    else if (a === 'snd') { ST.snd = ST.snd ? 0 : 1; beep(1); }
    else if (a === 'pip') await miniOpen();
    else if (!s) return;
    else if (a === '+') add(b.dataset.p);
    else if (a === 'undo') undo();
    else if (a === 'go') s.go = 1;
    else if (a === 'cast') s.cast = now;
    else if (a === 'on' || a === 're') { s.at = now; s.cast = 0; }
    else if (a === 'ok') { s.was = cau(s.id) ? 1 : 0; s.done = now; s.cast = 0; GA().caught(s.id, true); }
    else if (a === 'und') { s.done = 0; if (!s.was) GA().caught(s.id, false); }
    else if (a === 'reset') { s.n = {}; s.h = []; s.at = 0; s.cast = 0; s.go = 1; }
    else if (a === 'nx') nextOpp();
    if (ST.s) ST.s.ts = now;
    save(); loop(); tick();
  }

  /* ---------- 모양 ---------- */
  const css = `
.jgi,.jgi-m{--ji-ink:#221d3d;--ji-sub:#6b6585;--ji-card:#fff;--ji-ln:#eeebf5;--ji-hv:#f3f0fc;--ji-pri:#5b3fd6;--ji-tg:#b04a10;color:var(--ji-ink);font:400 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all}
.jgi *,.jgi-m *{box-sizing:border-box}.jgi [hidden]{display:none!important}
.jgi button,.jgi-m button{all:unset;box-sizing:border-box;cursor:pointer;font-family:inherit}.jgi button:focus-visible,.jgi-m button:focus-visible,.jgi .ji-r:focus-visible{outline:3px solid #8b74f0;outline-offset:2px}.jgi .ji-r:focus-visible{outline-offset:-3px}
.jgi button:disabled{opacity:.35;cursor:default}
.ji-ic{width:36px;height:36px;border-radius:8px;display:block;flex:none;background:#2a2740}.ji-ic.s{width:24px;height:24px;border-radius:6px}.ji-ic.m{width:30px;height:30px;border-radius:7px}.ji-ic.l{width:56px;height:56px;border-radius:12px}
.jgi .ji-fl{white-space:nowrap}.jgi .ji-fl:hover,.jgi .ji-r [data-fish]:hover{text-decoration:underline;text-underline-offset:3px}
.jgi .ji-main{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:20px;align-items:start}
.jgi .ji-rs{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 20px;margin-bottom:12px;border-radius:16px;background:#ffd166;color:#221d3d;white-space:nowrap}.jgi .ji-rs b{font-size:15px;font-weight:700}.jgi .ji-rs .ji-tl{margin-left:auto;background:#221d3d;color:#ffd166}
.jgi .ji-a{background:#17142a;color:#f4f2fb;border-radius:20px;padding:8px 0 14px;overflow:hidden}
.jgi .ji-bh{display:flex;align-items:center;gap:8px 16px;padding:14px 26px 12px;flex-wrap:wrap}.jgi .ji-bh h2{margin:0;font-size:22px;line-height:30px;font-weight:700;letter-spacing:-.02em;color:inherit;white-space:nowrap}.jgi .ji-bh p{margin:0;width:100%;order:3;font-size:13px;line-height:19px;color:#a29cbd}
.jgi .ji-flt{margin-left:auto;display:flex;gap:4px}.jgi .ji-flt button{height:35px;line-height:35px;padding:0 11.8px 0 12.2px;border-radius:8px;font-size:13px;color:#aaa4c4;white-space:nowrap}.jgi .ji-flt .on{background:#322d4f;color:#fff}
.jgi .ji-gr,.jgi .ji-r{display:grid;grid-template-columns:104px minmax(200px,1.2fr) minmax(170px,1fr) 132px 112px;column-gap:18px;align-items:center;padding:0 26px;width:100%;text-align:left}
.jgi .ji-gr{color:#8f89ab;font-size:12.5px;height:30px;border-bottom:1px solid #2d2948}
.jgi .ji-r{height:66px;border-bottom:1px solid #242039;position:relative;cursor:pointer}.jgi .ji-r:hover{background:#1f1b36}.jgi .ji-r.sel{background:#2b2647}.jgi .ji-r.sel::before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:#ffc44d}
.jgi .ji-t{display:block;font-size:28px;line-height:34px;font-weight:700;color:#ffc44d;font-variant-numeric:tabular-nums;letter-spacing:-.01em}.jgi .ji-r.far .ji-t{color:#e7e3f7}
.jgi .ji-f{display:flex;gap:12px;align-items:center;min-width:0}.jgi .ji-f>span:last-child{min-width:0}.jgi .ji-f b{display:flex;align-items:center;gap:6px;font-size:16.5px;line-height:23px;font-weight:650;white-space:nowrap}
.jgi .ji-r small{display:block;font-size:12.5px;line-height:18px;color:#a29cbd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jgi .ji-r small.sf{color:#e9c98a;overflow:visible}
.jgi .ji-iw{position:relative;flex:none}.jgi .ji-ck{position:absolute;right:-5px;bottom:-5px;width:17px;height:17px;border-radius:50%;background:#35c987;color:#04261a;font:800 11px/17px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #17142a}.jgi .ji-al{font-style:normal;font-size:12px}
.jgi .ji-pp{display:flex;gap:14px}.jgi .ji-pp>span{display:flex;align-items:center;gap:6px;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.jgi .ji-pp em{font-style:normal;line-height:18px}.jgi .ji-pp em small{font-size:12px;line-height:15px;font-weight:400}
.jgi .ji-w{font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap}
.jgi .ji-st{justify-self:start;display:block;height:29px;line-height:29px;border-radius:7px;font-size:13.5px;font-weight:650;white-space:nowrap;color:#c9c4e0}.jgi .ji-st.go{background:#ffc44d;color:#2a1d00;padding:.3px 12px 0}.jgi .ji-st.open{background:#35c987;color:#04261a;padding:.4px 12px 0}
.jgi .ji-day{padding:18px 26px 8px;font-size:15px;font-weight:650;color:#fff;white-space:nowrap}
.jgi .ji-any{margin-top:18px;display:flex;align-items:center;gap:10px 22px;flex-wrap:wrap;padding:0 6px}.jgi .ji-any>b{font-size:14.5px}.jgi .ji-any button{display:flex;align-items:center;gap:8px;font-size:14px;white-space:nowrap}.jgi .ji-any .on{font-weight:700;color:var(--ji-pri)}.jgi .ji-any small{color:var(--ji-sub);font-size:13px;font-weight:400}
.jgi .ji-tk{background:var(--ji-card);border-radius:20px;position:sticky;top:78px;overflow:hidden;box-shadow:0 20px 44px -30px #2a1f6488}
.jgi .ji-mp{aspect-ratio:400/128;position:relative;overflow:hidden;background:#d9cfa8}.jgi .ji-mp img{position:absolute;left:0;top:0;width:200%;aspect-ratio:1;max-width:none}.jgi .ji-mp i{position:absolute;width:18px;height:18px;margin:-9px;border-radius:50%;border:4px solid #fff;background:#e0561f;box-shadow:0 0 0 2px #0003}
.jgi .ji-mp span{position:absolute;left:12px;bottom:10px;height:29px;line-height:29px;padding:0 10px;border-radius:7px;background:#17142ae0;color:#fff;font-size:12.5px;white-space:nowrap}
.jgi .ji-tp{padding:16px 22px 0;display:flex;gap:12px;align-items:center}.jgi .ji-tp .ji-fl{font-size:20px;line-height:27px;font-weight:700;display:block}.jgi .ji-tp small{display:block;color:var(--ji-sub);font-size:13px;white-space:nowrap}
.jgi .ji-now{margin:14px 22px 0;padding:14px 16px 15px;border-radius:14px;background:#fff3d9}.jgi .ji-now.op{background:#dcf5e8}.jgi .ji-now p{margin:0;font-size:15px;line-height:22px;font-weight:600}.jgi .ji-now .big{min-height:52px;font-size:44px;line-height:52px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.02em;white-space:nowrap}.jgi .ji-now small{display:block;font-size:13px;line-height:19px;color:#5b5572}.jgi .ji-now .nt{color:#8f4a08;font-weight:600}
.jgi .ji-sp{list-style:none;margin:14px 0 0;padding:0 22px}.jgi .ji-sp li{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:12px 0;border-top:1px solid var(--ji-ln)}.jgi .ji-sp li:first-child{border:0}
.jgi .ji-sp .ji-fl{font-size:15.5px;font-weight:650;justify-self:start}.jgi .ji-n{font-size:14px;font-weight:600;white-space:nowrap}.jgi .ji-sp .d{grid-column:2/4;font-size:13px;line-height:19px;color:var(--ji-sub)}.jgi .ji-sp .d em{font-style:normal;color:var(--ji-pri);font-weight:600}
.ji-tg{font-style:normal;font-weight:700;color:var(--ji-tg)}
.jgi .ji-ac{display:grid;gap:8px;padding:8px 22px 0}.jgi .ji-b1,.jgi .ji-b2{height:50px;line-height:50px;border-radius:12px;text-align:center;white-space:nowrap;font-size:17px;font-weight:650;background:#221d3d;color:#fff}.jgi .ji-b2{height:40px;line-height:40px;font-size:15px;background:#eeebf5;color:#221d3d}.jgi .ji-b2.on{background:#ffe7b8;color:#6b4200}
.jgi .ji-nx{margin:12px 22px 0;font-size:13px;line-height:19px;color:var(--ji-sub)}.jgi .ji-tk>:last-child{margin-bottom:20px}
.jgi .ji-cl{display:none}
/* 진행 화면 */
.jgi .ji-run{display:grid;grid-template-columns:minmax(0,1fr) 348px;gap:20px;align-items:start}
.ji-bd{--bg:#e6e3f1;--fg:#221d3d;--mu:#0000008f;--ln:#0000001f;--on:#221d3d;background:var(--bg);color:var(--fg);transition:background .3s}.jgi .ji-bd{border-radius:24px;overflow:hidden}
.ji-bd.fill{--bg:#ffd166}.ji-bd.last,.ji-bd.wait,.ji-bd.pop{--bg:#bfe0f5}.ji-bd.intu{--bg:#5a3fd8;--fg:#fff;--mu:#ffffffc9;--ln:#ffffff38;--on:#fff}.ji-bd.hot{--bg:#d93a1f;--fg:#fff;--mu:#ffffffe6;--ln:#ffffff40;--on:#fff}.ji-bd.done{--bg:#8fdcb8}
.jgi .ji-h{display:flex;align-items:center;gap:14px;padding:20px 30px 0}.jgi .ji-h .ji-fl{font-size:20px;line-height:27px;font-weight:700;display:block}.jgi .ji-h small{display:block;font-size:14px;color:var(--mu);white-space:nowrap}.jgi .ji-h .sp{margin-left:auto;display:flex;gap:8px}
.jgi .ji-tl{height:39px;line-height:39px;padding:0 15px;border-radius:10px;font-size:14px;font-weight:600;white-space:nowrap;box-shadow:inset 0 0 0 1.5px var(--ln);font-variant-numeric:tabular-nums}.jgi .ji-tl.on{background:var(--on);color:var(--bg);box-shadow:none}
.jgi .ji-bg{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:44px;align-items:center;padding:10px 30px 16px;min-height:222px}
.jgi .ji-num{font-size:188px;line-height:196px;font-weight:700;letter-spacing:-.045em;font-variant-numeric:tabular-nums;white-space:nowrap}.jgi .ji-num.tx{font-size:104px}
.jgi .ji-say{font-size:32px;line-height:42px;font-weight:700}.jgi .ji-say small{display:block;font-size:17px;line-height:26px;font-weight:500;color:var(--mu);margin-top:6px}
.jgi .ji-lm{border-top:1.5px solid var(--ln)}.jgi .ji-l{display:grid;grid-template-columns:36px 230px minmax(0,1fr) auto;gap:16px;align-items:center;min-height:76px;padding:0 30px;border-bottom:1.5px solid var(--ln)}.jgi .ji-l.off>:not(.ji-pl){opacity:.5}
.jgi .ji-l .ji-fl{font-size:19px;line-height:25px;font-weight:650;display:block;width:max-content}.jgi .ji-l small{font-size:13.5px;line-height:19px;color:var(--mu);white-space:nowrap;display:block}
.jgi .ji-lp{display:flex;gap:9px}.jgi .ji-lp i{flex:none;width:32px;height:32px;border-radius:50%;box-shadow:inset 0 0 0 3px var(--ln)}.jgi .ji-lp i.on{background:var(--on);box-shadow:none}.jgi .ji-lp.sm i{width:20px;height:20px}
.jgi .ji-pl{width:64px;height:49px;line-height:49px;padding-top:.5px;text-align:center;border-radius:12px;background:var(--on);color:var(--bg);font-size:20px;font-weight:700}
.jgi .off .ji-pl{background:none;color:inherit;box-shadow:inset 0 0 0 2px var(--ln)}.jgi .ji-cs{padding:16px 30px 24px}.jgi .ji-cs .l{display:flex;align-items:center;gap:14px;margin-bottom:10px;white-space:nowrap}.jgi .ji-cs .l b{font-size:15px;font-weight:600}.jgi .ji-cs .l>span{color:var(--mu);font-size:14px}.jgi .ji-cs .ji-tl{margin-left:auto;height:40px;line-height:40px}
.jgi .ji-sc{position:relative;height:46px;border-radius:10px;background:var(--ln);overflow:hidden}.jgi .ji-sc .z{position:absolute;top:0;bottom:0;background:var(--on);opacity:.92}.jgi .ji-sc .nd{position:absolute;top:0;bottom:0;width:5px;margin-left:-2px;background:#ff3b1d;box-shadow:0 0 0 2px #fff;transition:left .25s linear}
.jgi .ji-ab{display:flex;gap:10px;padding:0 30px 26px}.jgi .ji-lm+.ji-ab{padding-top:22px}.jgi .ji-bt{height:57px;line-height:57px;padding:0 24px;border-radius:14px;background:var(--on);color:var(--bg);font-size:18px;font-weight:700;white-space:nowrap;text-align:center}.jgi .ji-bt.g{background:none;color:var(--fg);box-shadow:inset 0 0 0 2px var(--ln)}
.jgi .ji-q{background:var(--ji-card);border-radius:24px;padding:20px 0 10px;box-shadow:0 20px 44px -34px #2a1f6488}.jgi .ji-q h2{margin:0;padding:0 22px 10px;font-size:17px;line-height:24px}.jgi .ji-q button{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;height:60px;padding:0 22px;text-align:left}.jgi .ji-q button:hover,.jgi .ji-q .sel{background:var(--ji-hv)}.jgi .ji-q b{font-size:15px;line-height:20px;display:block;white-space:nowrap;font-weight:650}.jgi .ji-q small{font-size:12.5px;line-height:17px;color:var(--ji-sub);white-space:nowrap;display:block;overflow:hidden;text-overflow:ellipsis}.jgi .ji-q .r{text-align:right;font-variant-numeric:tabular-nums}.jgi .ji-q .r b{font-size:18px}.jgi .ji-q .ji-mo{display:block;height:46px;line-height:46px;color:var(--ji-pri);font-weight:600}
/* 작은 창 */
.jgi-m .ji-mini{width:344px;border-radius:14px;padding:12px 16px 14px}.jgi-m.pip .ji-mini{width:100%;min-height:100vh;border-radius:0}.jgi-m .a{display:flex;align-items:center;gap:9px;font-size:14px;white-space:nowrap}.jgi-m .a b{font-weight:650}.jgi-m .a span{margin-left:auto;color:var(--mu);font-size:13px}.jgi-m .x{width:26px;height:26px;line-height:26px;text-align:center;font-size:20px;margin-right:-6px}
.jgi-m .n{font-size:76px;line-height:80px;font-weight:700;letter-spacing:-.04em;font-variant-numeric:tabular-nums;white-space:nowrap}.jgi-m .n.tx{font-size:46px}.jgi-m .s{font-size:16px;line-height:23px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgi-m .k{display:flex;gap:10px;margin-top:10px}.jgi-m .k button{flex:1;height:40px;line-height:40px;padding-top:.5px;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:10px;background:var(--on);color:var(--bg);font-size:15px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
.jgi-flo{position:fixed;right:20px;bottom:20px;z-index:72;border-radius:14px;box-shadow:0 24px 60px -16px #0009}
@media(max-width:1420px){.jgi .ji-main{grid-template-columns:minmax(0,1fr) 340px}.jgi .ji-gr,.jgi .ji-r{grid-template-columns:92px minmax(150px,1fr) 212px 100px;column-gap:12px;padding:0 20px}.jgi .ji-gr>:nth-child(4),.jgi .ji-r .ji-w{display:none}}
@media(max-width:1110px){.jgi .ji-main,.jgi .ji-run{grid-template-columns:minmax(0,1fr)}.jgi .ji-tk{position:static;order:-1}.jgi .ji-num{font-size:150px;line-height:160px}}
@media(max-width:700px){
.jgi .ji-bh{padding:12px 16px 10px}.jgi .ji-flt{margin:0 -6px;gap:0}.jgi .ji-flt button{padding:0 9px}.jgi .ji-gr{display:none}.jgi .ji-r{grid-template-columns:74px minmax(0,1fr) auto;column-gap:10px;padding:0 14px;height:70px}.jgi .ji-t{font-size:23px}.jgi .ji-r .ji-pp{display:none}.jgi .ji-f b{font-size:15.5px}.jgi .ji-f{gap:9px}.jgi .ji-day{padding:16px 16px 6px}.jgi .ji-st{font-size:12.5px}.jgi .ji-st.go,.jgi .ji-st.open{padding:.3px 9px 0}
.jgi .ji-tk{display:none}.jgi .ji-tk.open{display:block;position:fixed;inset:0;z-index:9;border-radius:0;overflow:auto;overscroll-behavior:contain;padding-bottom:12px}.jgi .ji-cl{display:block;position:absolute;right:12px;top:12px;width:40px;height:40px;border-radius:50%;background:#fff;color:#221d3d;z-index:2;font-size:20px;line-height:40px;text-align:center}
.jgi .ji-h{padding:16px 18px 0;flex-wrap:wrap}.jgi .ji-h .sp{margin:0;width:100%}.jgi .ji-bg{display:block;padding:4px 18px 14px;min-height:0}.jgi .ji-num{font-size:104px;line-height:110px}.jgi .ji-num.tx{font-size:62px}.jgi .ji-say{font-size:22px;line-height:30px}.jgi .ji-say small{font-size:15px;line-height:22px}
.jgi .ji-l{grid-template-columns:36px minmax(0,1fr) auto;padding:9px 18px;min-height:0;gap:4px 12px}.jgi .ji-l small{display:none}.jgi .ji-l .ji-ic{grid-row:1/3}.jgi .ji-l .ji-lp{grid-column:2/3;grid-row:2}.jgi .ji-pl{grid-row:1/3;grid-column:3}.jgi .ji-lp{gap:6px}.jgi .ji-lp i{width:20px;height:20px}.jgi .ji-lp.sm{gap:4px}.jgi .ji-lp.sm i{width:13px;height:13px}
.jgi .ji-cs{padding:14px 18px 18px}.jgi .ji-cs .l>span{display:none}.jgi .ji-ab{padding:0 18px 20px;flex-wrap:wrap}.jgi .ji-bt{padding:0 12px;font-size:16.5px;flex:1 1 auto}.jgi-flo{right:12px;bottom:12px}}
@media(prefers-reduced-motion:reduce){.jgi *,.jgi-m *{transition:none!important}}
@media(prefers-color-scheme:dark){.jgi,.jgi-m{--ji-ink:#eceaf3;--ji-sub:#a09cb0;--ji-card:#1f1d28;--ji-ln:#34313f;--ji-hv:#2a2734;--ji-pri:#b9adff;--ji-tg:#ff9f5f}.jgi .ji-now{background:#33291a}.jgi .ji-now.op{background:#173a2b}.jgi .ji-now small{color:#c9c5d8}.jgi .ji-now .nt{color:#ffc98a}.jgi .ji-b1{background:#eceaf3;color:#16151a}.jgi .ji-b2{background:#2e2b3a;color:#eceaf3}.jgi .ji-b2.on{background:#4a3a18;color:#ffd58a}
.ji-bd{--bg:#2e2b3a;--fg:#eceaf3;--mu:#ffffffa8;--ln:#ffffff2e;--on:#eceaf3}.ji-bd.fill,.ji-bd.last,.ji-bd.wait,.ji-bd.pop,.ji-bd.done{--fg:#1b1730;--mu:#000000a6;--ln:#0000002b;--on:#1b1730}.ji-bd.fill{--bg:#e8b84c}.ji-bd.last,.ji-bd.wait,.ji-bd.pop{--bg:#93bdd6}.ji-bd.done{--bg:#6fc09a}.jgi .ji-rs{background:#e8b84c}}
`;
  let stEl = null;
  function addCss() { if (stEl) return; stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); }

  /* ---------- 붙이기 ---------- */
  function mount(el, cx) {
    addCss(); CX = cx; box = el; setSheetOff(); if (cx.sel) sel = cx.sel;
    if (!P) { el.innerHTML = '<div class="jgi card emp">직감 낚시 자료 받는 중…</div>'; root = null; load().then(() => { if (box === el && el.isConnected) mount(el, cx); }, () => { if (box === el) { el.innerHTML = '<div class="card emp"><b>직감 낚시를 못 불러왔어요</b><br><button type="button" class="more" data-giretry>다시 시도</button></div>'; } }); return; }
    if (!ST) ST = read(); if (cx.sel) { ST.view = 'list'; setSheet(matchMedia('(max-width:700px)').matches); }
    el.innerHTML = `<div class="jgi"><div class="ji-list"><div class="ji-rs" hidden></div><div class="ji-main"><section><div class="ji-a"><div class="ji-bh"><h2>직감 물고기 출발 안내</h2><p>낚시터에 서 있어야 하는 시각이에요. 이동 시간은 들어 있지 않아요.</p><div class="ji-flt" role="group" aria-label="확장팩">${['전체', ...EXP].map((t, i) => `<button type="button" class="${ST.exp === i - 1 ? 'on' : ''}" data-x="${i - 1}" aria-pressed="${ST.exp === i - 1}">${t}</button>`).join('')}</div></div>
      <div class="ji-gr"><span>늦어도 도착</span><span>물고기 · 낚시터</span><span>먼저 잡을 마릿수</span><span>창</span><span>지금</span></div><div class="ji-rows"></div></div>
      <div class="ji-any"><b>언제든 채우는 물고기</b>${ANY.map(f => `<button type="button" data-id="${f.id}">${ico(f.id, 'm')}${esc(nm(f.id))}${f.lead ? `<small>채우기 약 ${f.lead}분</small>` : ''}</button>`).join('')}</div></section><aside class="ji-tk" aria-label="고른 물고기"></aside></div></div>
      <div class="ji-run" hidden><section class="ji-bd"></section><aside class="ji-q"></aside></div></div>`;
    root = el.firstElementChild; root.addEventListener('click', act);
    root.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) { setSheet(false); tick(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.ji-r')) { e.preventDefault(); sel = +e.target.dataset.id; sure = 0; setSheet(matchMedia('(max-width:700px)').matches); tick(); } });
    fillAlarms(); LAST = ''; loop(); tick();
  }
  function setSheetOff() { if (sheet) setSheet(false); }
  function unmount() { setSheetOff(); box = root = null; loop(); }
  function pick(id) { if (!FB.has(+id)) return; sel = +id; if (ST) { ST.view = 'list'; save(); } if (root) { setSheet(matchMedia('(max-width:700px)').matches); toTop(); tick(); } }
  addEventListener('storage', e => { if (e.key === KEY && ST && P) { ST = read(); loop(); tick(); } }); // 다른 탭에서 바꾸면 따라감
  addEventListener('jam:auth', () => { const A = window.JamAuth; if (miniOn() && A && A.active && A.ready && A.can('gath.intu') === 'h') miniClose(); });

  window.JamGathIntu = { load, ready: () => !!(P && GA()), has: id => FB.has(+id), mount, unmount, pick, syncAlarm: () => { if (root) tick(); }, dhm, hm, stOf,
    opp: (id, now) => { const f = FB.get(+id); return f ? oppOf(f, now) : null; }, plan: (id, now, k) => plan(FB.get(+id), now, k), fish: id => FB.get(+id) };
})();
