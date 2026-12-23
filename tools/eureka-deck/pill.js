// 강의 속 알약 · 단추 · 이름표 글자가 위아래 가운데에 있는지 화면 픽셀로 잼 (80 · 90 · 100 · 125% · 폰)
//   NODE_PATH=$(npm root -g) node tools/eureka-deck/pill.js [http://127.0.0.1:8774]
const { chromium } = require('playwright'); const url = process.argv[2] || 'http://127.0.0.1:8774';
const Q = '.lb1,.bt,.pt,.wtb button,.nb button,.pick,.no,.dn,.hb b,.pw .pe,.mph b,.it>i,.pt em,.np b,.pb b,.elv span,.elv b,.cn i,.lbn,.wi b,.sh .s1';
(async () => { const b = await chromium.launch(); let bad = 0, all = 0;
  for (const [n, w, h, d] of [['80%', 2400, 1350, .8], ['90%', 2133, 1200, .9], ['100%', 1920, 1080, 1], ['125%', 1536, 864, 1.25], ['폰', 390, 844, 2]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, reducedMotion: 'reduce' })).newPage(), D = {}, L = [];
    await p.route('**/blank.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><body></body>' }));
    await p.goto(url + '/blank.html'); await p.addScriptTag({ url: url + '/field-eudeck.js' }); await p.evaluate(() => JamEuDeck.open({ base: './', nofs: 1 })); await p.mouse.move(w * .6, 3);
    for (const i of [2, 3, 4, 7, 12, 17, 18, 19, 21, 24, 26, 32, 33, 35, 36, 42, 45, 49]) {
      const box = await p.evaluate(([i, Q]) => { const t = document.querySelector('.jeu')._t; t.go(i - 1); t.setStep(t.n(i - 1)); return new Promise(r => setTimeout(() => document.fonts.ready.then(() => { const R = [...document.querySelectorAll('.jeu .cur :is(' + Q + '),.jeu .lnv .lbn')].filter(e => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('.mph')).map(e => { const m = e.getBoundingClientRect(); return { x: m.x, y: m.y, w: m.width, h: m.height, t: e.textContent.trim().slice(0, 12), c: e.className.split(' ')[0] || e.parentNode.className.split(' ')[0] }; }); r(R); }), 120)); }, [i, Q]);
      const u = (await p.screenshot()).toString('base64');
      const rs = await p.evaluate(async ([u, box, d]) => { const im = new Image(); im.src = 'data:image/png;base64,' + u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
        return box.map(q => { const X0 = Math.round((q.x + q.w * .24) * d), W = Math.round(q.w * .52 * d), Y0 = Math.round((q.y + q.h * .13) * d), H = Math.round(q.h * .74 * d); if (W < 3 || H < 5 || q.y < 0 || (q.y + q.h) * d > c.height) return null;
          const a = g.getImageData(X0, Y0, W, H).data, L = (x, y) => { const o = (y * W + x) * 4; return a[o] * .3 + a[o + 1] * .59 + a[o + 2] * .11; }, v = []; for (let x = 0; x < W; x++) v.push(L(x, 0), L(x, H - 1)); v.sort((m, n) => m - n); const bg = v[v.length >> 1];
          let mx = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mx = Math.max(mx, Math.abs(L(x, y) - bg)); if (mx < 40) return null;
          // 가장자리 흐린 줄은 진하기만큼만 셈 · 칸은 소수 자리까지 계산
          const row = y => { let m = 0; for (let x = 0; x < W; x++) m = Math.max(m, Math.abs(L(x, y) - bg)); return m / mx; }; let t = 0, z = H - 1; while (t < z && row(t) < .25) t++; while (z > t && row(z) < .25) z--;
          return [Y0 + t + 1 - Math.min(1, row(t)) - q.y * d, (q.y + q.h) * d - (Y0 + z + Math.min(1, row(z))), Math.round(q.h * d)]; }); }, [u, box, d]);
      for (let k = 0; k < box.length; k++) { const q = box[k], r = rs[k];
        if (!r) continue; const df = r[0] - r[1]; all++; (D[q.c] = D[q.c] || []).push(df); if (Math.abs(df) > 2) L.push(`${i}장 ${q.c} 「${q.t}」 ${df.toFixed(1)}/${r[2]}`); } }
    const med = a => [...a].sort((x, y) => x - y)[a.length >> 1]; console.log(n, Object.entries(D).map(([k, a]) => `${k} ${med(a).toFixed(1)}(${a.length})`).join(' · ')); console.log('   위−아래 여백 차 2px 넘음(가운데에서 1px 넘게 벗어남):', L.length, [...new Set(L)].slice(0, 14).join(' | ')); bad += L.length; await p.close(); }
  console.log('잰 것', all, '어긋남', bad); await b.close(); })();
