#!/usr/bin/env node
/* 3D 요약 표지(cover.js) 뒤에 까는 흐린 배경 — 랜딩 카드에 쓰는 그곳의 실제 화면을 작게 줄이고 흐리게 함
 *   node tools/cover-bg.js            아직 없는 공략만      node tools/cover-bg.js --all   전부 다시
 *   node tools/cover-bg.js dtex1 uwu  고른 공략만           --port 8898  시험 서버 번호
 * 사진: gh-pages 의 raids.json(img) · 관리자가 바꾼 사진이 있으면 .image-slots.state.json 의 것
 * 결과: assets/cover/bg/<공략 열쇠>.webp (480×270) */
const fs = require('fs'), path = require('path'), http = require('http'), { execSync } = require('child_process'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'assets/cover/bg');
const A = process.argv.slice(2), i = A.indexOf('--port'), PORT = i < 0 ? 8898 : +A.splice(i, 2)[1], ALL = A.includes('--all'), K = A.filter(a => a[0] !== '-');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const show = f => execSync(`git show origin/gh-pages:${f}`, { cwd: ROOT, maxBuffer: 1 << 26 });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).slice(1), f = path.join(ROOT, u); if (!f.startsWith(ROOT)) { r.writeHead(404); return r.end(); }
  let d = null; try { d = fs.statSync(f).isFile() ? fs.readFileSync(f) : null; } catch (e) { if (/^assets\/slots\/[\w.-]+$/.test(u)) try { d = show(u); } catch (x) {} } if (!d) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await new Promise((ok, no) => srv.on('error', no).listen(PORT, '127.0.0.1', ok));
  const R = JSON.parse(show('raids.json')), ST = JSON.parse(show('.image-slots.state.json')), b = await pw.chromium.launch(), p = await b.newPage();
  await p.addInitScript(() => { sessionStorage.setItem('jamkeon.guest', '1'); sessionStorage.setItem('j7', '1'); localStorage.setItem('jamkeon.tour', '{"x":1}'); window.JAM_AUTH_URL = ''; window.JAM_LIVE_URL = ''; });
  await p.goto(`http://127.0.0.1:${PORT}/index.html?a3ddebug`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.JamNotes && window.UWU, null, { timeout: 60000 });
  const M = await p.evaluate(L => (window.JAM_RAIDS = L).map(r => { const s = JamNotes.forRaid(r.id); return s ? [s.key, r.id, r.img] : null; }).filter(Boolean), R), done = new Set(); let n = 0, kb = 0; const bad = [];
  for (const [k, id, img] of M) {
    if (done.has(k) || (K.length && !K.includes(k)) || (!K.length && !ALL && fs.existsSync(path.join(OUT, k + '.webp')))) continue; done.add(k); const s = ST['raid-' + id], src = (s && s.u) || img; if (!src) { bad.push(k); continue; }
    const d = await p.evaluate(async src => { const im = new Image(); im.src = src.replace(/^\.?\//, './'); try { await im.decode(); } catch (e) { return null; } const c = document.createElement('canvas'), W = c.width = 480, H = c.height = 270, x = c.getContext('2d'), z = Math.max(W / im.width, H / im.height) * 1.04; x.filter = 'blur(4.5px)'; x.drawImage(im, (W - im.width * z) / 2, (H - im.height * z) / 2, im.width * z, im.height * z); return c.toDataURL('image/webp', 0.72); }, src);
    if (!d) { bad.push(k); continue; } const B = Buffer.from(d.split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, k + '.webp'), B); n++; kb += B.length / 1024; }
  const idx = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/cover/index.json')))), no = idx.filter(k => !fs.existsSync(path.join(OUT, k + '.webp')));
  console.log(`배경 ${n}개 · ${Math.round(kb)}KB${bad.length ? ' · 사진을 못 읽음 ' + bad.join(' ') : ''}${no.length ? ' · 배경 없는 공략 ' + no.join(' ') : ' · 모든 공략에 배경 있음'}`); await b.close(); srv.close(); process.exit(no.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
