/* diary.js — 📔 공대 일지 (회초리 「공격대」 탭에서 공대를 고르면 「📔 공대 일지」)
 *
 * 공대(「공격대」 탭에서 고른 공대)마다 따로, 하루 = 한 장. 일기 글은 관리자가 쓰고, 나머지는 자동:
 *   - 그날 어디 갔는지 · 몇 트 · 몇 시 ~ 몇 시 · 최고 몇 % 남겼는지(클리어면 클리어) → 「공격대」에 담은 트라이에서 바로 계산
 *   - 누가 무슨 상 받았는지 → 파티 피드백 어워드와 같은 계산. 관리자가 일기를 저장할 때 같이 계산해서 일기에 넣어 둠
 *   - 사진은 하루 3장까지 (이 브라우저에서 줄여서 올림)
 * 보는 사람: 공격대 기록과 같음(방문자 비밀번호). 사이트에는 방문자 열쇠로 암호화한 파일만 올라감:
 *   diary-list.enc (일기 목록) · diary-p-<날짜>-<번호>.enc (사진)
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
  const pad = n => String(n).padStart(2, '0');
  const dayKey = t => { const d = new Date(t - CUT); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const keyDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const dayTitle = k => { const d = keyDate(k); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
  const hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const r1 = x => Math.round(x * 10) / 10;
  const dur = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`; };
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
    const p = (async () => { if (!V() || !V().has()) { if (!adm() || !(await V().ensure())) return null; } const j = await V().readEnc(f); return j && j.d; })().catch(() => null);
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
  // 저장: 새 사진 올리기 → 상 계산 → 원본(비공개 저장소) + 암호화 목록(사이트)
  async function save(k, txt, keep, add, prog) {
    if (!(await V().ensure())) throw new Error('방문자 비밀번호가 있어야 방문자에게 보여 줄 수 있어');
    const ph = keep.slice();
    for (let i = 0; i < add.length; i++) {
      prog(`사진 올리는 중 ${i + 1} / ${add.length}…`);
      const f = `diary-p-${gid}-${k}-${Date.now().toString(36)}${i}.enc`;
      await A().save(f, await V().encrypt({ d: add[i].d }), '공대 일지 사진(암호화)', '사진 올림');
      photo.set(f, add[i].d); ph.push({ f, w: add[i].w, h: add[i].h });
    }
    const aw = [], day = autoOf().get(k) || [];
    if (window.JamFB && window.JamFB.awardsFor) for (const z of day) {
      if (z.n < 2) continue;
      prog(`${z.z} 상 계산 중…`);
      const L = await window.JamFB.awardsFor(z.ids, (a, b) => prog(`${z.z} 상 계산 중 ${a} / ${b}…`));
      if (L.length) aw.push({ z: z.z, L });
    }
    const old = book.days[k] || {}; all.g[gid] = book;
    if (!txt.trim() && !ph.length && !aw.length) delete book.days[k];
    else book.days[k] = { txt: txt.slice(0, 5000), ph: ph.slice(0, MAXP), aw: aw.length ? aw : (old.aw || []), at: Date.now() };
    prog('일기 저장 중…');
    // 방문자에게 숨긴 공대의 일지는 암호화 목록에서 뺌
    const hid = new Set((sq.G || []).filter(g => g.hide).map(g => g.id)), pub = { v: 2, g: {} }; Object.keys(all.g).forEach(g => { if (!hid.has(g)) pub.g[g] = all.g[g]; });
    try { await D().put(RAW, JSON.stringify(all), '공대 일지'); } catch (e) { console.warn('[diary] raw', e); }
    await A().save(LIST, await V().encrypt(pub), '공대 일지(암호화)', '공대 일지 저장 · 방문자 반영까지 1~2분');
  }

  /* ---------- 화면 ---------- */
  const CSS = `
.dy{--dyc:var(--card,#fff);max-width:1100px}
.dy .dyh{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 14px;margin:4px 0 14px}
.dy .dyh h3{margin:0;font-size:20px}.dy .dyh small{color:var(--sub,#6f6c78);font-size:13px}
.dy .dyb{border:1.5px solid var(--line,#dddbe2);background:transparent;color:inherit;border-radius:999px;padding:6px 13px;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.dy .dyb.p{border:0;background:#e0a400;color:#fff}.dy .dyb:disabled{opacity:.5;cursor:default}
.dy .y-mo{margin:18px 0 8px;font-size:13px;font-weight:900;color:var(--sub,#6f6c78);letter-spacing:.04em}
.dy .y-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.dy .y-dc{display:grid;grid-template-columns:58px 1fr;gap:12px;text-align:left;border:1px solid var(--line,#dddbe2);background:var(--dyc);color:inherit;border-radius:16px;padding:14px;font:inherit;cursor:pointer;transition:transform .15s,box-shadow .15s}
.dy .y-dc:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.08)}
.dy .y-dn{align-self:start;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12px;background:var(--bg,#f6f5f8);padding:6px 0;line-height:1.1}
.dy .y-dn b{font-size:24px}.dy .y-dn span{font-size:11.5px;font-weight:800;color:var(--sub,#6f6c78)}
.dy .y-dn.y-we span{color:#d24545}
.dy .y-dz{font-size:13px;font-weight:800;margin:0 0 3px;line-height:1.45}.dy .y-dz em{font-style:normal;font-weight:700;color:var(--sub,#6f6c78)}
.dy .y-dt{font-size:13px;line-height:1.5;color:var(--sub,#6f6c78);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:4px 0 0;word-break:keep-all;overflow-wrap:anywhere}
.dy .y-dt.y-no{font-style:italic;opacity:.8}
.dy .y-dm{font-size:11.5px;font-weight:800;color:var(--sub,#6f6c78);margin-top:6px}
.dy .y-nav{display:flex;align-items:center;gap:8px;margin:0 0 12px;flex-wrap:wrap}.dy .y-nav .y-sp{flex:1}
.dy .y-pg{border:1px solid var(--line,#dddbe2);background:var(--dyc);border-radius:20px;padding:clamp(16px,3vw,30px);box-shadow:0 2px 0 var(--line,#dddbe2)}
.dy .y-pg h2{margin:0 0 2px;font-size:clamp(22px,3.4vw,30px)}.dy .y-pg .y-sub{color:var(--sub,#6f6c78);font-size:13px;font-weight:700}
.dy .y-sec{margin:22px 0 0}.dy .y-sec>h4{margin:0 0 8px;font-size:14px;font-weight:900}
.dy .y-rr{display:grid;grid-template-columns:1fr auto;gap:4px 14px;align-items:center;border:1px solid var(--line,#dddbe2);border-radius:14px;padding:12px 14px;margin:0 0 8px;background:var(--bg,#f6f5f8)}
.dy .y-rr h5{margin:0;font-size:15.5px}.dy .y-rr .y-g{font-size:12px;font-weight:800;color:var(--sub,#6f6c78)}
.dy .y-rr .y-st{display:flex;flex-wrap:wrap;gap:6px 16px;grid-column:1/-1;font-size:13px}
.dy .y-rr .y-st span{white-space:nowrap}.dy .y-rr .y-st small{color:var(--sub,#6f6c78);font-weight:700;margin-right:4px}
.dy .y-res{font-size:14px;font-weight:900;border-radius:999px;padding:4px 11px;background:#fff3d1;color:#9a6a00;white-space:nowrap}.dy .y-res.y-k{background:#ddf3e4;color:#1f7a42}
.dy .y-bar{grid-column:1/-1;height:6px;border-radius:9px;background:var(--line,#dddbe2);overflow:hidden}.dy .y-bar i{display:block;height:100%;background:linear-gradient(90deg,#e0a400,#e0533c);border-radius:9px}
.dy .y-aw{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.dy .y-aw div{display:grid;grid-template-columns:30px 1fr;gap:2px 8px;align-items:center;border-radius:12px;padding:9px 11px;background:linear-gradient(160deg,color-mix(in srgb,var(--ac) 16%,transparent),transparent 75%);border:1px solid color-mix(in srgb,var(--ac) 35%,transparent)}
.dy .y-aw i{font-style:normal;font-size:22px;grid-row:1/3;text-align:center}.dy .y-aw b{font-size:12px;color:var(--ac)}.dy .y-aw span{font-size:14px;font-weight:900;overflow-wrap:anywhere}.dy .y-aw small{grid-column:2;font-size:11.5px;color:var(--sub,#6f6c78);font-weight:700}
.dy .y-awz{font-size:12px;font-weight:800;color:var(--sub,#6f6c78);margin:10px 0 6px}
.dy .y-txt{white-space:pre-wrap;font-size:15.5px;line-height:1.85;word-break:keep-all;overflow-wrap:anywhere;padding:14px 16px;border-radius:14px;background:repeating-linear-gradient(transparent 0 calc(1.85em - 1px),var(--line,#dddbe2) calc(1.85em - 1px) 1.85em);background-position:0 14px}
.dy .y-txt.y-no{background:none;color:var(--sub,#6f6c78);font-style:italic;padding:0}
.dy .y-ph{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.dy .y-ph button{border:0;padding:0;border-radius:14px;overflow:hidden;background:var(--bg,#f6f5f8);cursor:zoom-in;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;font:inherit;font-size:12px;color:var(--sub,#6f6c78)}
.dy .y-ph img{width:100%;height:100%;object-fit:cover;display:block}
.dy .y-ed textarea{width:100%;min-height:220px;box-sizing:border-box;font:inherit;font-size:15px;line-height:1.7;padding:12px 14px;border:1.5px solid var(--line,#dddbe2);border-radius:14px;background:var(--bg,#f6f5f8);color:inherit;resize:vertical}
.dy .y-ed .y-pl{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}
.dy .y-ed .y-pt{position:relative;width:120px;height:90px;border-radius:12px;overflow:hidden;background:var(--bg,#f6f5f8)}
.dy .y-ed .y-pt img{width:100%;height:100%;object-fit:cover}
.dy .y-ed .y-pt button{position:absolute;top:4px;right:4px;width:24px;height:24px;border:0;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;cursor:pointer;font-size:12px;line-height:24px;padding:0}
.dy .y-ed .y-pa{width:120px;height:90px;border:1.5px dashed var(--line,#dddbe2);border-radius:12px;display:flex;align-items:center;justify-content:center;flex-direction:column;font-size:12.5px;font-weight:800;color:var(--sub,#6f6c78);cursor:pointer}
.dy .y-ed .y-msg{font-size:12.5px;color:var(--sub,#6f6c78);margin:6px 0 0}
.dy-lb{position:fixed;inset:0;z-index:2147483000;background:rgba(10,10,14,.88);display:flex;align-items:center;justify-content:center;cursor:zoom-out}
.dy-lb img{max-width:94vw;max-height:92vh;border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
@media (max-width:560px){.dy .y-dc{grid-template-columns:48px 1fr;padding:12px}.dy .y-dn b{font-size:20px}}`;
  function ensureCss() { if (document.getElementById('dy-css')) return; const s = document.createElement('style'); s.id = 'dy-css'; s.textContent = CSS; document.head.appendChild(s); }

  let cur = null, curG = null; // 보고 있는 공대 · 날 (null = 목록)
  async function mount(el, k, g) {
    ensureCss(); if (g !== undefined && g !== curG) { curG = g; cur = null; } if (k !== undefined) cur = k;
    if (!el.querySelector('.dy')) el.innerHTML = '<div class="dy"><p class="hint">공대 일지 불러오는 중…</p></div>';
    try { await load(curG); } catch (e) { el.innerHTML = `<div class="dy"><p class="hint">못 불러옴: ${esc(e.message)}</p></div>`; return; }
    if (!el.isConnected) return;
    const AU = autoOf(), keys = [...new Set([...AU.keys(), ...Object.keys(book.days)])].sort().reverse();
    if (cur && !keys.includes(cur) && !adm()) cur = null;
    if (cur) return page(el, cur, keys, AU);
    list(el, keys, AU);
  }
  function summary(z) {
    const tr = z.a != null ? (z.a === z.b ? `${z.a}트` : `${z.a}~${z.b}트`) : `${z.n}트`;
    return `${esc(z.z)} <em>· ${tr}${z.kills ? ` · 🎉 클리어${z.kills > 1 ? ' ' + z.kills + '번' : ''}` : z.best != null ? ` · 최고 ${r1(z.best)}% 남김` : ''}</em>`;
  }
  function list(el, keys, AU) {
    const box = document.createElement('div'); box.className = 'dy';
    const gn = (sq.G.find(g => g.id === curG) || {}).name || '';
    let h = `<div class="dyh"><h3>📔 ${esc(gn)} 공대 일지</h3><small>하루 한 장 · 어디 갔는지 · 몇 트 · 몇 시~몇 시 · 최고 진도 · 받은 상은 자동</small>${adm() ? '<span style="flex:1"></span><button type="button" class="dyb dy-new">＋ 다른 날 일기</button>' : ''}</div>`;
    if (!keys.length) h += `<p class="hint">아직 일지가 없어요.${adm() ? ' 「공격대」에 트라이를 담으면 그날 일지가 자동으로 생기고, 눌러서 일기를 쓰면 돼.' : ''}</p>`;
    let mo = '';
    keys.forEach(k => {
      const d = keyDate(k), m = `${d.getFullYear()}년 ${d.getMonth() + 1}월`, E = book.days[k] || {}, Z = AU.get(k) || [];
      if (m !== mo) { h += (mo ? '</div>' : '') + `<div class="y-mo">${m}</div><div class="y-grid">`; mo = m; }
      const n = Z.reduce((a, z) => a + z.n, 0), aw = (E.aw || []).reduce((a, x) => a + x.L.length, 0);
      h += `<button type="button" class="y-dc" data-k="${k}"><div class="y-dn${d.getDay() === 0 || d.getDay() === 6 ? ' y-we' : ''}"><b>${d.getDate()}</b><span>${WD[d.getDay()]}요일</span></div><div>
        ${Z.length ? Z.map(z => `<p class="y-dz">${summary(z)}</p>`).join('') : '<p class="y-dz"><em>레이드 기록 없는 날</em></p>'}
        <p class="y-dt${E.txt ? '' : ' y-no'}">${E.txt ? esc(E.txt) : adm() ? '✎ 아직 일기 안 씀' : '일기 없음'}</p>
        <div class="y-dm">${[n ? `${n}트` : '', Z.length ? `${hm(Math.min(...Z.map(z => z.from)))}~${hm(Math.max(...Z.map(z => z.to)))}` : '', aw ? `🏆 ${aw}` : '', (E.ph || []).length ? `📷 ${E.ph.length}` : ''].filter(Boolean).join(' · ')}</div></div></button>`;
    });
    if (mo) h += '</div>';
    box.innerHTML = h; el.innerHTML = ''; el.appendChild(box);
    box.querySelectorAll('.y-dc').forEach(b => b.addEventListener('click', () => { mount(el, b.dataset.k); top(el); }));
    const nb = box.querySelector('.dy-new'); if (nb) nb.addEventListener('click', async () => {
      const t = new Date(Date.now() - CUT), v = await JamUI.prompt('어느 날 일기를 쓸까?', `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`, { type: 'date', ok: '열기' });
      if (v && /^\d{4}-\d\d-\d\d$/.test(v)) { mount(el, v); top(el); }
    });
  }
  const top = el => { const s = el.closest('.rv-bd') || el; try { s.scrollTop = 0; } catch (e) {} };
  function page(el, k, keys, AU, editing) {
    const E = book.days[k] || {}, Z = AU.get(k) || [], i = keys.indexOf(k);
    const prev = i >= 0 ? keys[i + 1] : keys.find(x => x < k), next = i > 0 ? keys[i - 1] : i < 0 ? keys.slice().reverse().find(x => x > k) : null;
    const box = document.createElement('div'); box.className = 'dy';
    const n = Z.reduce((a, z) => a + z.n, 0), from = Z.length ? Math.min(...Z.map(z => z.from)) : 0, to = Z.length ? Math.max(...Z.map(z => z.to)) : 0;
    const d = keyDate(k);
    box.innerHTML = `<div class="y-nav"><button type="button" class="dyb dy-back">← 목록</button><span class="y-sp"></span>
        <button type="button" class="dyb dy-prev"${prev ? '' : ' disabled'} title="${prev ? esc(dayTitle(prev)) : ''}">‹ 이전 날</button><button type="button" class="dyb dy-next"${next ? '' : ' disabled'} title="${next ? esc(dayTitle(next)) : ''}">다음 날 ›</button></div>
      <article class="y-pg"><h2>${d.getFullYear()}년 ${esc(dayTitle(k))}</h2>
        <div class="y-sub">${esc((sq.G.find(g => g.id === curG) || {}).name || '')} · ${Z.length ? `${Z.length}곳 · 모두 ${n}트 · ${hm(from)} ~ ${hm(to)} (${dur(to - from)})` : '레이드 기록 없는 날'}</div>
        ${Z.length ? `<section class="y-sec"><h4>⚔️ 오늘 간 곳</h4>${Z.map(z => {
          const tr = z.a != null ? (z.a === z.b ? `${z.a}트` : `${z.a}트 ~ ${z.b}트`) : '';
          const cut = z.kills ? 100 : z.best != null ? Math.max(0, Math.min(100, 100 - z.best)) : null;
          return `<div class="y-rr"><div><h5>${esc(z.z)}</h5>${z.g.length ? `<div class="y-g">⭐ ${esc(z.g.join(' · '))}</div>` : ''}</div>
            <span class="y-res${z.kills ? ' y-k' : ''}">${z.kills ? `🎉 클리어${z.kills > 1 ? ' ' + z.kills + '번' : ''}` : z.best != null ? `최고 ${r1(z.best)}% 남김` : '기록 없음'}</span>
            <div class="y-st"><span><small>트라이</small><b>${z.n}번</b>${tr ? ` (${tr})` : ''}</span><span><small>시간</small><b>${hm(z.from)} ~ ${hm(z.to)}</b> (${dur(z.to - z.from)})</span>${!z.kills && cut != null ? `<span><small>깎은 만큼</small><b>${r1(cut)}%</b></span>` : ''}</div>
            ${cut != null ? `<div class="y-bar" title="보스를 ${r1(cut)}% 깎음"><i style="width:${cut}%"></i></div>` : ''}</div>`; }).join('')}</section>` : ''}
        ${(E.aw || []).length ? `<section class="y-sec"><h4>🏆 오늘의 상</h4>${E.aw.map(a => `${E.aw.length > 1 ? `<div class="y-awz">${esc(a.z)}</div>` : ''}<div class="y-aw">${a.L.map(x => `<div style="--ac:${esc(x.c || '#888')}"><i>${x.ic}</i><b>${esc(x.t)}</b><span>${esc(x.n)}</span><small>${esc(x.v)}</small></div>`).join('')}</div>`).join('')}</section>`
          : adm() && Z.some(z => z.n >= 2) ? `<section class="y-sec"><h4>🏆 오늘의 상</h4><p class="hint" style="margin:0">일기를 저장하면 파티 피드백 어워드로 같이 계산돼 들어가.</p></section>` : ''}
        <section class="y-sec"><h4>📝 일기</h4><div class="dy-body"></div></section>
        <section class="y-sec dy-phs"${(E.ph || []).length ? '' : ' hidden'}><h4>📷 사진</h4><div class="y-ph">${(E.ph || []).map(p => `<button type="button" data-f="${esc(p.f)}">불러오는 중…</button>`).join('')}</div></section>
      </article>`;
    el.innerHTML = ''; el.appendChild(box);
    const go = x => { if (x) { mount(el, x); top(el); } };
    box.querySelector('.dy-back').addEventListener('click', () => { mount(el, null); top(el); });
    box.querySelector('.dy-prev').addEventListener('click', () => go(prev));
    box.querySelector('.dy-next').addEventListener('click', () => go(next));
    box.querySelectorAll('.dy-phs [data-f]').forEach(b => getPhoto(b.dataset.f).then(src => { if (!src) { b.textContent = '사진을 못 불러옴'; return; } b.innerHTML = `<img alt="" src="${src}">`; b.addEventListener('click', () => lightbox(src)); }));
    const body = box.querySelector('.dy-body');
    if (editing && adm()) editor(el, body, k, E);
    else {
      body.innerHTML = `<div class="y-txt${E.txt ? '' : ' y-no'}">${E.txt ? esc(E.txt) : adm() ? '아직 안 씀' : '이날은 일기가 없어요'}</div>${adm() ? `<p style="margin:12px 0 0"><button type="button" class="dyb p dy-ed">✎ ${E.txt || (E.ph || []).length ? '일기 고치기' : '일기 쓰기'}</button></p>` : ''}`;
      const b = body.querySelector('.dy-ed'); if (b) b.addEventListener('click', () => { page(el, k, keys, AU, 1); const t = el.querySelector('textarea'); if (t) t.focus(); });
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
    body.innerHTML = `<div class="y-ed"><textarea maxlength="5000" placeholder="오늘 공대는 어땠어? (트라이 수 · 시간 · 진도 · 상은 자동으로 들어가니까 느낀 점만 써도 돼)"></textarea>
      <div class="y-pl"></div><input type="file" accept="image/*" multiple hidden>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="dyb p dy-sv">저장</button><button type="button" class="dyb dy-cc">취소</button></div>
      <p class="y-msg">사진은 하루 ${MAXP}장까지 · 올릴 때 크기를 줄여서 방문자 열쇠로 암호화돼. 저장하면 그날 상도 같이 계산해.</p></div>`;
    const ta = body.querySelector('textarea'), pl = body.querySelector('.y-pl'), fi = body.querySelector('input[type=file]'), msg = body.querySelector('.y-msg');
    ta.value = E.txt || '';
    const draw = () => {
      pl.innerHTML = keep.map((p, i) => `<div class="y-pt" data-o="${i}"><img alt=""><button type="button" title="사진 빼기">✕</button></div>`).join('') + add.map((p, i) => `<div class="y-pt" data-a="${i}"><img alt="" src="${p.d}"><button type="button" title="사진 빼기">✕</button></div>`).join('')
        + (keep.length + add.length < MAXP ? `<div class="y-pa" role="button" tabindex="0">＋ 사진<small>${keep.length + add.length} / ${MAXP}</small></div>` : '');
      pl.querySelectorAll('[data-o]').forEach(t => { const p = keep[+t.dataset.o]; getPhoto(p.f).then(s => { if (s) t.querySelector('img').src = s; }); t.querySelector('button').addEventListener('click', () => { keep.splice(+t.dataset.o, 1); draw(); }); });
      pl.querySelectorAll('[data-a]').forEach(t => t.querySelector('button').addEventListener('click', () => { add.splice(+t.dataset.a, 1); draw(); }));
      const pa = pl.querySelector('.y-pa'); if (pa) { pa.addEventListener('click', () => fi.click()); pa.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } }); }
    };
    draw();
    fi.addEventListener('change', async () => {
      const files = [...fi.files].filter(f => /^image\//.test(f.type)); fi.value = '';
      const room = MAXP - keep.length - add.length; if (files.length > room) msg.textContent = `사진은 하루 ${MAXP}장까지라서 앞의 ${room}장만 넣었어.`;
      for (const f of files.slice(0, room)) { try { add.push(await shrink(f)); } catch (e) { msg.textContent = e.message; } draw(); }
    });
    body.querySelector('.dy-cc').addEventListener('click', () => mount(el, k));
    const sv = body.querySelector('.dy-sv');
    sv.addEventListener('click', async () => {
      sv.disabled = true; body.querySelector('.dy-cc').disabled = true; ta.disabled = true;
      try { await save(k, ta.value, keep, add, t => { msg.textContent = t; }); mount(el, k); }
      catch (e) { msg.textContent = '❌ 저장 실패: ' + e.message; sv.disabled = false; body.querySelector('.dy-cc').disabled = false; ta.disabled = false; }
    });
  }
  // el 안에 그 공대(g = 공대 id)의 일지
  window.JamDiary = { mount: (el, g) => mount(el, undefined, g), _dayKey: dayKey, _reset: () => { all = book = sq = null; cur = curG = null; } };
})();
