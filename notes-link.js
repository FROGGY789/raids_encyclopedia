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
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '').replace(/(토벌전|파괴작전|섬멸전|수렵전|웨폰|\(극\)|\(extreme\)|the|\(어려움\)|\(hard\))/g, '');
  const abN = s => String(s || '').replace(/\s+/g, '').replace(/[「」'"]/g, '');
  const RO = new Map();
  function raidOf(zone) {
    const z = norm(zone); if (!z) return null;
    if (RO.has(z)) return RO.get(z);
    const R = window.JAM_RAIDS || []; let hit = null;
    for (const r of R) {
      const set = window.JamNotes && window.JamNotes.forRaid ? window.JamNotes.forRaid(r.id) : null;
      const cands = [r.name, r.en].concat(set && set.names || []).concat(set && set.en || []).map(norm).filter(x => x.length >= 2);
      if (cands.some(c => c === z || z.startsWith(c) || c.startsWith(z))) { hit = r.id; break; }
    }
    RO.set(z, hit); return hit;
  }
  function cardOf(raidId, ab) {
    const set = raidId && window.JamNotes && window.JamNotes.forRaid(raidId); const a = abN(ab);
    const aEn = abN((window.JAM_AB_EN || {})[String(ab || '').trim()] || '').toLowerCase(); // 한섭 이름 → 영어(공략 카드 en 칸)
    if (!set || a.length < 2 || /^(공격|attack|autoattack)$/i.test(a)) return null; // 평타 이름으로 엉뚱한 카드가 걸리지 않게
    let best = null, bs = 0;
    (set.PH || []).forEach(ph => (ph.cards || []).forEach((c, ci) => {
      const h = abN(txt(c.h)), cast = abN(txt(c.cast)), st = abN((c.steps || []).map(txt).join(' '));
      const en = abN(txt(c.en)).toLowerCase(), sc = h.includes(a) ? 3 : cast.includes(a) ? 2 : (aEn && en.includes(aEn)) ? 2 : st.includes(a) ? 1 : 0;
      if (sc > bs) { bs = sc; best = { set, ph, ci, card: c, title: txt(c.h).replace(/\s+/g, ' ').trim() }; }
    }));
    return best;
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
    return f ? `<button type="button" class="jnl" data-r="${esc(r)}" data-ab="${esc(ab)}" data-k="card" style="${bs}" title="${esc(f.title)}">📖 공략</button><button type="button" class="jnl" data-r="${esc(r)}" data-ab="${esc(ab)}" data-k="3d" style="${bs};background:#2a6fd0;color:#fff;border-color:#2a6fd0" title="「${esc(f.title)}」 공략 순서를 3D로 재생">▶ 3D 순서</button>` : '';
  }
  function bind(el) {
    if (!el) return;
    el.querySelectorAll('button.jnl').forEach(b => { if (b._b) return; b._b = 1; b.addEventListener('click', e => { e.stopPropagation(); const r = b.dataset.r; if (b.dataset.k === '3d') open3d(cardOf(r, b.dataset.ab)); else open(r); }); });
  }
  window.JamNoteLink = { raidOf, cardOf, open, open3d, btns, bind };
})();
