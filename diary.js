/* diary.js — 📔 공대 일지 (회초리 「공격대」 탭에서 공대를 고르면 「📔 공대 일지」)
 *
 * 공대(「공격대」 탭에서 고른 공대)마다 따로, 하루 = 한 장. 일기 글은 관리자가 쓰고, 나머지는 자동:
 *   - 그날 어디 갔는지 · 몇 트 · 몇 시 ~ 몇 시 · 최고 몇 % 남겼는지(클리어면 클리어) → 「공격대」에 담은 트라이에서 바로 계산
 *   - 누가 무슨 상 받았는지 → 파티 피드백 어워드와 같은 계산. 관리자가 일지를 열면 뒤에서 계산(이미 계산된 요약은 바로)해서 일지에 넣어 둠
 *   - 사진은 하루 3장까지 (이 브라우저에서 줄여서 올림)
 * 보는 사람: 공격대 기록과 같음(방문자 비밀번호). 사이트에는 방문자 열쇠로 암호화한 파일만 올라감:
 *   diary-list.enc (일기 목록) · diary-p-<날짜>-<번호>.enc (사진)
 * 계정 모드(JamAuth): 공대마다 따로 암호화 — sq2-<공대id>-diary.enc (일지) · 사진도 그 공대 열쇠로. 그 공대 사람만 풀 수 있음
 *   (주인은 옮기기 전 예전 파일도 예전 열쇠로 읽음)
 * 관리자 쪽 원본은 비공개 기록 저장소의 diary.json (사진은 암호문 파일 이름만)
 * 하루는 새벽 6시 기준 (자정 넘겨서 한 트라이도 전날 일기로)
 */
