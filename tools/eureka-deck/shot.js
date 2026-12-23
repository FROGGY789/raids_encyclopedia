// 에우레카 강의 54장을 찍고 넘침 · 겹침 · 잘린 글을 찾음 (작업 폴더에서 http 서버를 켠 뒤)
//   NODE_PATH=$(npm root -g) node tools/eureka-deck/shot.js <저장 폴더> [pc|m|wide|short] [장번호,…|a-b] [last|all] [http://127.0.0.1:8774]
const { chromium } = require('playwright'); const fs = require('fs');
const [, , out, mode = 'pc', only = '', st = 'last', url = 'http://127.0.0.1:8774'] = process.argv;
const V = { pc: [1920, 1080, 1], m: [390, 844, 2], wide: [1440, 900, 1], short: [360, 640, 2], tab: [820, 1180, 1], land: [844, 390, 2] }[mode];
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: V[0], height: V[1] }, deviceScaleFactor: V[2], reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.route('**/blank.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><body></body>' }));
  await p.goto(url + '/blank.html'); await p.addScriptTag({ url: url + '/field-eudeck.js' });
  await p.evaluate(() => { const H = 175000, etH = ms => Math.floor(ms / H) % 24; JamEuDeck.open({ base: './', nofs: 1, wx: { at: ms => ['폭풍', '맑음', '폭우', '눈'][Math.floor(ms / 1400000) % 4], etH, etM: ms => Math.floor(ms % H / H * 60), isNight: ms => etH(ms) >= 19 || etH(ms) < 6 } }); });
  await p.mouse.move(V[0] * .6, 4); const N = await p.evaluate(() => document.querySelector('.jeu')._t.N);
  const want = only ? new Set(only.split(',').flatMap(r => { const [a, z] = r.split('-').map(Number); return Array.from({ length: (z || a) - a + 1 }, (x, i) => a + i); })) : null; let bad = 0;
  for (let i = 1; i <= N; i++) { if (want && !want.has(i)) continue;
    const n = await p.evaluate(i => { const t = document.querySelector('.jeu')._t; t.go(i - 1); return t.n(i - 1); }, i);
    for (let s = st === 'all' ? 1 : n; s <= n; s++) {
      await p.evaluate(s => document.querySelector('.jeu')._t.setStep(s), s); await p.waitForTimeout(140);
      await p.evaluate(() => Promise.all([...document.querySelectorAll('.jeu .cur img')].map(e => e.complete ? 0 : new Promise(r => { e.onload = e.onerror = r; setTimeout(r, 4000); })))); await p.evaluate(() => document.fonts.ready);
      const o = await p.evaluate(() => { const c = document.querySelector('.jeu .ls.cur'), R = c.getBoundingClientRect(), sg = c.firstElementChild, k = sg.getBoundingClientRect().width / sg.offsetWidth, out = [];
        const vis = e => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
        c.querySelectorAll('img').forEach(e => { if (!e.naturalWidth) out.push('그림 없음 ' + e.src.split('/').pop()); });
        const T = [...c.querySelectorAll('*')].filter(e => !e.closest('svg') && [...e.childNodes].some(q => q.nodeType === 3 && q.textContent.trim()) && vis(e)).map(e => { const g = document.createRange(); g.selectNodeContents(e); return [e, g.getBoundingClientRect(), e.textContent.trim().slice(0, 14)]; });
        T.forEach(([e, r, t]) => { if (e.closest('.mbx')) { const m = e.closest('.mbx').getBoundingClientRect(); if (r.left < m.left || r.right > m.right || r.top < m.top || r.bottom > m.bottom) out.push('지도 밖 ' + t); } if (r.left < R.left + 2 || r.right > R.right - 2 || r.top < R.top || r.bottom > R.bottom + 1) out.push('밖 ' + t);
          const q = e.closest('.lb1,.bt,.pt,.it,.cd,.hkb,.gf,.tip,.nb>div,.jbs,.say p,.elv,.ms4 button,.wa,.wpn li,.sl7 li,.bxx,.wx>div,.z4>div,.nb button,.wtb button,.mb,.np,.sh,.wp,.dtx,.mft,.mph b,.its,.hh'); if (q) { const m = q.getBoundingClientRect(); if (r.left < m.left - 1 || r.right > m.right + 1 || r.top < m.top - 3 || r.bottom > m.bottom + 3) out.push('칸 넘침 ' + t); }
          if (e.matches('.nw,.nw *') && r.height > parseFloat(getComputedStyle(e).fontSize) * k * 2.1) out.push('두 줄 ' + t); if (parseFloat(getComputedStyle(e).fontSize) * k < 10.5) out.push('작은 글 ' + t); });
        for (let a = 0; a < T.length; a++) for (let d = a + 1; d < T.length; d++) { const [x, m, u] = T[a], [y, q, w] = T[d]; if (x.contains(y) || y.contains(x)) continue; if (Math.min(m.right, q.right) - Math.max(m.left, q.left) > 3 && Math.min(m.bottom, q.bottom) - Math.max(m.top, q.top) > 7 * k + 1) out.push('겹침 ' + u + ' × ' + w); }
        // 글이 이름표 · 제목 · 글 띠에 가려지는지
        T.forEach(([e, r, t]) => { const u = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (u && !u.closest('.edge') && u !== e && !e.contains(u) && !u.contains(e) && !u.closest('svg')) out.push('가림 ' + t + ' ← ' + (u.className && u.className.baseVal === undefined ? u.className : u.tagName)); });
        return [...new Set(out)]; });
      if (o.length) { bad += o.length; console.log(mode, i + '/' + s, o.join(' | ')); }
      await p.screenshot({ path: `${out}/${mode}-${String(i).padStart(2, '0')}${st === 'all' ? '-' + s : ''}.png` });
    } }
  console.log(mode, '문제', bad, '· 콘솔 오류', errs.length, [...new Set(errs)].slice(0, 4)); await b.close();
})();
