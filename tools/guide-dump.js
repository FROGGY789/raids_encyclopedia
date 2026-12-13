// 공략 카드 런타임 데이터 덤프 (글 + 3D) — 로컬 서버(python3 -m http.server 8765)를 띄운 뒤 사용
// usage: node dump.js <setKey> [port]  → prints runtime card data (text + 3D data) as JSON
const { chromium } = require('playwright');
(async () => { const key = process.argv[2], port = process.argv[3] || 8765; const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => { sessionStorage.setItem('jamkeon.guest', '1'); });
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForTimeout(2500);
  const out = await p.evaluate(key => { const s = window.JamNotes.bySet(key); if (!s) return null; const tx = h => String(h || '').replace(/<[^>]+>/g, '');
    return { key, name: (s.names || [])[0], phases: s.PH.map(ph => ({ id: ph.id, name: ph.name, cards: ph.cards.map((c, ci) => {
      const S = (c.d || []).find(o => o && o.seq) || {};
      return { ci, h: tx(c.h), cast: c.cast, cap: tx(c.cap), steps: (c.steps || []).map(tx), explain: (c.steps || []).map((_, i) => window.JamEx ? tx(window.JamEx(c, ph.id, ci, i)) : ''), seqMap: c.seqMap,
        start: S.start, seq: S.seq, items: (c.d || []).filter(o => o && !o.seq).map(o => { const r = {}; for (const k of ['b','t','z','k','plat','at','xy','r','w','len','dir','sq','gq','fall','lb','h','c','m','nl','sh']) if (o[k] !== undefined) r[k] = o[k]; if (o.p) r.p = '[path]'; return r; }) }; }) })) }; }, key);
  console.log(JSON.stringify(out)); await b.close(); })();
