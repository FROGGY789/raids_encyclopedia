// 공략 실행 점검 — 한 공략의 모든 카드를 3D 로 열고 단계를 끝까지 눌러 보며 콘솔 오류를 모음
// 사용: (저장소에서) python3 -m http.server 8765 를 띄운 뒤  node tools/guide-run.js <열쇠> [포트] [몇 번째 카드부터 · 0부터 셈]
// 결과: 카드마다 「단계 수 · 오류」 한 줄 · 오류가 하나라도 있으면 종료 코드 1
const { chromium } = require('playwright');
(async () => {
  const [key, port = 8765, from = 0] = process.argv.slice(2);
  if (!key) { console.log('사용: node tools/guide-run.js <열쇠> [포트]'); process.exit(2); }
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 820 } });
  let errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|jamkeon-live/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { sessionStorage.setItem('jamkeon.guest', '1'); localStorage.setItem('jamkeon.motion', 'off'); });
  await p.goto(`http://127.0.0.1:${port}/`); await p.evaluate(() => window.JamLater && window.JamLater.root()); await p.waitForTimeout(1500);
  const list = await p.evaluate(key => { const s = window.JamNotes && window.JamNotes.bySet(key); return s ? s.PH.flatMap(ph => ph.cards.map((c, ci) => [ph.id, ci, String(c.h || '').replace(/<[^>]+>/g, '').slice(0, 40)])) : null; }, key);
  if (!list) { console.log(`열쇠 「${key}」 공략을 못 찾음`); await b.close(); process.exit(2); }
  let bad = 0;
  for (const [pid, ci, h] of list.slice(+from)) {
    errs = [];
    await p.evaluate(([key, pid, ci]) => { document.querySelectorAll('.a3d-x,.a3d-close').forEach(x => x.click()); const set = window.JamNotes.bySet(key); const ph = set.PH.find(x => x.id === pid); window.JamNoteLink.open3d({ set, ph, ci: +ci, card: ph.cards[+ci], title: 't' }); }, [key, pid, ci]);
    await p.waitForTimeout(1500); await p.waitForFunction(() => [...document.querySelectorAll('.a3d-bar .a3d-grp:first-child button')].some(x => /^\d/.test(x.textContent.trim())), null, { timeout: 45000 }).catch(() => {}); await p.waitForTimeout(300); // 기계가 바쁘면 첫 화면이 늦게 떠서 단추가 나올 때까지 기다림
    const n = await p.evaluate(() => [...document.querySelectorAll('.a3d-bar .a3d-grp:first-child button')].filter(x => /^\d/.test(x.textContent.trim())).length);
    for (let i = 0; i < n; i++) { await p.evaluate(i => { const bs = [...document.querySelectorAll('.a3d-bar .a3d-grp:first-child button')].filter(x => /^\d/.test(x.textContent.trim())); if (bs[i]) bs[i].click(); }, i); await p.waitForTimeout(450); }
    const u = [...new Set(errs)];
    if (!n) u.push('3D 단계 버튼이 하나도 없음');
    if (u.length) bad++;
    console.log(`${u.length ? '✖' : '✓'} ${key}/${pid}:${ci} 「${h}」 단계 ${n}${u.length ? ' · ' + u.slice(0, 3).join(' | ') : ''}`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  }
  console.log(`\n카드 ${list.length - from}장${+from ? ` (전체 ${list.length}장 중 뒤쪽)` : ''} · 문제 ${bad}장`);
  await b.close(); process.exit(bad ? 1 : 0);
})();
