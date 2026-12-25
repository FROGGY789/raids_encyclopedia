// 딥던전 소개 PPT 의 알약 · 단추 · 이름표 글자가 위아래 가운데에 있는지 화면 픽셀로 잼 (80 · 90 · 100 · 125% · 폰)
//   NODE_PATH=$(npm root -g) node tools/dd-deck/pill.js <키> [http://127.0.0.1:8793]
const { chromium } = require('playwright'); const key = process.argv[2] || 'potd', url = process.argv[3] || 'http://127.0.0.1:8793';
const Q = '.d-lb1,.d-tg,.d-ac,.d-bt,.d-wbt,.d-pt,.d-sgn,.d-qa button,.d-no,.d-dn,.d-stn b,.d-it>i';
(async () => { const b = await chromium.launch(); let bad = 0, all = 0;
  for (const [n, w, h, d] of [['80%', 2400, 1250, .8], ['90%', 2133, 1111, .9], ['100%', 1920, 1000, 1], ['125%', 1536, 800, 1.25], ['폰', 390, 844, 2]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, reducedMotion: 'reduce' })).newPage(), D = {}, L = [];
    await p.route('**/blank.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><body></body>' }));
    await p.goto(url + '/blank.html'); await p.addScriptTag({ url: url + '/field-ddeck.js' }); await p.evaluate(k => JamDDeck.open(k, { base: './', nofs: 1 }), key); await p.mouse.move(w * .6, 3);
    const N = await p.evaluate(() => document.querySelector('.jdd')._t.N);
    for (let i = 1; i <= N; i++) {
      const box = await p.evaluate(([i, Q]) => { const t = document.querySelector('.jdd')._t; t.go(i - 1); t.setStep(t.n(i - 1)); return new Promise(r => setTimeout(() => document.fonts.ready.then(() => r([...document.querySelectorAll('.jdd .d-cur :is(' + Q + '),.jdd .d-lnv .d-lbn')].filter(e => e.textContent.trim() && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).map(e => { const m = e.getBoundingClientRect(); return { x: m.x, y: m.y, w: m.width, h: m.height, t: e.textContent.trim().slice(0, 12), c: (e.className || e.parentNode.className).split(' ')[0] }; }))), 90)); }, [i, Q]);
      if (!box.length) continue; const u = (await p.screenshot()).toString('base64');
      const rs = await p.evaluate(async ([u, box, d]) => { const im = new Image(); im.src = 'data:image/png;base64,' + u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
        return box.map(q => { const X0 = Math.round((q.x + q.w * (q.c === 'd-wbt' ? .42 : .2)) * d), W = Math.round(q.w * (q.c === 'd-wbt' ? .45 : .6) * d), Y0 = Math.round((q.y + q.h * .13) * d), H = Math.round(q.h * .74 * d); if (W < 3 || H < 5 || q.y < 0 || (q.y + q.h) * d > c.height) return null;
          const a = g.getImageData(X0, Y0, W, H).data, L = (x, y) => { const o = (y * W + x) * 4; return a[o] * .3 + a[o + 1] * .59 + a[o + 2] * .11; }, v = []; for (let x = 0; x < W; x++) v.push(L(x, 0), L(x, H - 1)); v.sort((m, n) => m - n); const bg = v[v.length >> 1];
          let mx = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mx = Math.max(mx, Math.abs(L(x, y) - bg)); if (mx < 40) return null;
          const row = y => { let m = 0; for (let x = 0; x < W; x++) m = Math.max(m, Math.abs(L(x, y) - bg)); return m / mx; }; let t = 0, z = H - 1; while (t < z && row(t) < .25) t++; while (z > t && row(z) < .25) z--;
          return [Y0 + t + 1 - Math.min(1, row(t)) - q.y * d, (q.y + q.h) * d - (Y0 + z + Math.min(1, row(z))), Math.round(q.h * d)]; }); }, [u, box, d]);
      box.forEach((q, k) => { const r = rs[k]; if (!r) return; const df = r[0] - r[1]; all++; (D[q.c] = D[q.c] || []).push(df); if (Math.abs(df) > 2) L.push(`${i}장 ${q.c} 「${q.t}」 ${df.toFixed(1)}/${r[2]}`); }); }
    const med = a => [...a].sort((x, y) => x - y)[a.length >> 1]; console.log(n, Object.entries(D).map(([k, a]) => `${k} ${med(a).toFixed(1)}(${a.length})`).join(' · ')); console.log('   위−아래 차 2px 넘음(가운데에서 1px 넘게 벗어남):', L.length, [...new Set(L)].slice(0, 14).join(' | ')); bad += L.length; await p.close(); }
  console.log(key, '잰 것', all, '어긋남', bad); await b.close(); })();
