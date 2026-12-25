// 3D 공략 회귀 점검: 모든 노트 묶음의 3D 카드를 하나씩 열어 단계 · 위치 · 켜지는 줄 · 딜 대상 · 징을 JSON으로 저장
// usage: node tools/a3d-dump-all.js <out.json> [port] [filter-substring]
// 엔진의 ?a3ddebug 훅(window.__a3dDump)을 씀. 페이지 하나를 재사용하고 카드마다 창을 닫음.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [out, port = 8765, filt = ''] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 820 } });
  let errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/support\.js/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => { sessionStorage.setItem('jamkeon.guest', '1'); localStorage.setItem('jamkeon.motion', 'off'); });
  await p.goto(`http://127.0.0.1:${port}/?a3ddebug`); await p.evaluate(() => window.JamLater && window.JamLater.root()); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.jgate').forEach(x => x.remove()));
  await p.click('.jh-card[data-go=notes]').catch(() => {}); await p.waitForTimeout(2500);
  const list = await p.evaluate(() => { const A = window.JamNotes.all(); const r = [];
    A.PH.forEach((ph, pi) => ph.cards.forEach((c, ci) => { if (c && c.d && c.d.length) r.push({ pi, ci, id: (ph.set || '') + '/' + ph.id + ':' + ci }); })); return r; });
  const res = {}; let n = 0; const t0 = Date.now();
  for (const it of list) {
    if (filt && !it.id.includes(filt)) continue;
    errs = [];
    await p.evaluate(({ pi, ci }) => { window.__a3dDump = null; const A = window.JamNotes.all(), ph = A.PH[pi], c = ph.cards[ci];
      window.Arena3D.open(c.d, { title: 't', steps: (c.steps || []).map(s => String(s).replace(/<[^>]+>/g, '')), autoplay: true }); }, it);
    let d = null;
    for (let k = 0; k < 200 && !d; k++) { await p.waitForTimeout(k < 5 ? 30 : 60); d = await p.evaluate(() => window.__a3dDump ? window.__a3dDump() : null).catch(e => ({ err: e.message })); }
    await p.waitForTimeout(80);
    await p.evaluate(() => { const g = document.querySelector('dialog[open]'); if (g) g.close(); });
    res[it.id] = Object.assign(d || { err: 'no dump' }, { errors: errs.slice() });
    if (++n % 50 === 0) console.error(n, '/', list.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  fs.writeFileSync(out, JSON.stringify(res)); console.log('cards', Object.keys(res).length, 'with errors', Object.values(res).filter(x => x.errors.length || x.err).length);
  await b.close();
})();
