// 카드 한 장의 3D 단계별 화면을 찍음 — 로컬 서버(python3 -m http.server 8765)를 띄운 뒤 사용 · 사진은 저장소 밖 폴더에
// usage: node shot.js <setKey> <phaseId> <cardIndex> <outDir> [port]
// opens the guide 3D for that card, clicks every step button and saves step-N.png (plus a contact sheet all.png)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [key, pid, ci, out, port = 8765] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 820 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('jamkeon.guest', '1'); localStorage.setItem('jamkeon.motion', 'off'); });
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForTimeout(1500); await p.evaluate(() => { document.querySelectorAll('.jauth').forEach(e => e.remove()); document.documentElement.classList.remove('jauth-gated'); document.body && document.body.classList.remove('jauth-gated'); }); await p.click('.jh-card[data-go=notes]', { force: true }); await p.waitForTimeout(2500);
  await p.evaluate(([key, pid, ci]) => { const set = window.JamNotes.bySet(key); const ph = set.PH.find(x => x.id === pid); window.JamNoteLink.open3d({ set, ph, ci: +ci, card: ph.cards[+ci], title: 't' }); }, [key, pid, ci]);
  await p.waitForTimeout(3500);
  const labels = await p.evaluate(() => [...document.querySelectorAll('.a3d-bar .a3d-grp:first-child button')].map(x => x.textContent.trim()).filter(t => /^\d/.test(t)));
  const files = [];
  for (let i = 0; i < labels.length; i++) {
    await p.evaluate(i => { const bs = [...document.querySelectorAll('.a3d-bar .a3d-grp:first-child button')].filter(x => /^\d/.test(x.textContent.trim())); bs[i].click(); }, i);
    await p.waitForTimeout(2600);
    const s = await p.$('.a3d-stage'); const sb = await s.boundingBox(); const f = `${out}/step-${i + 1}.png`;
    await p.screenshot({ path: f, clip: { x: sb.x, y: sb.y, width: sb.width - 330, height: sb.height } }); files.push(f);
  }
  console.log(JSON.stringify({ steps: labels, files, errors: errs })); await b.close(); })();
