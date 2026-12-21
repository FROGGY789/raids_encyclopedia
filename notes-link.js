/* notes-link.js — 전투 기록 ↔ 공략 연결
 *
 * window.JamNoteLink
 *   raidOf(지역이름)        → 공략일지 레이드 id (JAM_RAIDS) 또는 null. 한섭 이름·영문 이름 둘 다
 *   cardOf(레이드id, 공격이름) → { set, ph, ci, card, title } 공격 이름이 나오는 공략 카드 (제목에 있으면 우선)
 *   open(레이드id)           → 공략일지로 가서 그 레이드 열기
 *   open3d(카드찾은것)        → 그 카드를 3D로 바로 보기
 *   btns(지역, 공격)          → 「공략 카드 · 3D」 작은 버튼 HTML (없으면 '')  — 누르면 bind 가 처리
 *   bind(el)                 → el 안의 버튼 연결
 */
(function () {
  'use strict';
  const txt = s => { const d = document.createElement('div'); d.innerHTML = String(s == null ? '' : s); return d.textContent; };
  const norm = s => { s = String(s || '').toLowerCase(); const sv = /[(（]\s*(영웅|savage)\s*[)）]/.test(s); s = s.replace(/[(（]\s*(영웅|savage)\s*[)）]/g, ''); return norm0(s) + (sv ? '#영웅' : ''); }; // 「오메가(영웅): 델타편 1」 = 「오메가: 델타편(영웅) 1」
  const norm0 = s => String(s || '').toLowerCase().replace(/[(（]\s*(\d+)\s*[)）]/g, '$1').replace(/：/g, ':').replace(/\s+/g, '').replace(/(토벌전|파괴작전|섬멸전|수렵전|웨폰|\(극\)|\(extreme\)|the|\(어려움\)|\(hard\))/g, '');
  const abN = s => String(s || '').replace(/\s+/g, '').replace(/[「」'"]/g, '');
  const RO = new Map();
  function raidOf(zone) {
    const z = norm(zone); if (!z) return null;
    if (RO.has(z)) return RO.get(z);
    const R = window.JAM_RAIDS || []; let hit = null;
    const C = R.map(r => { const set = window.JamNotes && window.JamNotes.forRaid ? window.JamNotes.forRaid(r.id) : null;
      return [r.id, [r.name, r.en].concat(set && set.names || []).concat(set && set.en || []).map(norm).filter(x => x.length >= 2)]; });
    // 정확히 같은 이름 먼저 — 「기동편 1」이 「기동편(영웅) 1」로, 일반이 영웅으로 새지 않게. 영웅 여부가 다르면 앞부분 일치로도 안 이음
    const sv = x => x.endsWith('#영웅');
    for (const [id, cs] of C) if (cs.includes(z)) { hit = id; break; }
    if (!hit) for (const [id, cs] of C) if (cs.some(c => sv(c) === sv(z) && (z.startsWith(c) || c.startsWith(z)))) { hit = id; break; }
    RO.set(z, hit); return hit;
  }
  // 터지는 기술 이름 ↔ 공략 카드에 적힌 기믹 이름
  const ALIAS = { '대폭발': '바위폭탄', '충격': '바위폭탄' };
  function cardOf(raidId, ab) {
    if (ALIAS[String(ab || '').trim()]) { const x = cardOf0(raidId, ab); return x || cardOf0(raidId, ALIAS[String(ab).trim()]); }
    const x = chipCard(raidId, ab) || cardOf0(raidId, ab), s = String(ab || '');
    // 「정신 장악: 전」처럼 방향 · 종류가 붙은 이름은 앞부분(「정신 장악」)으로도 찾음
    return x || (/[:：]/.test(s) ? cardOf0(raidId, s.split(/[:：]/)[0]) : null);
  }
  // 줄 머리 [기술 이름] 이 정확히 같은 카드 우선 (제목에 이름이 들어간 카드가 그 줄도 가지면 그 카드 그대로) — 「폭발」이 「자가폭발」 제목으로 새지 않게
  function chipCard(raidId, ab) {
    const set = raidId && window.JamNotes && window.JamNotes.forRaid(raidId), nm = String(ab || '').trim(); if (!set || nm.length < 2) return null;
    const has = c => (c.steps || []).some(l => txt(l).trim().startsWith('[' + nm + ']'));
    const base = cardOf0(raidId, ab); if (base && has(base.card)) return base;
    let hit = null; (set.PH || []).some(ph => (ph.cards || []).some((c, ci) => has(c) && (hit = { set, ph, ci, card: c, title: txt(c.h).replace(/\s+/g, ' ').trim() })));
    return hit;
  }
  function cardOf0(raidId, ab) {
    const set = raidId && window.JamNotes && window.JamNotes.forRaid(raidId); const a = abN(ab);
    const aEn = abN((window.JAM_AB_EN || {})[String(ab || '').trim()] || '').toLowerCase(); // 한섭 이름 → 영어(공략 카드 en 칸)
    if (!set || a.length < 2 || /^(공격|attack|autoattack)$/i.test(a)) return null; // 평타 이름으로 엉뚱한 카드가 걸리지 않게
    let best = null, bs = 0;
    (set.PH || []).forEach(ph => (ph.cards || []).forEach((c, ci) => {
      const h = abN(txt(c.h)), cast = abN(txt(c.cast)), st = abN((c.steps || []).map(txt).join(' '));
      const more = (c.more || []).some(m => abN(m[0]) === a); // notes-more.js 「같이 나오는 기술」
      const en = abN(txt(c.en)).toLowerCase(), sc = h.includes(a) ? 3 : (cast.includes(a) || more) ? 2 : (aEn && en.includes(aEn)) ? 2 : st.includes(a) ? 1 : 0;
      if (sc > bs) { bs = sc; best = { set, ph, ci, card: c, title: txt(c.h).replace(/\s+/g, ' ').trim() }; }
    }));
    return best;
  }
  // 공략일지의 그 레이드로 가서 → 그 패턴 카드까지 스크롤 · 반짝 표시 → 그 카드 팝업
  function goCard(raidId, ab) {
    const f = cardOf(raidId, ab); open(raidId); if (!f) return;
    const nm = s => String(s || '').replace(/\s+/g, ' ').trim(), want = nm(f.title), R = (window.JAM_RAIDS || []).find(x => x.id === raidId);
    let n = 0; const tick = () => {
      const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,b,strong,div,span')].filter(e => e.childElementCount <= 3 && nm(e.textContent) === want);
      const el = hs.pop();
      if (!el) { if (++n < 40) setTimeout(tick, 100); return; }
      let box = el; for (let i = 0; i < 6 && box.parentElement; i++) { box = box.parentElement; if (box.offsetHeight > 160) break; }
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box.animate([{ boxShadow: '0 0 0 0 #2a6fd000' }, { boxShadow: '0 0 0 4px #2a6fd0' }, { boxShadow: '0 0 0 0 #2a6fd000' }], { duration: 1400, iterations: 2 });
      setTimeout(() => popup(R ? R.name : '', ab, null, raidId, true), 650);
    };
    setTimeout(tick, 250);
  }
  function open(raidId) {
    if (window.JamReview && window.JamReview.isOpen()) window.JamReview.close(true);
    if (window.JamHub) window.JamHub.show('notes');
    setTimeout(() => { if (window.JamOpenRaid) window.JamOpenRaid(raidId); }, 120);
  }
  // 공략 카드 순서(1배치 → 장판 → …)까지 3D로: 공략일지 카드면 순서가 붙어서 열림, 아니면 카드의 순서 글로
  function open3d(f) { if (f && window.Arena3D && f.card && f.card.d) window.Arena3D.open(f.card.d, { title: f.title, steps: (f.card.steps || []).map(txt).filter(Boolean), autoplay: true }); }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function btns(zone, ab) {
    const r = raidOf(zone); if (!r) return '';
    const f = cardOf(r, ab);
    const bs = 'display:inline-flex;align-items:center;gap:3px;width:auto;flex:none;border:1px solid #dfe6f5;background:#f3f7ff;border-radius:999px;padding:2px 9px;font:inherit;font-size:11.5px;line-height:1.4;font-weight:800;cursor:pointer;margin:0 0 0 4px;color:#2a6fd0;white-space:nowrap;vertical-align:middle';
    return f ? `<button type="button" class="jnl" data-r="${esc(r)}" data-ab="${esc(ab)}" data-k="card" style="${bs}" title="「${esc(f.title)}」 공략 (공략일지 3D 그대로)">📖 공략</button>` : '';
  }
  function bind(el) {
    if (!el) return;
    el.querySelectorAll('button.jnl').forEach(b => { if (b._b) return; b._b = 1; b.addEventListener('click', e => { e.stopPropagation(); const r = b.dataset.r; show('', b.dataset.ab, b, r); }); /* 공략일지의 3D 공략 창 그대로 */ });
  }
  // 그 공격의 공략 카드를 작은 창으로 (제목·요약·순서·팁 + 3D · 공략일지로)
  function popup(zone, ab, from, rid, here) { // here = 이미 공략일지의 그 카드 앞 (「공략일지에서 열기」 버튼 대신 닫기만)
    const r = rid || raidOf(zone), f = r && cardOf(r, ab);
    const old = document.getElementById('jnl-pop'); if (old) old.remove();
    const w = document.createElement('div'); w.id = 'jnl-pop';
    w.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(20,16,30,.42);display:flex;align-items:center;justify-content:center;padding:16px';
    const c = f && f.card, B = 'border:0;border-radius:999px;padding:7px 14px;font:inherit;font-size:13px;font-weight:800;cursor:pointer';
    const svg = c && c.d && window.UWU && window.UWU.draw ? (() => { try { return window.UWU.draw(c.d).replace('<svg ', '<svg style="width:100%;height:auto;display:block;color:var(--ink,#16151a)" '); } catch (e) { return ''; } })() : '';
    const ex = i => (c && window.JamEx && f.ph) ? window.JamEx(c, f.ph.id, f.ci, i) : '';
    w.innerHTML = `<div style="background:var(--bg,#fff);color:var(--ink,#16151a);max-width:${svg ? 920 : 560}px;width:100%;max-height:88vh;overflow:auto;border-radius:16px;padding:18px 20px;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <div style="display:flex;align-items:center;gap:8px"><span style="font-size:12px;font-weight:800;color:#c0283a;background:#ffe7e9;border-radius:999px;padding:3px 10px">「${esc(ab)}」</span>${c && f.ph ? `<span style="font-size:12px;color:var(--sub,#6f6c78)">${esc(txt(f.ph.name))}</span>` : ''}<button type="button" class="x" style="margin-left:auto;${B};background:transparent;font-size:18px;padding:2px 8px" aria-label="닫기">✕</button></div>
      ${c ? `<h3 style="margin:10px 0 2px;font-size:18px;word-break:keep-all">${esc(f.title)}</h3>${c.en ? `<div style="font-size:12px;color:var(--sub,#6f6c78);margin-bottom:8px">${esc(txt(c.en))}</div>` : ''}
        <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start">
          ${svg ? `<div style="flex:1 1 300px;max-width:360px;min-width:240px;background:var(--card,#f4f3f7);border-radius:12px;padding:10px">${svg}${c.cap ? `<p style="margin:8px 0 0;color:var(--sub,#6f6c78);font-size:12px;line-height:1.5;word-break:keep-all">${esc(txt(c.cap))}</p>` : ''}</div>` : ''}
          <div style="flex:1 1 320px;min-width:0">${!svg && c.cap ? `<p style="margin:0 0 8px;color:var(--sub,#6f6c78);font-size:13px;word-break:keep-all">${esc(txt(c.cap))}</p>` : ''}
            <ol style="margin:0 0 8px;padding-left:20px;line-height:1.6;font-size:14px;word-break:keep-all">${(c.steps || []).map((x, i) => { const e = ex(i); return `<li style="margin-bottom:6px"><b>${x}</b>${e ? `<div style="font-size:13px;color:var(--sub,#5a5766);border-left:2px solid #dcd8e6;padding-left:8px;margin-top:3px">${window.JamEm ? window.JamEm(e) : esc(e)}</div>` : ''}</li>`; }).join('')}</ol>
            ${c.tip ? `<p style="margin:0 0 10px;font-size:13px;background:#fff6e0;border-radius:10px;padding:8px 10px">💡 ${c.tip}</p>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap">${!svg && c.d && window.Arena3D ? `<button type="button" class="d3" style="${B};background:#2a6fd0;color:#fff">▶ 3D로 보기</button>` : ''}</div>
          </div></div>`
      : `<p style="margin:12px 0 0;color:var(--sub,#6f6c78)">이 공격에 맞는 공략 카드가 아직 없음${r ? '' : ' (이 지역 공략일지가 없음)'}.</p>`}</div>`;
    const close = () => w.remove();
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('.x')) close(); });
    const d3 = w.querySelector('.d3'); if (d3) d3.addEventListener('click', () => { close(); open3d(f); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
    // 모달 창(dialog) 안에서 부르면 그 안에 붙여야 위에 보임 (body 에 붙이면 모달 뒤에 깔림)
    const fse = document.fullscreenElement || document.querySelector('.jrp.fsm'); // 전체보기 중이면 그 안에 붙여야 보임
    const dlg = (fse && (!from || fse.contains(from) || (from.contains && from.contains(fse))) ? fse : null) || (from && from.closest && from.closest('dialog[open]')) || document.querySelector('dialog[open]');
    (dlg || document.body).appendChild(w);
  }
  // 「공략」 = 공략일지에서 「3D로 보기」 누른 것과 같은 창 (그림이 없는 카드만 글 팝업)
  function show(zone, ab, from, rid) {
    const r = rid || raidOf(zone), f = r && cardOf(r, ab);
    if (f && f.card && f.card.d && window.Arena3D) open3d(f); else popup(zone, ab, from, r);
  }
  // 화면에 보일 이름: 로그 기술 이름 + (공략일지에서 부르는 기믹 이름)
  const label = ab => { const k = String(ab || '').trim(); return ALIAS[k] ? `${k} (${ALIAS[k]})` : k; };
  window.JamNoteLink = { raidOf, cardOf, open, goCard, open3d, show, btns, bind, popup, label };
})();
