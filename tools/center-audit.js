// 태그 · 알약 · 버튼 글씨 가운데 맞춤 점검 — 화면을 실제로 찍어서 글자 잉크의 위/아래(가운데 정렬이면 좌/우) 여백을 잼
// 사용: (저장소에서) python3 -m http.server 8765 를 띄운 뒤
//   node tools/center-audit.js [화면이름…] [--px 1.5] [--out 폴더]
//   화면이름: hub notes market gath tmap auth (생략하면 전부)
// 결과: 어긋난 요소 목록(화면 · 탭 · 선택자 · 글자 · 위/아래 · 좌/우 여백, CSS px) · --out 폴더에 표시한 사진
// 판정: 위아래 차이 > --px(기본 1.5) 또는 가운데 정렬인데 좌우 차이 > 2 → ✖
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : null; };
const PX = +(opt('--px') || 1.5), OUT = opt('--out'), ZOOM = +(opt('--zoom') || 0), BASE = 'http://127.0.0.1:8765/'; // --zoom 0.8 = 브라우저 배율 80% (화면 점 1개 = 1.25px 이라 그만큼 오차)
const WANT = argv.length ? argv : ['hub', 'notes', 'market', 'gath', 'tmap', 'auth'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (OUT) fs.mkdirSync(OUT, { recursive: true });

// 화면 안에서 「글자가 든 작은 상자」 후보를 찾음
const FIND = () => {
  const out = [], vw = innerWidth, vh = innerHeight;
  const bgOf = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; const m = c.match(/[\d.]+/g); if (m && (m.length < 4 || +m[3] > 0.5)) return c; } return 'rgb(255,255,255)'; };
  const sel = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 3).map(c => '.' + c).join('');
  document.querySelectorAll('button,span,a,b,em,small,label,kbd,i,div,strong,mark').forEach(e => {
    const r = e.getBoundingClientRect(); if (r.width < 14 || r.height < 14 || r.height > 46 || r.width > 340) return;
    if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity < 0.5 || cs.display === 'none') return;
    const t = (e.innerText || '').trim(); if (!t || t.length > 34 || /\n/.test(t)) return;
    if (e.querySelector('img,svg,canvas,video,input,textarea,select')) return;
    // 다른 것에 가려졌거나(맨 위가 아님) 부모 overflow 에 잘린 것은 넘어감
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!top || !(top === e || e.contains(top) || top.contains(e))) return;
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const ac = getComputedStyle(a); if (/(hidden|auto|scroll|clip)/.test(ac.overflow + ac.overflowX + ac.overflowY)) { const q = a.getBoundingClientRect(); if (r.left < q.left - 0.5 || r.right > q.right + 0.5 || r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5) return; } }
    if (e.scrollWidth > e.clientWidth + 1 || cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth) return;
    const m = cs.backgroundColor.match(/[\d.]+/g), hasBg = m && (m.length < 4 || +m[3] > 0.08) && cs.backgroundColor !== bgOf(e.parentElement || e);
    const hasBd = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    if (!(hasBg || hasBd) || rad < 3) return;
    // 안쪽에 또 상자가 있으면 바깥은 넘어감 (안쪽을 잼)
    if ([...e.querySelectorAll('*')].some(k => { const c2 = getComputedStyle(k), m2 = c2.backgroundColor.match(/[\d.]+/g); return (m2 && (m2.length < 4 || +m2[3] > 0.08) && k.getBoundingClientRect().height > r.height * 0.6) || parseFloat(c2.borderTopWidth) > 0; })) return;
    const center = cs.textAlign === 'center' || /center/.test(cs.justifyContent) || e.tagName === 'BUTTON';
    out.push({ sel: sel(e), t: t.slice(0, 20), x: r.left, y: r.top, w: r.width, h: r.height, col: cs.color, bw: parseFloat(cs.borderTopWidth) || 0, center });
  });
  return out.slice(0, 500);
};
// 스크린샷에서 각 상자 안의 글자색 잉크 범위를 잼 (테두리 1~2px 은 뺌)
const MEASURE = async ([b64, boxes, dpr]) => {
  const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const D = g.getImageData(0, 0, c.width, c.height).data, W = c.width;
  return boxes.map(b => {
    const m = (b.col.match(/[\d.]+/g) || [0, 0, 0]).map(Number), T = m.slice(0, 3);
    const pad = Math.ceil((b.bw + 1) * dpr), x0 = Math.round(b.x * dpr) + pad, y0 = Math.round(b.y * dpr) + pad, x1 = Math.round((b.x + b.w) * dpr) - pad, y1 = Math.round((b.y + b.h) * dpr) - pad;
    if (x1 - x0 < 4 || y1 - y0 < 4 || x0 < 0 || y0 < 0 || x1 > W || y1 > c.height) return null;
    // 배경 = 안쪽 테두리 고리 픽셀의 가장 흔한 색 · 잉크 = 배경과 많이 다른 픽셀(이모지 포함)
    const hist = new Map(), key = i => (D[i] >> 3) + ',' + (D[i + 1] >> 3) + ',' + (D[i + 2] >> 3);
    for (let x = x0; x < x1; x++) for (const y of [y0, y1 - 1]) { const i = (y * W + x) * 4, k = key(i); hist.set(k, (hist.get(k) || 0) + 1); }
    for (let y = y0; y < y1; y++) for (const x of [x0, x1 - 1]) { const i = (y * W + x) * 4, k = key(i); hist.set(k, (hist.get(k) || 0) + 1); }
    const bk = [...hist.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(v => v * 8 + 4);
    // 바깥 색(둥근 모서리에 비치는 부모 배경)도 잉크에서 뺌
    const oy = Math.round((b.y + b.h / 2) * dpr), ox = Math.max(0, Math.round(b.x * dpr) - 3), oi = (oy * W + ox) * 4, ob = [D[oi], D[oi + 1], D[oi + 2]];
    const thr = Math.max(60, (Math.abs(T[0] - bk[0]) + Math.abs(T[1] - bk[1]) + Math.abs(T[2] - bk[2])) * 0.45);
    let top = -1, bot = -1, lf = 1e9, rt = -1, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (Math.abs(D[i] - bk[0]) + Math.abs(D[i + 1] - bk[1]) + Math.abs(D[i + 2] - bk[2]) > thr && Math.abs(D[i] - ob[0]) + Math.abs(D[i + 1] - ob[1]) + Math.abs(D[i + 2] - ob[2]) > 40) { if (top < 0) top = y; bot = y; if (x < lf) lf = x; if (x > rt) rt = x; n++; } }
    if (top < 0 || n < 6) return null;
    const up = (top - y0 + pad) / dpr, dn = (y1 - 1 - bot + pad) / dpr, l = (lf - x0 + pad) / dpr, r = (x1 - 1 - rt + pad) / dpr;
    return { up: +up.toFixed(1), dn: +dn.toFixed(1), l: +l.toFixed(1), r: +r.toFixed(1) };
  });
};

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(ZOOM ? { viewport: { width: Math.round(1300 / ZOOM), height: Math.round(900 / ZOOM) }, deviceScaleFactor: ZOOM } : { viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2 });
  await ctx.route(u => /workers\.dev/.test(u.hostname), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { window.JAM_AUTH_URL = ''; sessionStorage.setItem('jamkeon.guest', '1'); sessionStorage.setItem('j7', '1'); localStorage.setItem('jamkeon.guest', '1'); document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.jgate{display:none!important}'; document.head.appendChild(s); }); localStorage.setItem('jamkeon.motion', 'off'); localStorage.setItem('jamkeon.mkt.tourSeen', '1'); } catch (e) {} });
  const bad = new Map(); let measured = 0, shotN = 0;
  const audit = async (screen, tab) => {
    await p.evaluate(() => document.fonts && document.fonts.ready); await sleep(500);
    const boxes = await p.evaluate(FIND); if (!boxes.length) return;
    const buf = await p.screenshot();
    const res = await p.evaluate(MEASURE, [buf.toString('base64'), boxes, 2]);
    const hits = [];
    boxes.forEach((bx, i) => { const r = res[i]; if (!r) return; measured++;
      const emo = /\p{Extended_Pictographic}/u.test(bx.t); // 이모지는 글꼴 자체 여백이 커서 좌우는 안 보고 위아래만 0.5px 너그럽게
      const dv = Math.abs(r.up - r.dn), dh = Math.abs(r.l - r.r), off = dv > PX + (emo ? .5 : 0) || (!emo && bx.center && dh > 2 && bx.w < 200);
      if (!off) return; const k = bx.sel + '|' + bx.t.replace(/\d+/g, '#');
      if (!bad.has(k)) { bad.set(k, { screen, tab, sel: bx.sel, t: bx.t, ...r, dv: +dv.toFixed(1), dh: +dh.toFixed(1), n: 0, box: bx }); }
      bad.get(k).n++; hits.push(bx); });
    if (OUT) for (const x of bad.values()) if (x.box && !x.crop) { x.crop = path.join(OUT, 'crop-' + String(bad.size).padStart(3, '0') + '-' + [...bad.values()].indexOf(x) + '.png'); try { await p.screenshot({ path: x.crop, clip: { x: Math.max(0, x.box.x - 6), y: Math.max(0, x.box.y - 6), width: x.box.w + 12, height: x.box.h + 12 } }); } catch (e) { x.crop = ''; } }
    if (OUT && hits.length) { await p.evaluate(hs => { hs.forEach(h => { const d = document.createElement('div'); d.className = '__ca'; d.style.cssText = `position:fixed;left:${h.x - 2}px;top:${h.y - 2}px;width:${h.w + 4}px;height:${h.h + 4}px;outline:2px solid #f0f;z-index:2147483647;pointer-events:none`; document.body.appendChild(d); }); }, hits);
      await p.screenshot({ path: path.join(OUT, `${String(++shotN).padStart(2, '0')}-${screen}-${(tab || '').replace(/[^\w가-힣]+/g, '_').slice(0, 20)}.png`) }); await p.evaluate(() => document.querySelectorAll('.__ca').forEach(x => x.remove())); }
  };
  // 탭처럼 생긴 버튼을 하나씩 눌러 가며 점검
  const tabs = async (screen, scope) => {
    await audit(screen, '');
    const list = await p.evaluate(sc => { const root = sc ? document.querySelector(sc) : document; if (!root) return [];
      return [...root.querySelectorAll('[role=tablist] button,[role=tab],.seg button,.seg [data-k],.tabs button')].filter(x => x.offsetParent).map((x, i) => (x.innerText || '').trim().slice(0, 16)); }, scope);
    for (let i = 0; i < list.length && i < 14; i++) {
      await p.evaluate(([sc, i]) => { const root = sc ? document.querySelector(sc) : document; const bs = [...root.querySelectorAll('[role=tablist] button,[role=tab],.seg button,.seg [data-k],.tabs button')].filter(x => x.offsetParent); if (bs[i]) bs[i].click(); }, [scope, i]);
      await sleep(1500); await audit(screen, list[i]);
    }
  };
  const shut = () => p.evaluate(() => { [...document.querySelectorAll('button')].filter(x => /다음에 할게요|닫기/.test(x.innerText || x.title || '') && x.offsetParent).forEach(x => x.click()); document.querySelectorAll('.mt-ov,.mt-wel').forEach(x => x.remove()); });
  const open = async go => { await p.goto(BASE + 'index.html'); await sleep(1800); await p.evaluate(() => { document.querySelectorAll('.jauth').forEach(e => e.remove()); }); if (go) { await p.evaluate(g => { const c = document.querySelector(`.jh-card[data-go="${g}"]`); if (c) c.click(); }, go); await sleep(3500); await shut(); await sleep(500); } };
  const cards = await (async () => { await open(); return p.evaluate(() => [...document.querySelectorAll('.jh-card[data-go]')].map(c => c.dataset.go)); })();
  console.log('대문 카드:', cards.join(' '));
  for (const s of WANT) {
    const m0 = measured;
    try {
      if (s === 'hub') { await open(); await audit('hub', ''); continue; }
      if (s === 'auth') { await p.goto(BASE + 'index.html'); await sleep(2500); await audit('auth', '대문'); continue; }
      const go = cards.find(c => c === s || c.startsWith(s)) || s;
      await open(go);
      await tabs(s, null);
    } catch (e) { console.error('화면', s, e.message); }
    console.log(`· ${s}: 상자 ${measured - m0}개`);
  }
  const L = [...bad.values()].sort((a, b) => Math.max(b.dv, b.dh) - Math.max(a.dv, a.dh));
  L.forEach(x => console.log(`✖ ${x.screen}${x.tab ? '/' + x.tab : ''}  ${x.sel}  「${x.t}」  위 ${x.up} 아래 ${x.dn}  좌 ${x.l} 우 ${x.r}${x.n > 1 ? `  (${x.n}곳)` : ''}${x.crop ? '  ' + path.basename(x.crop) : ''}`));
  console.log(`\n잰 상자 ${measured}개 · 어긋남 ${L.length}종 · 화면 오류 ${errs.length}${errs.length ? ' · ' + [...new Set(errs)].slice(0, 2).join(' | ') : ''}`);
  if (process.argv.includes('--json')) fs.writeFileSync(path.join(OUT || require('os').tmpdir(), 'center-audit.json'), JSON.stringify(L, null, 1));
  await b.close();
})();
