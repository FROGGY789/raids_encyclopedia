#!/usr/bin/env node
/* 3D 요약 표지(cover.js) 그림 만들기 — 공략 카드의 3D 를 그대로 찍음 (새로 그리지 않음)
 *   node tools/cover-build.js                바뀐 공략 · 새 공략만 (중간에 끊겨도 다시 돌리면 이어서)
 *   node tools/cover-build.js dtex1 uwu      고른 공략만
 *   node tools/cover-build.js --all          전부 다시 (엔진 · 보스 모델을 크게 고쳤을 때)
 *   node tools/cover-build.js --check        만들지 않고 빠진 것 · 바뀐 것만 알려 줌 (있으면 끝 코드 1)
 *   --max 40  이번에 40개까지만      --port 8899  시험 서버 번호
 * 결과: assets/cover/<열쇠>.webp(띠: 기믹마다 한 칸) · <열쇠>-p.webp(첫 장면) · index.json
 *   index.json = { 열쇠: [페이즈별 기믹 수, 내용 표시, 첫 장면의 자리(0~1), 기믹마다 켜지는 글 줄(36진수 한 글자씩)] }
 * 내용 표시는 카드의 3D 자료 · 페이즈 색 · 아래 LOOK 으로 정함 → 셋 중 하나가 바뀐 공략만 다시 찍음
 * playwright 와 인터넷(3D 엔진 받기)이 필요 */
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto'), { execSync } = require('child_process');
const LOOK = 4; // 카메라 · 빛 · 크기를 바꾸면 하나 올림
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'assets/cover'), IDX = path.join(OUT, 'index.json');
const A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i < 0 ? null : A.splice(i, 2)[1]; }, MAX = +(opt('--max') || 1e9), PORT = +(opt('--port') || 8899), ALL = A.includes('--all'), CHECK = A.includes('--check'), ONLY = A.filter(x => !x.startsWith('--'));
let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await new Promise((ok, no) => srv.on('error', no).listen(PORT, '127.0.0.1', ok));
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let p = null;
  const fresh = async () => { if (p) await p.close(); p = await b.newPage({ viewport: { width: 900, height: 600 } }); p.setDefaultTimeout(0);
    await p.addInitScript(() => { sessionStorage.setItem('jamkeon.guest', '1'); sessionStorage.setItem('j7', '1'); localStorage.setItem('jamkeon.tour', '{"x":1}'); window.JAM_AUTH_URL = ''; });
    await p.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.JamLater, null, { timeout: 60000 }); await p.evaluate(() => JamLater.root()); await p.waitForFunction(() => JamLater.done && window.JamNotes && window.UWU && window.Arena3D && window.JamMit, null, { timeout: 60000 });
    await p.addScriptTag({ url: './cover.js' });
    await p.evaluate(() => { // 찍는 쪽 (사이트에는 안 실림)
      const { load, clip, world, TW, TH, COLS, AR } = JamCover._k; let W = null; const HOLD = []; // 다 찍은 장면은 조금 뒤에 버림: 바로 버리면 셰이더를 매번 새로 만들어 10배 느림
      const shot = (n, c, q, w, h) => { W.sc.add(c.group); c.seek(q); c.S.settle(); c.S.tick(1, 1 / 60); c.group.children.forEach(o => { if (o.isMesh && ((o.geometry.type === 'CylinderGeometry' && o.material.blending === 2) || (o.geometry.type === 'CircleGeometry' && o.material.color.getHex() === 0x1a1210))) o.visible = false; }); /* 떨어지는 순간의 섬광 기둥 · 패인 자국은 멈춘 그림에서 하얗고 까만 덩어리로 보여서 뺌 */ W.aim(n, q, c.fit); W.rn.setPixelRatio(1); W.rn.setSize(w, h, false); W.rn.render(W.sc, W.cam); W.sc.remove(c.group); return W.rn.domElement; };
      window.__sig = k => { const D = load(JamNotes.bySet(k)); return JSON.stringify(D.P.map(x => [x.id, x.color, x.cards.map(c => [c.d, c.steps.length])])); };
      window.__make = async k => { const L = await Arena3D.libs(), D = load(JamNotes.bySet(k)), K = D.k, M = D.L.length; W = W || world(L.T, document.createElement('canvas'), true);
        const sh = document.createElement('canvas'); sh.width = COLS * TW; sh.height = Math.ceil(M * K / COLS) * TH; const x = sh.getContext('2d'); x.imageSmoothingQuality = 'high'; let ps, p0, li = '';
        for (let n = 0; n < M; n++) { const { p, c } = D.L[n], C = await clip(c, p.color, n), pk = C.peak(!n);
          if (!n) { p0 = Math.round(pk * 1000) / 1000; const o = document.createElement('canvas'); o.width = 1152; o.height = 648; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(shot(0, C, p0, 1728, 972), 0, 0, 1152, 648); ps = o.toDataURL('image/webp', 0.55); li = C.line().toString(36).slice(-1); }
          for (let j = 0; j < K; j++) { const i = n * K + j, X = i % COLS * TW, Y = Math.floor(i / COLS) * TH, q = K > 1 ? (j + 0.5) / K : pk; x.fillStyle = p.color; x.fillRect(X, Y, TW, TH); x.drawImage(shot(n, C, q, TW * 2, TH * 2), X, Y, TW, TH); if (n && j === K >> 1) li += Math.min(35, C.line()).toString(36); }
          HOLD.push(C); if (HOLD.length > 6) HOLD.shift().dispose(); }
        return { ps, sh: sh.toDataURL('image/webp', 0.52), at: p0, li, sig: D.sig, n: M }; }; }); };
  await fresh();
  const read = () => { try { return JSON.parse(fs.readFileSync(IDX, 'utf8')); } catch (e) { return {}; } }; const I = read();
  const save = () => fs.writeFileSync(IDX, '{\n' + Object.keys(I).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(I[k])).join(',\n') + '\n}\n');
  const keys = await p.evaluate(() => [...new Set((window.JAM_RAIDS || []).map(r => { const s = JamNotes.forRaid(r.id); return s && s.key; }).filter(Boolean))]);
  if (keys.length < Object.keys(I).length * 0.9) { console.error(`✖ 공략을 ${keys.length}개만 읽음 (목록 ${Object.keys(I).length}개) → 덜 받은 것으로 보고 아무것도 바꾸지 않음. 다시 돌리세요.`); await b.close(); srv.close(); process.exit(2); }
  let made = 0, same = 0, left = 0, bytes = 0; const bad = [], T0 = Date.now();
  for (const k of ONLY.length ? ONLY : keys) {
    if (!keys.includes(k)) { bad.push(k + ': 없는 열쇠'); continue; }
    const rev = crypto.createHash('sha1').update(LOOK + await p.evaluate(k => __sig(k), k)).digest('hex').slice(0, 6), F = path.join(OUT, k + '.webp'), FP = path.join(OUT, k + '-p.webp');
    if (!ALL && !(ONLY.length && !CHECK) && I[k] && I[k][1] === rev && fs.existsSync(F) && fs.existsSync(FP)) { same++; continue; }
    if (CHECK || made >= MAX) { left++; if (CHECK) console.log((I[k] ? '바뀜 ' : '없음 ') + k); continue; }
    try { const t = Date.now(), r = await p.evaluate(k => __make(k), k), w = (f, u) => { const d = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(f, d); return d.length; };
      const s = w(F, r.sh) + w(FP, r.ps); I[k] = [r.sig, rev, r.at, r.li]; save(); made++; bytes += s; console.log(`${made} ${k} 기믹 ${r.n} · ${Math.round(s / 1024)}KB · ${((Date.now() - t) / 1000).toFixed(1)}초`);
    } catch (e) { bad.push(k + ': ' + e.message.split('\n')[0].slice(0, 160)); console.log('✖ ' + bad[bad.length - 1]); await fresh(); }
    if (made && made % 40 === 0) await fresh(); // 오래 켜 두면 느려져서 가끔 새로 엶
  }
  for (const k of Object.keys(I)) if (!keys.includes(k)) { delete I[k]; ['', '-p'].forEach(s => fs.rmSync(path.join(OUT, k + s + '.webp'), { force: true })); if (!CHECK) save(); console.log('치움 ' + k); }
  const sum = fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0);
  console.log(`새로 ${made} · 그대로 ${same} · 남은 것 ${left} · 문제 ${bad.length} · 공략 ${keys.length}개 · 합계 ${(sum / 1048576).toFixed(1)}MB · ${Math.round((Date.now() - T0) / 1000)}초`); bad.forEach(x => console.log('  ' + x));
  await b.close(); srv.close(); process.exit(bad.length || (CHECK && left) ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
