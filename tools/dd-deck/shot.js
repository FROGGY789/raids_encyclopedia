// 딥던전 소개 PPT 를 장마다 찍고 넘침 · 겹침 · 잘린 글을 찾음 (작업 폴더에서 http 서버를 켠 뒤)
//   NODE_PATH=$(npm root -g) node tools/dd-deck/shot.js <키> <저장 폴더> [pc|m|short|tab|land] [장번호,…|a-b] [last|all] [http://127.0.0.1:8793]
const { chromium } = require('playwright'); const fs = require('fs');
const [, , key, out, mode = 'pc', only = '', st = 'last', url = 'http://127.0.0.1:8793'] = process.argv;
const V = { pc: [1920, 1000, 1], m: [390, 844, 2], wide: [1440, 900, 1], short: [360, 640, 2], tab: [820, 1180, 1], land: [844, 390, 2] }[mode];
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: V[0], height: V[1] }, deviceScaleFactor: V[2], reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.route('**/blank.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><body></body>' }));
  await p.goto(url + '/blank.html'); await p.addScriptTag({ url: url + '/field-ddeck.js' });
  await p.evaluate(k => JamDDeck.open(k, { base: './', nofs: 1 }), key);
  await p.mouse.move(V[0] * .6, 4); const N = await p.evaluate(() => document.querySelector('.jdd')._t.N);
  const want = only ? new Set(only.split(',').flatMap(r => { const [a, z] = r.split('-').map(Number); return Array.from({ length: (z || a) - a + 1 }, (x, i) => a + i); })) : null; let bad = 0;
  for (let i = 1; i <= N; i++) { if (want && !want.has(i)) continue;
    const n = await p.evaluate(i => { const t = document.querySelector('.jdd')._t; t.go(i - 1); return t.n(i - 1); }, i);
    for (let s = st === 'all' ? 1 : n; s <= n; s++) {
      await p.evaluate(s => document.querySelector('.jdd')._t.setStep(s), s); await p.waitForTimeout(120);
      await p.evaluate(() => Promise.all([...document.querySelectorAll('.jdd .d-cur img')].map(e => e.complete ? 0 : new Promise(r => { e.onload = e.onerror = r; setTimeout(r, 4000); })))); await p.evaluate(() => document.fonts.ready);
      const o = await p.evaluate(() => { const c = document.querySelector('.jdd .d-ls.d-cur'), R = c.getBoundingClientRect(), sg = c.firstElementChild, k = sg.getBoundingClientRect().width / sg.offsetWidth, out = [];
        const vis = e => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
        c.querySelectorAll('img').forEach(e => { if (!e.naturalWidth) out.push('그림 없음 ' + e.src.split('/').pop()); });
        const T = [...c.querySelectorAll('*')].filter(e => !e.closest('svg') && [...e.childNodes].some(q => q.nodeType === 3 && q.textContent.trim()) && vis(e)).map(e => { const g = document.createRange(); g.selectNodeContents(e); return [e, g.getBoundingClientRect(), e.textContent.trim().slice(0, 14)]; });
        T.forEach(([e, r, t]) => { const mb = e.closest('.d-mbx'); if (mb) { const m = mb.getBoundingClientRect(); if (r.left < m.left || r.right > m.right || r.top < m.top || r.bottom > m.bottom) out.push('지도 밖 ' + t); } if (r.left < R.left + 2 || r.right > R.right - 2 || r.top < R.top || r.bottom > R.bottom + 1) out.push('밖 ' + t);
          const q = e.closest('.d-lb1,.d-bt,.d-pt,.d-it,.d-cd,.d-ac,.d-tg,.d-fl,.d-dt,.d-qq,.d-qa button,.d-td button,.d-say p,.d-mft,.d-its,.d-hh,.d-stn b,.d-bx'); if (q) { const m = q.getBoundingClientRect(); if (r.left < m.left - 1 || r.right > m.right + 1 || r.top < m.top - 3 || r.bottom > m.bottom + 3) out.push('칸 넘침 ' + t); }
          if (e.matches('.d-nw,.d-nw *') && r.height > parseFloat(getComputedStyle(e).fontSize) * k * 2.1) out.push('두 줄 ' + t); if (parseFloat(getComputedStyle(e).fontSize) * k < 10.5) out.push('작은 글 ' + t); });
        for (let a = 0; a < T.length; a++) for (let d = a + 1; d < T.length; d++) { const [x, m, u] = T[a], [y, q, w] = T[d]; if (x.contains(y) || y.contains(x)) continue; if (Math.min(m.right, q.right) - Math.max(m.left, q.left) > 3 && Math.min(m.bottom, q.bottom) - Math.max(m.top, q.top) > 7 * k + 1) out.push('겹침 ' + u + ' × ' + w); }
        T.forEach(([e, r, t]) => { const u = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (u && !u.closest('.d-edge') && u !== e && !e.contains(u) && !u.contains(e) && !u.closest('svg')) out.push('가림 ' + t + ' ← ' + (u.className && u.className.baseVal === undefined ? u.className : u.tagName)); });
        // 카드 안에서 글과 그림이 겹치는지 · 카드 밖으로 나간 그림
        c.querySelectorAll('.d-cd,.d-fl,.d-dt').forEach(q => { const m = q.getBoundingClientRect(); [...q.querySelectorAll('img,svg,.d-tx')].forEach(e => { const r = e.closest('.d-cim') ? e.closest('.d-cim').getBoundingClientRect() : e.getBoundingClientRect(); if (r.top < m.top - 3 || r.bottom > m.bottom + 3) out.push('카드 넘침 ' + (e.src || e.className.baseVal || e.textContent).slice(-14)); }); });
        return [...new Set(out)]; });
      if (o.length) { bad += o.length; console.log(mode, i + '/' + s, o.join(' | ')); }
      await p.screenshot({ path: `${out}/${mode}-${String(i).padStart(2, '0')}${st === 'all' ? '-' + s : ''}.png` });
    } }
  console.log(key, mode, 'N=' + N, '문제', bad, '· 콘솔 오류', errs.length, [...new Set(errs)].slice(0, 4)); await b.close();
})();