(function () {
  'use strict';
  const LIST = 'diary-list.enc', RAW = 'diary.json', MAXP = 3, CUT = 6 * 3600e3;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.JamAdmin, V = () => window.JamVisitor;
  const D = () => A() && A().on && A().data;
  const adm = () => !!D();
  // 계정 모드: 공대마다 열쇠가 따로 (계정 서버가 내 공대 열쇠만 줌)
  const AU = () => (window.JamAuth && window.JamAuth.active ? window.JamAuth : null);
  const gKey = g => { const a = AU(); return a && g ? (a.squadKeys() || {})[g] || null : null; };
  const DFILE = g => `sq2-${g}-diary.enc`;
  // 칭찬 스티커 글: 그 사람 점수를 못 보는 공대원에게는 점수 숫자를 뺀 글(ns) · 예전에 저장돼 ns 가 없는 상은 점수가 들어간 글이면 비움
  // 칭찬 스티커를 사람별로: 탱 → 힐 → 딜 순 (역할이 없는 예전 기록은 맨 뒤 · 같은 역할은 처음 나온 순서)
  const awBy = L => { const M = new Map(); (L || []).forEach(x => { const g = M.get(x.n) || M.set(x.n, { n: x.n, r: '', L: [], i: M.size }).get(x.n); if (!g.r && /^[THD]$/.test(x.role || '')) g.r = x.role; g.L.push(x); }); const RO = { T: 0, H: 1, D: 2 }; return [...M.values()].sort((a, b) => (a.r in RO ? RO[a.r] : 3) - (b.r in RO ? RO[b.r] : 3) || a.i - b.i); };
  const awV = x => { const a = AU(); if (!a || a.seeScore(x.n, gid || undefined)) return x.v || ''; return x.ns != null ? x.ns : (/점|흔들림|최고|최저/.test(x.v || '') ? '' : x.v || ''); };
  async function keyFor(g) { // 주인: 새로 만든 공대면 열쇠를 받아 옴
    let k = gKey(g); if (k || !AU() || !AU().isOwner()) return k;
    try { await AU().syncGroups((sq && sq.G) || [], true); } catch (e) {}
    return gKey(g);
  }
  const pad = n => String(n).padStart(2, '0');
  const dayKey = t => { const d = new Date(t - CUT); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const keyDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const dayTitle = k => { const d = keyDate(k); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
  const hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const r1 = x => Math.round(x * 10) / 10;
  const dur = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`; };
  /* 글 꾸미기: 굵게 · 기울임 · 글자색 · 형광펜. 저장은 정해 둔 것만 남긴 HTML(rt) + 그냥 글(txt, 목록 미리보기용).
   * 보여 줄 때도 다시 걸러서 넣음 (허용: b · i · span.c-? · mark.h-? · br) */
  const TC = { r: '#d23c3c', b: '#2f6fe4', g: '#1f9d55', p: '#8a5fd0', o: '#e07b00' }, TH = { y: '#ffe58a', k: '#ffc6dd', s: '#c6ecff', m: '#c9f2c7' };
  const rgbN = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (m) { const v = m[1].split(',').map(x => parseFloat(x)); return v.length > 3 && v[3] === 0 ? '' : v.slice(0, 3).map(Math.round).join(','); } const h = /^#([0-9a-f]{6})$/i.exec(c || ''); return h ? [0, 2, 4].map(i => parseInt(h[1].substr(i, 2), 16)).join(',') : ''; };
  const keyOf = (P, c) => { const n = rgbN(c); return n ? Object.keys(P).find(k => rgbN(P[k]) === n) || null : null; };
  function rtClean(root) {
    const ser = n => {
      if (n.nodeType === 3) return esc(n.nodeValue);
      if (n.nodeType !== 1) return '';
      const T = n.tagName; if (T === 'BR') return '<br>';
      if (/^(SCRIPT|STYLE|IMG|IFRAME|OBJECT|svg)$/i.test(T)) return '';
      let inner = '', any = false;
      n.childNodes.forEach(c => { const blk = c.nodeType === 1 && /^(DIV|P|LI)$/.test(c.tagName); let h = ser(c); if (blk) { if (h === '<br>') h = ''; if (any) h = '<br>' + h; } if (h) any = true; inner += h; });
      if (!inner) return '';
      const st = n.style || {}, fw = st.fontWeight, cl = n.classList || { contains: () => false };
      const ck = (cl.length && [...cl].map(x => /^c-([a-z])$/.exec(x)).filter(Boolean).map(m => m[1]).find(k => TC[k])) || keyOf(TC, st.color || (T === 'FONT' ? n.getAttribute('color') : ''));
      const hk = (cl.length && [...cl].map(x => /^h-([a-z])$/.exec(x)).filter(Boolean).map(m => m[1]).find(k => TH[k])) || keyOf(TH, st.backgroundColor);
      if (ck) inner = `<span class="c-${ck}">${inner}</span>`;
      if (hk) inner = `<mark class="h-${hk}">${inner}</mark>`;
      if (T === 'I' || T === 'EM' || st.fontStyle === 'italic') inner = `<i>${inner}</i>`;
      if (T === 'B' || T === 'STRONG' || fw === 'bold' || +fw >= 600) inner = `<b>${inner}</b>`;
      return inner;
    };
    let out = ''; root.childNodes.forEach((c, i) => { const blk = c.nodeType === 1 && /^(DIV|P|LI)$/.test(c.tagName); let h = ser(c); if (blk) { if (h === '<br>') h = ''; if (out) h = '<br>' + h; } out += h; });
    return out.replace(/(<br>)+$/, '');
  }
  // 따로 떨어진 문서(DOMParser)에서 읽음: 그림을 불러오거나 onerror 같은 코드가 돌지 않음
  const rtParse = h => new DOMParser().parseFromString(`<body>${h || ''}</body>`, 'text/html').body;
  const rtSafe = h => rtClean(rtParse(h));
  const rtText = h => { const d = rtParse(String(h || '').replace(/<br>/g, '\n')); return d.textContent; };
  const rtOf = E => E.rt ? rtSafe(E.rt) : esc(E.txt || '').replace(/\n/g, '<br>');
  const toast = (m, ms) => { try { if (window.JamUI) window.JamUI.alert(m); } catch (e) {} };

  /* ---------- 데이터 ---------- */
  // 일지는 공대마다 따로: all = { v:2, g: { 공대id: { days: { 'YYYY-MM-DD': { txt, ph:[{f,w,h}], aw:[{z, L:[…]}], at } } } } }
  let all = null, book = null, gid = null;
  let sq = null;            // 이 공대의 공격대 묶음
  const photo = new Map();  // 파일 이름 → dataURL (또는 Promise)
  async function load(g) {
    const L = window.JamLive && window.JamLive.sqLoad ? await window.JamLive.sqLoad().catch(() => []) : [];
    const G = window.JamLive && window.JamLive.sqGroups ? window.JamLive.sqGroups() : [];
    sq = { L: (L || []).filter(e => e.g === g), G };
    if (AU()) { // 계정 모드: 공대마다 따로 읽음
      if (!all) {
        let b = null;
        if (adm()) { try { b = await D().getJson(RAW); } catch (e) { b = null; } }
        all = b && b.g ? b : { v: 2, g: {} }; all._raw = !!(b && b.g);
      }
      if (!all._raw && !all.g[g]) {
        const k = gKey(g); let o = null;
        if (k) { try { o = await V().readEncWith(DFILE(g), k); } catch (e) { o = null; } }
        if (!o && AU().legacyKey()) { try { const b = await V().readEncWith(LIST, AU().legacyKey()); o = b && b.g && b.g[g] ? { book: b.g[g] } : null; } catch (e) { o = null; } } // 옮기기 전 (주인만)
        if (o && o.book) all.g[g] = o.book;
      }
      gid = g; book = all.g[g] || { days: {} }; return;
    }
    if (!all) {
      let b = null;
      if (adm()) { try { b = await D().getJson(RAW); } catch (e) { b = null; } }
      if (!b && V() && V().has()) { try { b = await V().readEnc(LIST); } catch (e) { b = null; } }
      all = b && b.g ? b : { v: 2, g: {} };
    }
    gid = g; book = all.g[g] || { days: {} };
  }
  // 그날 자동 요약: 레이드마다 { z, g:[공대 이름], ids, n, a, b(트 번호), from, to, kills, best }
  function autoOf() {
    const byDay = new Map(), seen = new Set();
    const gName = id => (sq.G.find(g => g.id === id) || {}).name || '';
    sq.L.forEach(e => (e.ids || []).forEach(x => {
      if (!x || !x.start || seen.has(x.id)) return; seen.add(x.id);
      const k = dayKey(x.start); if (!byDay.has(k)) byDay.set(k, new Map());
      const Z = byDay.get(k); if (!Z.has(e.zone)) Z.set(e.zone, { z: e.zone, g: new Set(), ids: [] });
      const z = Z.get(e.zone); z.ids.push(x); const gn = gName(e.g); if (gn) z.g.add(gn);
    }));
    const out = new Map();
    byDay.forEach((Z, k) => out.set(k, [...Z.values()].map(z => {
      const I = z.ids.slice().sort((a, b) => a.start - b.start), ns = I.map(x => x.n).filter(n => n != null);
      const kills = I.filter(x => x.kill).length, pcts = I.filter(x => !x.kill && x.pct != null).map(x => +x.pct);
      return { z: z.z, g: [...z.g], ids: I, n: I.length, a: ns.length ? Math.min(...ns) : null, b: ns.length ? Math.max(...ns) : null,
        from: I[0].start, to: Math.max(...I.map(x => x.start + (x.dur || 0))), kills, best: pcts.length ? Math.min(...pcts) : null };
    }).sort((a, b) => a.from - b.from)));
    return out;
  }
  async function getPhoto(f) {
    if (photo.has(f)) return photo.get(f);
    const p = (async () => {
      if (AU()) { const k = gKey(gid); let j = null;
        if (k) { try { j = await V().readEncWith(f, k); } catch (e) { j = null; } }
        if (!j && AU().legacyKey()) { try { j = await V().readEncWith(f, AU().legacyKey()); } catch (e) { j = null; } }
        return j && j.d; }
      if (!V() || !V().has()) { if (!adm() || !(await V().ensure())) return null; } const j = await V().readEnc(f); return j && j.d; })().catch(() => null);
    photo.set(f, p); const d = await p; photo.set(f, d); return d;
  }
  // 사진 줄이기: 긴 변 1600px · JPEG, 너무 크면 품질 낮춤
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('사진을 못 읽음')); i.src = url; });
      const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      let q = 0.85, d = c.toDataURL('image/jpeg', q); while (d.length > 650e3 && q > 0.45) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
      return { d, w, h };
    } finally { URL.revokeObjectURL(url); }
  }
  // 공개: 원본(비공개 저장소) + 암호화 목록(사이트). 방문자에게 숨긴 공대의 일지는 암호화 목록에서 뺌
  async function publish(msg) {
    all.g[gid] = book;
    const hid = new Set((sq.G || []).filter(g => g.hide).map(g => g.id)), pub = { v: 2, g: {} }; Object.keys(all.g).forEach(g => { if (!hid.has(g)) pub.g[g] = all.g[g]; });
    const raw = Object.assign({}, all); delete raw._raw;
    try { await D().put(RAW, JSON.stringify(raw), '공대 일지'); } catch (e) { console.warn('[diary] raw', e); }
    if (AU()) { // 계정 모드: 이 공대 일지만 이 공대 열쇠로 (숨긴 공대는 사이트에 안 올림)
      if (hid.has(gid)) return;
      const k = await keyFor(gid); if (!k) throw new Error('이 공대 열쇠를 못 받았어요 (계정 서버 SQUAD_SEED 설정을 확인해 주세요)');
      await A().save(DFILE(gid), await V().encryptWith({ v: 3, g: gid, book }, k), '공대 일지(공대별 암호화)', msg);
      return;
    }
    await A().save(LIST, await V().encrypt(pub), '공대 일지(암호화)', msg);
  }
  // 저장: 새 사진 올리기 → 일기 저장 (상은 저장을 기다리지 않고 뒤에서 채움)
  async function save(k, rt, keep, add, prog) {
    const txt = rtText(rt);
    const K = AU() ? await keyFor(gid) : null;
    if (AU() && !K) throw new Error('이 공대 열쇠를 못 받았어요 (계정 서버 SQUAD_SEED 설정을 확인해 주세요)');
    if (!AU() && !(await V().ensure())) throw new Error('방문자 비밀번호가 있어야 방문자에게 보여 줄 수 있어');
    const ph = keep.slice();
    for (let i = 0; i < add.length; i++) {
      prog(`사진 올리는 중 ${i + 1} / ${add.length}…`);
      const f = `diary-p-${gid}-${k}-${Date.now().toString(36)}${i}.enc`;
      await A().save(f, K ? await V().encryptWith({ d: add[i].d }, K) : await V().encrypt({ d: add[i].d }), '공대 일지 사진(암호화)', '사진 올림');
      photo.set(f, add[i].d); ph.push({ f, w: add[i].w, h: add[i].h });
    }
    const old = book.days[k] || {};
    if (!txt.trim() && !ph.length && !(old.aw || []).length) delete book.days[k];
    else book.days[k] = { txt: txt.slice(0, 5000), rt: rt.slice(0, 20000), ph: ph.slice(0, MAXP), aw: old.aw || [], at: Date.now() };
    prog('일기 저장 중…');
    await publish('공대 일지 저장 · 방문자 반영까지 1~2분');
  }
  /* 상 채우기 (관리자): 그날 트라이 묶음이 바뀌었거나 상이 없는 날만, 파티 피드백 요약(이미 계산된 건 바로)으로 계산해서 일지에 넣고 한 번에 저장.
   * 화면은 안 기다림. 진행 상황은 .dy-aws 에 */
  const sigOf = z => z.ids.map(x => x.id).join(',');
  let awRun = null; const awSt = { k: null, a: 0, b: 0 };
  function needAw(AU) { const out = []; AU.forEach((Z, k) => { const E = book.days[k] || {}; Z.filter(z => z.n >= 2).forEach(z => { const o = (E.aw || []).find(a => a.z === z.z); if (!o || o.s !== sigOf(z) || o.v !== 2) out.push([k, z]); }); }); return out.sort((a, b) => b[0].localeCompare(a[0])); }
  function fillAw(el) {
    if (!adm() || awRun || !window.JamFB || !window.JamFB.awardsFor || (!AU() && (!V() || !V().has()))) return;
    const todo = needAw(autoOf()); if (!todo.length) return;
    const g0 = gid;
    awRun = (async () => {
      let ch = 0;
      for (const [k, z] of todo) {
        if (gid !== g0) break;
        awSt.k = k; awSt.a = 0; awSt.b = z.n; stat();
        const L = await window.JamFB.awardsFor(z.ids, (a, b) => { awSt.a = a; awSt.b = b; stat(); });
        const E = book.days[k] || (book.days[k] = { txt: '', ph: [], aw: [], at: Date.now() });
        E.aw = (E.aw || []).filter(a => a.z !== z.z).concat([{ z: z.z, s: sigOf(z), L, v: 2 }]); ch++; // v2: 🏅 메달(금·은·동·감초상)도 같이
        if (cur === k || cur == null) redrawIf(el, k);
      }
      awSt.k = null; stat();
      if (ch && gid === g0) { try { await publish('공대 일지 · 오늘의 상 채움'); } catch (e) { console.warn('[diary] aw save', e); } }
    })().finally(() => { awRun = null; });
  }
  function stat() {
    document.querySelectorAll('.dy-aws').forEach(n => {
      if (n.dataset.k) { n.textContent = awSt.k === n.dataset.k ? `🏆 상 계산 중 ${awSt.a} / ${awSt.b}… (끝나면 알아서 채워져)` : awRun ? '🏆 다른 날 상 계산 끝나면 바로 이어서 함' : '🏆 상 계산 준비 중…'; return; }
      n.hidden = !awSt.k; if (awSt.k) n.textContent = `🏆 ${dayTitle(awSt.k)} 상 계산 중 ${awSt.a} / ${awSt.b}…`;
    });
  }
  function redrawIf(el, k) { if (!el.isConnected || el.querySelector('.y-rt')) return; const w = busyTo - Date.now(); if (swapping || w > 0) { setTimeout(() => redrawIf(el, k), Math.max(w, 120) + 40); return; } if (cur === k || cur == null) mount(el); }

  /* ---------- 화면: 일기장 ---------- */
  let swapping = false, busyTo = 0;  // 넘기는 중엔 다시 그리지 않음(애니 끊김 방지)
  // 손글씨 글꼴은 글자 묶음별로 나눠 받아서, 덜 받아진 상태로 그리면 한 단어 안에 글꼴이 섞임
  // → 기본은 Pretendard, 화면에 쓰인 글자가 손글씨로 다 받아졌을 때만 손글씨로 바꿈 (--dy-pen)
  const PEN = 'var(--dy-pen,"Pretendard Variable",Pretendard,sans-serif)';
  const PEN_ON = '"Gaegu","Pretendard Variable",Pretendard,cursive';
  const PF = ['400 22px Gaegu', '700 22px Gaegu'];
  function penFit(root) { // 화면이 바뀔 때마다: 이 화면 글자가 손글씨로 다 있으면 손글씨, 하나라도 없으면 전부 기본 글꼴
    if (!root || !document.fonts || !document.fonts.load) return;
    const txt = Array.from(new Set((root.textContent || '').replace(/\s+/g, ''))).join(''), de = document.documentElement.style;
    if (!txt) return;
    const ok = () => PF.every(f => document.fonts.check(f, txt));
    if (!ok()) de.removeProperty('--dy-pen');
    Promise.all(PF.map(f => document.fonts.load(f, txt))).then(() => { if (root.isConnected && ok()) de.setProperty('--dy-pen', PEN_ON); }).catch(() => {});
  }
  const CSS = `
.dy{--pa:#fffdf5;--pa2:#fbf6e6;--ink:#2f2b3a;--ink2:#7b7488;--rule:#dfe7f3;--mar:#f3b4b4;--tape:rgba(246,206,120,.62);max-width:1100px;color:var(--ink)}
.dy .y-md{background:var(--paper,#fffdf6);border:1px solid var(--rule,#e8e2cf);border-radius:16px;padding:12px 16px;margin:0 0 18px;box-shadow:0 8px 20px -16px #0004}
.dy .y-md h4{margin:0 0 8px;font-size:15px;font-weight:900}.dy .y-md h4 small{font-weight:600;opacity:.65;font-size:12px;margin-left:6px}
.dy .y-mdl{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px 18px}
.dy .y-mdr{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--rule,#e8e2cf)}
.dy .y-mdr.top .y-mdn{font-weight:900}
.dy .y-mdn{display:flex;align-items:center;gap:6px;font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.dy .y-mdn em{font-style:normal;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:20px;line-height:20px;padding:1.5px 6px 0;border-radius:99px;font-size:11px;font-weight:800;color:#fff;background:#888}
.dy .y-mdn em.r-T{background:#3d8fe0}.dy .y-mdn em.r-H{background:#1f9d55}.dy .y-mdn em.r-D{background:#d24545}
.dy .y-mdc{display:flex;gap:8px;flex:none}.dy .y-mdc b{display:inline-flex;align-items:center;gap:2px;font-size:14px}.dy .y-mdc b i{font-style:normal;font-weight:900;font-size:13px;min-width:1ch}.dy .y-mdc b.z{opacity:.28}
.dy .dyh{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:2px 0 16px}
.dy .dyh h3{margin:0;font:700 30px/1.1 ${PEN};letter-spacing:-.01em}.dy .dyh small{color:var(--ink2);font-size:13px}
.dy .dyb{border:1.5px solid var(--line,#dddbe2);background:var(--card,#fff);color:inherit;border-radius:999px;padding:6px 13px;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.dy .dyb.p{border:0;background:#e0a400;color:#fff;box-shadow:0 2px 0 #b98700}.dy .dyb:disabled{opacity:.45;cursor:default}
.dy .dy-aws{font-size:12.5px;font-weight:800;color:#9a6a00;background:#fff3d1;border-radius:999px;padding:4px 11px}
/* 목록: 메모지 */
.dy .y-mo{display:inline-block;margin:20px 0 12px;font:700 22px/1 ${PEN};padding:4px 14px 2px;background:linear-gradient(transparent 55%,#ffe58a 55%,#ffe58a 90%,transparent 90%)}
.dy .y-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:22px 18px;padding:6px 2px}
.dy .y-dc{position:relative;display:block;text-align:left;border:0;color:var(--ink);font:inherit;cursor:pointer;padding:22px 18px 14px 22px;border-radius:3px 3px 14px 3px;background:var(--pa) repeating-linear-gradient(transparent 0 27px,var(--rule) 27px 28px);background-position:0 16px;box-shadow:0 1px 2px rgba(60,40,0,.12),0 8px 18px -8px rgba(60,40,0,.25);transform:rotate(var(--r,0deg));transition:transform .18s,box-shadow .18s}
.dy .y-dc::before{content:"";position:absolute;top:-9px;left:50%;width:78px;height:20px;margin-left:-39px;background:var(--tape);transform:rotate(-3deg);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.dy .y-dc::after{content:"";position:absolute;left:10px;top:0;bottom:0;border-left:1.5px solid var(--mar)}
.dy .y-dc:hover{transform:rotate(0deg) translateY(-3px);box-shadow:0 2px 4px rgba(60,40,0,.12),0 14px 26px -10px rgba(60,40,0,.32)}
.dy .y-dn{display:flex;align-items:baseline;gap:8px;font:700 26px/1 ${PEN};margin:0 0 6px}.dy .y-dn span{font-size:17px;color:var(--ink2)}.dy .y-dn.y-we span{color:#d24545}
.dy .y-dz{font-size:12.5px;font-weight:800;margin:0 0 2px;line-height:1.5}.dy .y-dz em{font-style:normal;font-weight:700;color:var(--ink2)}
.dy .y-dt{font:400 18px/28px ${PEN};margin:4px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}
.dy .y-dt.y-no{color:var(--ink2)}
.dy .y-dm{font-size:11.5px;font-weight:800;color:var(--ink2);margin-top:6px}
.dy .y-stp{position:absolute;right:12px;top:14px;font:700 13px/1 ${PEN};border:2px solid currentColor;border-radius:999px;padding:5px 8px 3px;transform:rotate(12deg);opacity:.85}
/* 한 장 */
.dy .y-nav{display:flex;align-items:center;gap:8px;margin:0 0 16px;flex-wrap:wrap}.dy .y-nav .y-sp{flex:1}
.dy .y-pg{position:relative;padding:34px clamp(18px,4vw,48px) 40px clamp(54px,7vw,86px);background:var(--pa);border-radius:4px 14px 14px 4px;
  box-shadow:0 1px 2px rgba(60,40,0,.14),4px 4px 0 -1px var(--pa2),4px 4px 0 0 rgba(60,40,0,.12),8px 8px 0 -1px var(--pa2),8px 8px 0 0 rgba(60,40,0,.1),0 18px 40px -18px rgba(60,40,0,.35)}
.dy .y-pg::before{content:"";position:absolute;left:clamp(40px,5.4vw,66px);top:0;bottom:0;border-left:2px solid var(--mar)}
.dy .y-holes{position:absolute;left:clamp(12px,1.8vw,22px);top:30px;bottom:30px;display:flex;flex-direction:column;justify-content:space-around}
.dy .y-holes i{width:16px;height:16px;border-radius:50%;background:var(--bg,#efedf3);box-shadow:inset 0 2px 3px rgba(0,0,0,.18)}
.dy .y-date{display:flex;align-items:flex-end;flex-wrap:wrap;gap:4px 14px;border-bottom:2px solid var(--ink);padding-bottom:8px}
.dy .y-date h2{margin:0;font:700 clamp(30px,4.6vw,44px)/1 ${PEN}}.dy .y-date h2 small{font-size:.55em;color:var(--ink2);margin-left:6px}
.dy .y-date .y-sub{font-size:12.5px;font-weight:700;color:var(--ink2);padding-bottom:4px}
.dy .y-stamp{position:absolute;right:clamp(16px,4vw,44px);top:20px;width:96px;height:96px;border-radius:50%;border:3px double currentColor;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;white-space:nowrap;font:700 17px/1 ${PEN};transform:rotate(-12deg);opacity:.82;background:radial-gradient(circle,transparent 60%,color-mix(in srgb,currentColor 8%,transparent) 61%)}
.dy .y-stamp small{font-size:13px;margin-top:3px}
.dy .y-sec{margin:26px 0 0}.dy .y-sec>h4{margin:0 0 10px;font:700 22px/1 ${PEN}}
.dy .y-note{position:relative;max-width:560px;padding:16px 18px 14px;background:#fff6b8;box-shadow:0 1px 2px rgba(60,40,0,.12),0 10px 18px -10px rgba(60,40,0,.3);transform:rotate(-.6deg);margin:0 0 14px}
.dy .y-note:nth-child(even){background:#dff3ff;transform:rotate(.5deg)}
.dy .y-note::before{content:"";position:absolute;top:-8px;left:22px;width:64px;height:18px;background:var(--tape);transform:rotate(-4deg)}
.dy .y-note h5{margin:0 0 6px;font:700 22px/1.15 ${PEN}}
.dy .y-note p{margin:2px 0;font:400 19px/1.45 ${PEN}}.dy .y-note p b{font-weight:700}
.dy .y-mk{display:block;height:12px;margin:8px 0 2px;border-radius:6px;background:rgba(0,0,0,.07);overflow:hidden}.dy .y-mk i{display:block;height:100%;background:linear-gradient(90deg,#ffd84d,#ff8a5c);border-radius:6px}
.dy .y-awp{display:flex;flex-direction:column;padding:2px 0}
.dy .y-awr{display:grid;grid-template-columns:132px minmax(0,1fr);gap:8px 14px;align-items:center;padding:9px 0;border-bottom:1px dashed var(--rule)}
.dy .y-awr:last-child{border-bottom:0}
.dy .y-awn{display:flex;align-items:center;gap:7px;min-width:0}
.dy .y-awn span{font:700 19px/1.2 ${PEN};overflow-wrap:anywhere}
.dy .y-awn em{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:20px;padding-top:1.5px;box-sizing:border-box;border-radius:6px;font-size:11px;font-weight:700;line-height:20px;font-style:normal;color:#fff;background:#8a8a8a}
.dy .y-awn em.r-T{background:#3d6fd8}.dy .y-awn em.r-H{background:#2f9a5c}.dy .y-awn em.r-D{background:#c94a4a}
.dy .y-aws{display:flex;flex-wrap:wrap;gap:8px 16px}
.dy .y-st{display:flex;align-items:center;gap:8px;transform:rotate(var(--r,0deg))}
.dy .y-st i{flex:none;display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;font-style:normal;font-size:22px;background:radial-gradient(circle at 35% 30%,#fff,color-mix(in srgb,var(--ac) 22%,#fff));border:2.5px solid var(--ac);box-shadow:0 0 0 3px #fff,0 0 0 4px color-mix(in srgb,var(--ac) 40%,transparent),0 4px 8px -3px rgba(0,0,0,.25)}
.dy .y-st p{margin:0;min-width:0}
.dy .y-st b{display:block;font:700 15px/1.15 ${PEN};color:var(--ac);white-space:nowrap}
.dy .y-st small{display:block;font-size:11px;color:var(--ink2);font-weight:700;margin-top:1px;white-space:nowrap}
.dy .y-awz{font:700 17px/1 ${PEN};color:var(--ink2);margin:12px 0 8px}
.dy .y-txt{white-space:pre-wrap;font:400 22px/34px ${PEN};word-break:keep-all;overflow-wrap:anywhere;padding:0 2px;min-height:136px;background:repeating-linear-gradient(transparent 0 33px,var(--rule) 33px 34px)}
.dy .y-txt.y-no{color:var(--ink2)}
.dy .y-ph{display:flex;flex-wrap:wrap;gap:22px 26px;padding:10px 4px 6px}
.dy .y-ph button{position:relative;border:0;background:#fff;padding:10px 10px 34px;cursor:zoom-in;box-shadow:0 2px 3px rgba(0,0,0,.12),0 12px 22px -10px rgba(0,0,0,.35);transform:rotate(var(--r,0deg));transition:transform .2s;font:inherit;color:var(--ink2);font-size:12px}
.dy .y-ph button:hover{transform:rotate(0deg) scale(1.03)}
.dy .y-ph button::before{content:"";position:absolute;top:-9px;left:50%;width:70px;height:20px;margin-left:-35px;background:var(--tape);transform:rotate(3deg);z-index:1}
.dy .y-ph .y-fr{display:flex;align-items:center;justify-content:center;width:clamp(180px,24vw,250px);aspect-ratio:4/3;background:#eee8da;overflow:hidden}
.dy .y-ph img{width:100%;height:100%;object-fit:cover;display:block}
.dy .y-ed .y-rt{white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;display:block;width:100%;min-height:238px;box-sizing:border-box;font:400 22px/34px ${PEN};padding:0 2px;border:0;outline:0;resize:vertical;color:var(--ink);background:repeating-linear-gradient(transparent 0 33px,var(--rule) 33px 34px);caret-color:#d24545}
.dy .y-ed .y-rt:empty::before{content:attr(data-ph);color:#b3adbd;pointer-events:none}
.dy .y-tb{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:7px 10px;margin:0 0 10px;border-radius:12px;background:#fff;border:1px solid #eadfc4;box-shadow:0 2px 8px -4px rgba(60,40,0,.25)}
.dy .y-tb>button{min-width:32px;height:32px;border:1px solid #e6dcc4;border-radius:8px;background:#fffdf5;color:var(--ink);font:700 16px/1 system-ui,sans-serif;cursor:pointer}
.dy .y-tb>button:hover{background:#fff3d1}
.dy .y-tg{font-size:11.5px;font-weight:800;color:var(--ink2);margin:0 2px 0 10px}
.dy .y-tb .y-sw{min-width:24px;width:24px;height:24px;padding:0;border-radius:50%;border:2px solid #fff;background:var(--sw);box-shadow:0 0 0 1px rgba(0,0,0,.18)}
.dy .y-tb .y-sw.hc{border-radius:5px;width:28px}
.dy .y-tb .y-sw.y-x{background:#fff;font-size:11px;color:var(--ink2)}
.dy .y-txt b,.dy .y-rt b{font-weight:700}.dy .y-txt i,.dy .y-rt i{font-style:italic}
.dy .y-txt mark{color:inherit;padding:0 2px;border-radius:3px;background:linear-gradient(transparent 38%,var(--hl) 38%,var(--hl) 88%,transparent 88%)}
${Object.entries(TC).map(([k, c]) => `.dy .c-${k}{color:${c}}`).join('')}${Object.entries(TH).map(([k, c]) => `.dy .h-${k}{--hl:${c}}`).join('')}
.dy .y-ed .y-pl{display:flex;flex-wrap:wrap;gap:14px;margin:16px 0 12px;border-radius:12px;transition:background .15s,box-shadow .15s}
.dy .y-pl.drop{background:color-mix(in srgb,var(--ac,#e0a800) 10%,transparent);outline:2px dashed #c9a640;outline-offset:6px}
.dy .y-ed .y-pt{position:relative;width:128px;height:96px;background:#fff;padding:5px;box-shadow:0 2px 6px rgba(0,0,0,.18)}
.dy .y-ed .y-pt img{width:100%;height:100%;object-fit:cover}
.dy .y-ed .y-pt button{position:absolute;top:-7px;right:-7px;width:24px;height:24px;border:0;border-radius:50%;background:#2f2b3a;color:#fff;cursor:pointer;font-size:12px;line-height:24px;padding:0}
.dy .y-ed .y-pa{width:128px;height:96px;border:2px dashed #d8cfb8;display:flex;align-items:center;justify-content:center;flex-direction:column;font:700 18px/1.2 ${PEN};color:var(--ink2);cursor:pointer;background:rgba(255,255,255,.5)}
.dy .y-ed .y-msg{font-size:12.5px;color:var(--ink2);margin:8px 0 0}
.dy-lb{position:fixed;inset:0;z-index:2147483000;background:rgba(10,10,14,.88);display:flex;align-items:center;justify-content:center;cursor:zoom-out}
.dy-lb img{max-width:94vw;max-height:92vh;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
@media (max-width:560px){.dy .y-pg{padding:28px 16px 30px 44px}.dy .y-stamp{width:76px;height:76px;font-size:13px;top:12px;right:10px}.dy .y-stamp small{font-size:11px}.dy .y-date{padding-right:70px}.dy .y-awr{grid-template-columns:1fr;gap:6px}}`;
  function ensureCss() {
    if (document.getElementById('dy-css')) return;
    const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&display=swap'; document.head.appendChild(f);
    const s = document.createElement('style'); s.id = 'dy-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  // 날마다 같은 기울기 (날짜로 정함)
  const tilt = (k, i, m) => { let h = 0; for (const c of k + (i || '')) h = (h * 31 + c.charCodeAt(0)) | 0; return (((h % 1000) + 1000) % 1000 / 1000 * 2 - 1) * (m || 1.4); };

  let cur = null, curG = null; // 보고 있는 공대 · 날 (null = 목록)
  async function mount(el, k, g) {
    ensureCss(); if (g !== undefined && g !== curG) { curG = g; cur = null; } if (k !== undefined) cur = k;
    if (!el.querySelector('.dy')) el.innerHTML = '<div class="dy"><p class="hint">공대 일지 불러오는 중…</p></div>';
    try { await load(curG); } catch (e) { el.innerHTML = `<div class="dy"><p class="hint">못 불러옴: ${esc(e.message)}</p></div>`; return; }
    if (!el.isConnected) return;
    const AU = autoOf(), keys = [...new Set([...AU.keys(), ...Object.keys(book.days)])].sort().reverse();
    if (cur && !keys.includes(cur) && !adm()) cur = null;
    if (cur) page(el, cur, keys, AU); else list(el, keys, AU);
    stat(); fillAw(el);
  }
  const resOf = z => z.kills ? `🎉 클리어${z.kills > 1 ? ' ' + z.kills + '번' : ''}` : z.best != null ? `최고 ${r1(z.best)}% 남김` : '';
  // 클리어 도장 · 최고 기록 도장
  function stampOf(Z) {
    if (!Z.length) return '';
    const k = Z.find(z => z.kills); if (k) return `<div class="y-stamp" style="color:#d23c3c" title="${esc(k.z)} 클리어">참 잘했어요<small>CLEAR!</small></div>`;
    const b = Z.filter(z => z.best != null).sort((a, c) => a.best - c.best)[0];
    return b ? `<div class="y-stamp" style="color:#2f6fe4" title="${esc(b.z)} 최고 ${r1(b.best)}% 남김">조금만 더!<small>최고 ${r1(b.best)}%</small></div>` : '';
  }
  function list(el, keys, AU) {
    const box = document.createElement('div'); box.className = 'dy';
    const gn = (sq.G.find(g => g.id === curG) || {}).name || '';
    let h = `<div class="dyh"><h3>📔 ${esc(gn)} 공대 일지</h3><small>하루 한 장 · 간 곳 · 트라이 · 시간 · 진도 · 상은 자동</small><span class="dy-aws" hidden></span>${adm() ? '<span style="flex:1"></span><button type="button" class="dyb dy-new">＋ 다른 날 일기</button>' : ''}</div>`;
    { // 🏅 메달 누적: 날마다 저장된 상 중 메달만 모아 사람별로
      const T = new Map(); Object.values(book.days || {}).forEach(E => (E.aw || []).forEach(a => (a.L || []).forEach(x => { if (!x.md) return; const q = T.get(x.n) || T.set(x.n, { n: x.n, role: x.role || '', g: 0, s: 0, b: 0, w: 0 }).get(x.n); q[x.md]++; if (!q.role && x.role) q.role = x.role; })));
      const L = [...T.values()].sort((a, b) => b.g - a.g || b.s - a.s || b.b - a.b || b.w - a.w || a.n.localeCompare(b.n));
      if (L.length) h += `<section class="y-md"><h4>🏅 메달 누적 <small>그날 파티 피드백의 금 · 은 · 동 · 감초상</small></h4><div class="y-mdl">${L.map((q, i) => `<div class="y-mdr${i === 0 ? ' top' : ''}"><span class="y-mdn">${i === 0 ? '👑 ' : ''}${q.role ? `<em class="r-${q.role}">${q.role}</em>` : ''}${esc(q.n)}</span><span class="y-mdc">${[['g', '🥇'], ['s', '🥈'], ['b', '🥉'], ['w', '🔥']].map(([k, ic]) => `<b class="${q[k] ? '' : 'z'}">${ic}<i>${q[k]}</i></b>`).join('')}</span></div>`).join('')}</div></section>`;
    }
    if (!keys.length) h += `<p class="hint">아직 일지가 없어요.${adm() ? ' 「전투 기록」에 트라이를 담으면 그날 일지가 자동으로 생기고, 눌러서 일기를 쓰면 돼.' : ''}</p>`;
    let mo = '';
    keys.forEach(k => {
      const d = keyDate(k), m = `${d.getFullYear()}년 ${d.getMonth() + 1}월`, E = book.days[k] || {}, Z = AU.get(k) || [];
      if (m !== mo) { h += (mo ? '</div>' : '') + `<div><span class="y-mo">${m}</span></div><div class="y-grid">`; mo = m; }
      const n = Z.reduce((a, z) => a + z.n, 0), aw = (E.aw || []).reduce((a, x) => a + x.L.length, 0), kill = Z.some(z => z.kills);
      h += `<button type="button" class="y-dc" data-k="${k}" style="--r:${tilt(k).toFixed(2)}deg">${kill ? '<span class="y-stp" style="color:#d23c3c">CLEAR</span>' : ''}
        <div class="y-dn${d.getDay() === 0 || d.getDay() === 6 ? ' y-we' : ''}">${d.getDate()}일<span>${WD[d.getDay()]}요일</span></div>
        ${Z.length ? Z.map(z => `<p class="y-dz">${esc(z.z)} <em>· ${z.n}트${resOf(z) ? ' · ' + resOf(z) : ''}</em></p>`).join('') : '<p class="y-dz"><em>레이드 없는 날</em></p>'}
        <p class="y-dt${E.txt ? '' : ' y-no'}">${E.txt ? esc(E.txt) : adm() ? '✎ 아직 안 썼어' : '일기 없음'}</p>
        <div class="y-dm">${[n ? `${hm(Math.min(...Z.map(z => z.from)))}~${hm(Math.max(...Z.map(z => z.to)))}` : '', aw ? `🏆 ${aw}` : '', (E.ph || []).length ? `📷 ${E.ph.length}` : ''].filter(Boolean).join(' · ')}</div></button>`;
    });
    if (mo) h += '</div>';
    box.innerHTML = h; el.innerHTML = ''; el.appendChild(box); penFit(box);
    box.querySelectorAll('.y-dc').forEach(b => b.addEventListener('click', () => swap(el, b.dataset.k, 'open')));
    const nb = box.querySelector('.dy-new'); if (nb) nb.addEventListener('click', async () => {
      const t = new Date(Date.now() - CUT), v = await JamUI.prompt('어느 날 일기를 쓸까?', `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`, { type: 'date', ok: '열기' });
      if (v && /^\d{4}-\d\d-\d\d$/.test(v)) swap(el, v, 'open');
    });
  }
  /* 넘기는 애니메이션: 펴기(목록 → 한 장) · 접기(한 장 → 목록) · 다음 날/이전 날(종이 넘기기). 움직임 줄이기 설정이면 안 함 */
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const P3 = 'perspective(2200px) ';
  const anim = (n, kf, ms, ease) => n && n.animate ? n.animate(kf, { duration: ms, easing: ease || 'cubic-bezier(.22,.8,.3,1)', fill: 'both' }).finished.catch(() => {}) : Promise.resolve();
  async function swap(el, k, how) {
    if (swapping) return; swapping = true;
    try {
      if (!still()) {
        const pg = el.querySelector('.y-pg'), dy = el.querySelector('.dy');
        if (how === 'open') { const c = el.querySelector(`.y-dc[data-k="${k}"]`); await Promise.all([anim(c, [{ transform: 'none' }, { transform: 'scale(1.06) translateY(-6px)', opacity: 1 }], 140), anim(dy, [{ opacity: 1 }, { opacity: 0 }], 200, 'ease-in')]); }
        else if (how === 'close') await anim(pg, [{ transform: P3 + 'rotateY(0deg)', opacity: 1, transformOrigin: 'left center' }, { transform: P3 + 'rotateY(-72deg)', opacity: 0, transformOrigin: 'left center' }], 300, 'cubic-bezier(.55,0,.8,.4)');
        else if (how === 'next') await anim(pg, [{ transform: P3 + 'rotateY(0deg)', opacity: 1, transformOrigin: 'left center' }, { transform: P3 + 'rotateY(-88deg)', opacity: .2, transformOrigin: 'left center' }], 280, 'cubic-bezier(.55,0,.8,.4)');
        else if (how === 'prev') await anim(pg, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(36px) rotate(1.5deg)', opacity: 0 }], 220, 'ease-in');
      }
      await mount(el, k); top(el);
      if (!still()) {
        const pg = el.querySelector('.y-pg'); busyTo = Date.now() + 650;
        if (how === 'open' || how === 'prev') anim(pg, [{ transform: P3 + 'rotateY(-80deg)', opacity: 0, transformOrigin: 'left center' }, { transform: P3 + 'rotateY(0deg)', opacity: 1, transformOrigin: 'left center' }], 520);
        else if (how === 'next') anim(pg, [{ transform: 'translateX(28px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
        else if (how === 'close') cardsIn(el);
      }
    } finally { swapping = false; }
  }
  // 메모지가 하나씩 톡톡 붙음
  const cardsIn = el => { if (still()) return; busyTo = Date.now() + 1100; [...el.querySelectorAll('.y-dc')].slice(0, 18).forEach((c, i) => c.animate && c.animate([{ opacity: 0, translate: '0 14px', scale: '.96' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 360, delay: i * 45, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'backwards' })); };
  const top = el => { const s = el.closest('.rv-bd') || el; try { s.scrollTop = 0; } catch (e) {} };
  function page(el, k, keys, AU, editing) {
    const E = book.days[k] || {}, Z = AU.get(k) || [], i = keys.indexOf(k);
    const prev = i >= 0 ? keys[i + 1] : keys.find(x => x < k), next = i > 0 ? keys[i - 1] : i < 0 ? keys.slice().reverse().find(x => x > k) : null;
    const box = document.createElement('div'); box.className = 'dy';
    const n = Z.reduce((a, z) => a + z.n, 0), from = Z.length ? Math.min(...Z.map(z => z.from)) : 0, to = Z.length ? Math.max(...Z.map(z => z.to)) : 0;
    const d = keyDate(k), gn = (sq.G.find(g => g.id === curG) || {}).name || '';
    const awL = (E.aw || []).filter(a => a.L && a.L.length);
    box.innerHTML = `<div class="y-nav"><button type="button" class="dyb dy-back">← 목록</button><span class="y-sp"></span>
        <button type="button" class="dyb dy-prev"${prev ? '' : ' disabled'} title="${prev ? esc(dayTitle(prev)) : ''}">‹ 이전 날</button><button type="button" class="dyb dy-next"${next ? '' : ' disabled'} title="${next ? esc(dayTitle(next)) : ''}">다음 날 ›</button></div>
      <article class="y-pg"><div class="y-holes" aria-hidden="true">${'<i></i>'.repeat(6)}</div>${stampOf(Z)}
        <div class="y-date"><h2>${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일<small>${d.getFullYear()}</small></h2>
          <span class="y-sub">${esc(gn)}${Z.length ? ` · ${hm(from)} ~ ${hm(to)} · 모두 ${n}트` : ''}</span></div>
        ${Z.length ? `<section class="y-sec"><h4>오늘 간 곳</h4>${Z.map(z => {
          const tr = z.a != null ? (z.a === z.b ? `${z.a}트` : `${z.a}트 ~ ${z.b}트`) : '';
          const cut = z.kills ? 100 : z.best != null ? Math.max(0, Math.min(100, 100 - z.best)) : null;
          return `<div class="y-note"><h5>📍 ${esc(z.z)}</h5>
            <p>트라이 <b>${z.n}번</b>${tr ? ` (${tr})` : ''} · ${hm(z.from)} ~ ${hm(z.to)} <span style="opacity:.7">(${dur(z.to - z.from)})</span></p>
            <p>${z.kills ? `<b>🎉 클리어${z.kills > 1 ? ' ' + z.kills + '번' : ''}!</b>` : cut != null ? `보스 <b>${r1(cut)}%</b> 깎음 · 최고 <b>${r1(z.best)}%</b> 남김` : ''}</p>
            ${cut != null ? `<span class="y-mk" title="보스를 ${r1(cut)}% 깎음"><i style="width:${cut}%"></i></span>` : ''}</div>`; }).join('')}</section>` : ''}
        ${awL.length ? `<section class="y-sec"><h4>오늘의 칭찬 스티커</h4>${awL.map(a => `${awL.length > 1 ? `<div class="y-awz">${esc(a.z)}</div>` : ''}<div class="y-awp">${awBy(a.L).map((g, gi) => `<div class="y-awr"><div class="y-awn">${g.r ? `<em class="r-${g.r}">${g.r === 'T' ? '탱' : g.r === 'H' ? '힐' : '딜'}</em>` : ''}<span>${esc(g.n)}</span></div><div class="y-aws">${g.L.map((x, j) => `<div class="y-st" style="--ac:${esc(x.c || '#888')};--r:${tilt(k, gi * 7 + j, 3).toFixed(1)}deg"><i>${x.ic}</i><p><b>${esc(x.t)}</b>${awV(x) ? `<small>${esc(awV(x))}</small>` : ''}</p></div>`).join('')}</div></div>`).join('')}</div>`).join('')}</section>`
          : adm() && Z.some(z => z.n >= 2) ? `<section class="y-sec"><h4>오늘의 칭찬 스티커</h4><span class="dy-aws" data-k="${k}">🏆 상 계산 기다리는 중…</span></section>` : ''}
        <section class="y-sec"><h4>오늘의 일기</h4><div class="dy-body"></div></section>
        <section class="y-sec dy-phs"${(E.ph || []).length ? '' : ' hidden'}><h4>사진</h4><div class="y-ph">${(E.ph || []).map((p, j) => `<button type="button" data-f="${esc(p.f)}" style="--r:${tilt(k, 'p' + j, 3.2).toFixed(1)}deg"><div class="y-fr">불러오는 중…</div></button>`).join('')}</div></section>
      </article>`;
    el.innerHTML = ''; el.appendChild(box); penFit(box);
    box.querySelector('.dy-back').addEventListener('click', () => swap(el, null, 'close'));
    box.querySelector('.dy-prev').addEventListener('click', () => { if (prev) swap(el, prev, 'next'); });  // 더 옛날 날 = 종이를 넘김
    box.querySelector('.dy-next').addEventListener('click', () => { if (next) swap(el, next, 'prev'); });
    box.querySelectorAll('.dy-phs [data-f]').forEach(b => getPhoto(b.dataset.f).then(src => { const fr = b.querySelector('.y-fr'); if (!src) { fr.textContent = '사진을 못 불러옴'; return; } fr.innerHTML = `<img alt="" src="${src}">`; b.addEventListener('click', () => lightbox(src)); }));
    const body = box.querySelector('.dy-body');
    if (editing && adm()) editor(el, body, k, E);
    else {
      body.innerHTML = `<div class="y-txt${E.txt ? '' : ' y-no'}">${E.txt ? rtOf(E) : adm() ? '아직 안 썼어. 아래 「✎ 일기 쓰기」로!' : '이날은 일기가 없어요'}</div>${adm() ? `<p style="margin:14px 0 0"><button type="button" class="dyb p dy-ed">✎ ${E.txt || (E.ph || []).length ? '일기 고치기' : '일기 쓰기'}</button></p>` : ''}`;
      const b = body.querySelector('.dy-ed'); if (b) b.addEventListener('click', () => { page(el, k, keys, AU, 1); const t = el.querySelector('.y-rt'); if (t) t.focus(); if (!still()) anim(el.querySelector('.y-ed'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 300); });
    }
  }
  function lightbox(src) {
    const o = document.createElement('div'); o.className = 'dy-lb'; o.innerHTML = `<img alt="" src="${src}">`;
    const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body; host.appendChild(o);
    const close = () => { o.remove(); removeEventListener('keydown', key, true); }, key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    o.addEventListener('click', close); addEventListener('keydown', key, true);
  }
  function editor(el, body, k, E) {
    const keep = (E.ph || []).slice(), add = [];
    const sw = (P, cls, t) => Object.entries(P).map(([kk, c]) => `<button type="button" class="y-sw ${cls}" data-${cls}="${kk}" style="--sw:${c}" title="${t}"></button>`).join('');
    body.innerHTML = `<div class="y-ed"><div class="y-tb" role="toolbar" aria-label="글 꾸미기">
        <button type="button" data-cmd="bold" title="굵게 (Ctrl+B)"><b>B</b></button><button type="button" data-cmd="italic" title="기울임 (Ctrl+I)"><i style="font-family:serif">I</i></button>
        <span class="y-tg">글자색</span>${sw(TC, 'fc', '글자색')}<button type="button" class="y-sw y-x" data-fc="-" title="글자색 빼기">✕</button>
        <span class="y-tg">형광펜</span>${sw(TH, 'hc', '형광펜')}<button type="button" class="y-sw y-x" data-hc="-" title="형광펜 빼기">✕</button></div>
      <div class="y-rt" contenteditable="true" role="textbox" aria-multiline="true" data-ph="오늘 공대는 어땠어? (트라이 · 시간 · 진도 · 상은 자동으로 들어가니까 느낀 점만 써도 돼) · 글자를 골라서 위 버튼으로 꾸미기"></div>
      <div class="y-pl"></div><input type="file" accept="image/*" multiple hidden>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="dyb p dy-sv">저장</button><button type="button" class="dyb dy-cc">취소</button></div>
      <p class="y-msg">사진은 하루 ${MAXP}장까지 · 올릴 때 크기를 줄여서 방문자 열쇠로 암호화돼. 칭찬 스티커는 저장이랑 상관없이 뒤에서 알아서 채워져.</p></div>`;
    const ta = body.querySelector('.y-rt'), pl = body.querySelector('.y-pl'), fi = body.querySelector('input[type=file]'), msg = body.querySelector('.y-msg');
    ta.innerHTML = rtOf(E);
    const fmt = (cmd, v) => { ta.focus(); try { document.execCommand('styleWithCSS', false, true); } catch (e) {} document.execCommand(cmd, false, v); };
    body.querySelector('.y-tb').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });  // 고른 글자가 풀리지 않게
    body.querySelector('.y-tb').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.cmd) fmt(d.cmd); else if (d.fc) fmt('foreColor', d.fc === '-' ? '#2f2b3a' : TC[d.fc]); else if (d.hc) fmt('hiliteColor', d.hc === '-' ? 'transparent' : TH[d.hc]); });
    // 붙여넣기는 글자만 (다른 데서 복사한 서식·그림이 딸려 오지 않게)
    ta.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); });
    ta.addEventListener('drop', e => e.preventDefault());
    const draw = () => {
      pl.innerHTML = keep.map((p, i) => `<div class="y-pt" data-o="${i}"><img alt=""><button type="button" title="사진 빼기">✕</button></div>`).join('') + add.map((p, i) => `<div class="y-pt" data-a="${i}"><img alt="" src="${p.d}"><button type="button" title="사진 빼기">✕</button></div>`).join('')
        + (keep.length + add.length < MAXP ? `<div class="y-pa" role="button" tabindex="0">＋ 사진<small style="font-size:14px">${keep.length + add.length} / ${MAXP}</small></div>` : '');
      pl.querySelectorAll('[data-o]').forEach(t => { const p = keep[+t.dataset.o]; getPhoto(p.f).then(s => { if (s) t.querySelector('img').src = s; }); t.querySelector('button').addEventListener('click', () => { keep.splice(+t.dataset.o, 1); draw(); }); });
      pl.querySelectorAll('[data-a]').forEach(t => t.querySelector('button').addEventListener('click', () => { add.splice(+t.dataset.a, 1); draw(); }));
      const pa = pl.querySelector('.y-pa'); if (pa) { pa.addEventListener('click', () => fi.click()); pa.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } }); }
    };
    draw();
    const addFiles = async list => {
      const files = [...list].filter(f => /^image\//.test(f.type)); if (!files.length) return;
      const room = MAXP - keep.length - add.length; if (files.length > room) msg.textContent = room > 0 ? `사진은 하루 ${MAXP}장까지라서 앞의 ${room}장만 넣었어.` : `사진은 하루 ${MAXP}장까지예요.`;
      for (const f of files.slice(0, Math.max(0, room))) { try { add.push(await shrink(f)); } catch (e) { msg.textContent = e.message; } draw(); }
    };
    fi.addEventListener('change', () => { const L = [...fi.files]; fi.value = ''; addFiles(L); });
    // 사진 칸에 파일을 끌어다 놓아도 들어가요
    const hasImg = e => e.dataTransfer && [...(e.dataTransfer.items || [])].some(x => x.kind === 'file' && /^image\//.test(x.type || 'image/'));
    pl.addEventListener('dragenter', e => { if (hasImg(e)) { e.preventDefault(); pl.classList.add('drop'); } });
    pl.addEventListener('dragover', e => { if (hasImg(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; pl.classList.add('drop'); } });
    pl.addEventListener('dragleave', e => { if (!pl.contains(e.relatedTarget)) pl.classList.remove('drop'); });
    pl.addEventListener('drop', e => { e.preventDefault(); pl.classList.remove('drop'); if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });
    body.querySelector('.dy-cc').addEventListener('click', () => mount(el, k));
    const sv = body.querySelector('.dy-sv');
    sv.addEventListener('click', async () => {
      sv.disabled = true; body.querySelector('.dy-cc').disabled = true; ta.contentEditable = 'false';
      try { await save(k, rtClean(ta), keep, add, t => { msg.textContent = t; }); mount(el, k); }
      catch (e) { msg.textContent = '❌ 저장 실패: ' + e.message; sv.disabled = false; body.querySelector('.dy-cc').disabled = false; ta.contentEditable = 'true'; }
    });
  }
  // el 안에 그 공대(g = 공대 id)의 일지
  window.JamDiary = { mount: (el, g) => mount(el, undefined, g).then(() => { if (cur == null) cardsIn(el); else if (!still()) anim(el.querySelector('.y-pg'), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 320); }), _dayKey: dayKey, _rtSafe: h => rtSafe(h), _reset: () => { all = book = sq = null; cur = curG = null; } };
})();
