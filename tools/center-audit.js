// 태그 · 알약 · 버튼 글씨 가운데 맞춤 점검 — 화면을 실제로 찍어서 글자 잉크의 위/아래(가운데 정렬이면 좌/우) 여백을 화면 점 단위로 잼
// 사용: (저장소에서) python3 -m http.server 8765 를 띄운 뒤
//   node tools/center-audit.js [화면이름…] [--port 8765] [--max 초] [--out 폴더] [--all]
//   화면이름: (gath:ocean 처럼 「게시판:탭」도 됨) hub notes review market gath craft ach book mob sub quest gear field hw find tmap auth admin album (생략하면 전부)
//   게시판마다 탭 · 펼침 · 창을 스스로 눌러 보며, 한 상태마다 배율 1 · 0.8 · 0.9 · 1.25 에서 같이 잼 (폰은 --sc ph 로 따로)
//   --max 화면마다 눌러 보는 시간(기본 240초) · --sc 배율을 골라서(예: 1,0.8,ph) · --all 맞는 것까지 전부 적음 · --hash 열 때 주소 뒤에 붙일 것
// 잉크 = 「글자 보임」과 「글자 투명」 두 장의 차이 → 그림 · 배경 무늬 · 그라데이션에 안 속음. 한글 · 숫자 · 대문자만 봄 (쉼표 · g y p 꼬리 · 이모지 뺌)
// 판정: 위−아래가 한 배율이라도 화면 점 2개 이상 → ✖ · 1 과 0.8 에서 같은 쪽으로 1개씩(늘 치우침) → △ · 가운데 정렬인데 좌우가 2개 이상 → ↔
//   줄(가로로 나란한 글씨)의 가운데 높이가 서로 2개 이상 다르면 → ≠
const path = require('path'), fs = require('fs'), pw = require('playwright');
const { PNG } = require(path.join(require.resolve('playwright'), '../../playwright-core/lib/utilsBundle'));
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : null; }, flag = k => { const i = argv.indexOf(k); return i >= 0 && !!argv.splice(i, 1); };
const PORT = +(opt('--port') || 8765), MAX = +(opt('--max') || 240), OUT = opt('--out'), ALL = flag('--all'), HASH = opt('--hash') || '', BASE = `http://127.0.0.1:${PORT}/`;
// 배율은 html{zoom} 으로 — 브라우저 배율과 똑같이 「확대한 글씨 크기」로 줄 높이를 반올림함 (deviceScaleFactor 흉내는 100% 때 반올림을 그대로 늘려서 실제와 1px 넘게 다름)
// 폰은 --sc ph 로 따로 돌림 (진짜 2배 화면으로 브라우저를 띄움)
const SC = { 1: [1800, 1500, 1], .8: [1800, 1500, .8], .9: [1800, 1500, .9], 1.25: [1800, 1500, 1.25], ph: [390, 1400, 2, true] };
const CFG = (opt('--sc') || '1,0.8,0.9,1.25').split(',').map(k => [k, SC[k] || SC[+k]]).filter(x => x[1]);
const PH = CFG[0][0] === 'ph';
const WANT = argv.length ? argv : ['hub', 'notes', 'review', 'market', 'gath', 'craft', 'ach', 'book', 'mob', 'sub', 'quest', 'gear', 'field', 'hw', 'find', 'tmap', 'auth', 'admin', 'album'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (OUT) fs.mkdirSync(OUT, { recursive: true });

/* ---------- 화면 안에서 도는 것 ---------- */
const INJECT = () => {
  if (window.__CA) return;
  const st = document.createElement('style'); st.textContent = 'html.__caF *,html.__caF *::before,html.__caF *::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important}html.__caF.__caT *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important}'; document.head.appendChild(st);
  const cls = e => [...e.classList].filter(c => !/^(on|d|sel|cur|open|hi|act|in|now|off|is-.*|.*\d{2,}.*)$/.test(c)).slice(0, 3).map(c => '.' + c).join('');
  const one = e => e.tagName.toLowerCase() + cls(e);
  const sig = e => { const a = []; for (let x = e, n = 0; x && x !== document.body && n < 4; x = x.parentElement, n++) { a.unshift(one(x)); if (x.id) { a.unshift('#' + x.id.replace(/\d+/g, '#')); break; } } return a.join('>'); };
  const Z = () => window.__Z || 1;
  const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return null; const c = getComputedStyle(e); return c.visibility === 'hidden' || c.display === 'none' || +c.opacity < .4 ? null : r; };
  const top = (e, r) => { const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(x, y); if (!t) return false; if (t === e || e.contains(t) || t.contains(e)) return true; const rt = e.getRootNode(); if (rt !== document && rt.host && (t === rt.host)) return true; return getComputedStyle(e).pointerEvents === 'none' && e.parentElement && e.parentElement.contains(t); };
  const OK = /[가-힣0-9A-Zbdfhkl]/;
  const alpha = c => { const m = c.match(/[\d.]+/g); return !m ? 0 : /^color\(/.test(c) ? (/\//.test(c) ? +m[m.length - 1] : 1) : m.length < 4 ? 1 : +m[3]; };
  const inner = (e, r) => [...e.querySelectorAll('*')].some(k => { if (!k.textContent.trim()) return false; const c = getComputedStyle(k), q = k.getBoundingClientRect(); return q.height > 11 * Z() && (parseFloat(c.borderTopLeftRadius) || 0) >= 3 && (alpha(c.backgroundColor) > .06 || c.backgroundImage !== 'none' || parseFloat(c.borderTopWidth) > 0) && c.webkitBackgroundClip !== 'text'; });
  // 글자 조각(한 줄) → 글자마다의 좌우 자리
  const chars = (e, own) => { const out = []; let lines = new Set(), fs = 0, fam = ''; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; const rg = document.createRange();
    while (n = w.nextNode()) { if (!n.data.trim()) continue; if (own && n.parentElement !== e) continue; const pc = getComputedStyle(n.parentElement); if (pc.visibility === 'hidden' || pc.display === 'none' || pc.position === 'absolute' && n.parentElement !== e) continue; const s = n.data; if (s.length > 80) return null;
      for (let i = 0; i < s.length; i++) { if (/\s/.test(s[i])) continue; rg.setStart(n, i); rg.setEnd(n, i + 1); const q = rg.getBoundingClientRect(); if (!q.width) continue; lines.add(Math.round(q.top + q.height / 2)); out.push([q.left, q.right, OK.test(s[i]) ? 1 : 0, s[i], (q.top + q.bottom) / 2]); } fs = Math.max(fs, parseFloat(pc.fontSize)); if (!fam) fam = pc.fontFamily.split(',')[0].replace(/"/g, ''); }
    if (!out.length) return null; const L = [...lines]; if (Math.max(...L) - Math.min(...L) > fs * .9 * Z()) return null; return { c: out, fs, fam }; };
  const all = () => { const o = []; const go = root => { root.querySelectorAll('*').forEach(e => { if (e.closest && e.closest('svg') && e.tagName !== 'svg') return; o.push(e); if (e.shadowRoot) go(e.shadowRoot); }); }; go(document.body); return o; };
  // 위 여백(padding-top)을 실제로 정한 규칙 찾기: 걸리는 규칙마다 잠깐 바꿔 보고 값이 따라 바뀌는 것
  const rules = e => { const hit = [], rt = e.getRootNode(), sh = [...document.styleSheets, ...(rt !== document ? [...(rt.styleSheets || []), ...(rt.adoptedStyleSheets || [])] : [])]; const walk = (rs, md) => { for (const r of rs) { if (r.media && r.cssRules) { if (matchMedia(r.media.mediaText).matches) walk(r.cssRules, r.media.mediaText); continue; } if (!r.selectorText) { if (r.cssRules) walk(r.cssRules, md); continue; } if (!r.style.paddingTop && !r.style.all) continue; let m = 0; try { m = e.matches(r.selectorText); } catch (x) {} if (m) hit.push([r, md]); } }; sh.forEach(s => { try { walk(s.cssRules, ''); } catch (x) {} });
    const cs = getComputedStyle(e); for (const [r, md] of hit.reverse()) { const o = r.style.cssText, w = r.style.getPropertyPriority('padding-top'), pd = r.style.padding || [r.style.paddingTop, r.style.paddingRight, r.style.paddingBottom, r.style.paddingLeft].join('|'); r.style.setProperty('padding-top', '7.77px', w); const y = Math.abs(parseFloat(cs.paddingTop) - 7.77) < .05; r.style.cssText = o; if (y) return { s: r.selectorText, md, p: pd }; } return e.style.paddingTop ? { s: '(inline)', p: e.style.padding } : null; };
  window.__CA = {
    root() { return [...document.querySelectorAll('.jh,.jb,dialog.rv,.landing')].filter(e => e.offsetWidth && !e.hidden).map(e => e.className.replace(/\b(on|in|out|pg|rvc|hdh|upon|open)\b/g, '').trim().split(/\s+/).slice(0, 2).join('.')).join('|'); },
    find(seen, cap, ru) { const out = [], loc = {}; const V = all();
      for (const e of V) { const tg = e.tagName; if (!/^(BUTTON|SPAN|A|B|EM|SMALL|LABEL|KBD|I|DIV|STRONG|MARK|LI|TD|TH|P|SUMMARY|U|S|H\d|CODE|TIME|OUTPUT|SUP|SUB|DT|DD|FIGCAPTION)$/.test(tg)) continue;
        const r = shown(e); if (!r || r.height > 64 * Z() || r.width > 420 * Z()) continue; if (!e.textContent.trim() || e.querySelector('button,a[href],select')) continue; const c = getComputedStyle(e);
        const clip = c.webkitBackgroundClip === 'text' || c.backgroundClip === 'text', bg = !clip && (alpha(c.backgroundColor) > .05 || /gradient/.test(c.backgroundImage) && !/no-repeat/.test(c.backgroundRepeat)), bd = parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none' && parseFloat(c.borderBottomWidth) > 0 && alpha(c.borderTopColor) > .05, sd = /inset/.test(c.boxShadow) || c.boxShadow !== 'none' && !clip, rad = parseFloat(c.borderTopLeftRadius) || 0, btn = tg === 'BUTTON' || e.getAttribute('role') === 'button' || e.getAttribute('role') === 'tab';
        if (!((bg || bd || sd) && rad >= 3 || btn) || r.width < 12 * Z() || r.height < 12 * Z()) continue;
        if (c.writingMode !== 'horizontal-tb' || c.transform !== 'none' && !/^matrix\(1, 0, 0, 1,/.test(c.transform)) continue;
        const t = e.textContent.trim().replace(/\s+/g, ' '); if (t.length > 60) continue;
        const k = 'P ' + sig(e) + '|' + (/[가-힣]/.test(t) ? 'k' : /\d/.test(t) ? 'n' : 'e') + Math.round(parseFloat(c.fontSize) * 2) / 2 + 'h' + Math.round(r.height / Z()); if ((seen[k] || 0) + (loc[k] || 0) >= cap) continue;
        if (inner(e, r) || !top(e, r)) continue; const q = chars(e); if (!q || !q.c.some(x => x[2])) continue;
        let cut = 0; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const ac = getComputedStyle(a); if (/(hidden|auto|scroll|clip)/.test(ac.overflowY + ac.overflowX)) { const z = a.getBoundingClientRect(); if (r.left < z.left - .5 || r.right > z.right + .5 || r.top < z.top - .5 || r.bottom > z.bottom + .5) { cut = 1; break; } } } if (cut || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
        loc[k] = (loc[k] || 0) + 1; const x0 = Math.min(...q.c.map(z => z[0])), x1 = Math.max(...q.c.map(z => z[1]));
        const solo = !e.querySelector('svg,img,canvas,i:empty') && e.children.length === 0, center = (c.textAlign === 'center' || /center/.test(c.justifyContent)) && solo && r.width < 260 * Z();
        out.push({ k, s: sig(e), t: t.slice(0, 22), x: r.left, y: r.top, w: r.width, h: r.height, c: q.c, fs: q.fs, fam: q.fam, lh: c.lineHeight, pt: c.paddingTop, pb: c.paddingBottom, bw: [parseFloat(c.borderTopWidth) || 0, parseFloat(c.borderBottomWidth) || 0], ds: c.display, ch: +(r.height / Z()).toFixed(2), oh: e.offsetHeight || 0, dl: +(x0 - r.left).toFixed(1), dr: +(r.right - x1).toFixed(1), center, bare: !(bg || bd || sd) || undefined, ru: ru ? rules(e) : null }); if (out.length > 260) break; }
      // 가로로 나란한 글씨(가운데 정렬 줄): 칸마다 글씨 가운데 높이가 같아야 함
      for (const e of V) { const c = getComputedStyle(e); if (!/flex|grid/.test(c.display) || c.flexDirection !== 'row' || !/center|baseline/.test(c.alignItems)) continue; const r = shown(e); if (!r || r.height > 70 * Z() || r.top < 0 || r.bottom > innerHeight) continue; const kids = [...e.children].filter(x => x.textContent.trim() && getComputedStyle(x).position !== 'absolute' && x.tagName !== 'svg'); if (kids.length < 1 || kids.length > 12) continue;
        const k = 'R ' + sig(e) + '|' + kids.slice(0, 5).map(x => x.tagName + cls(x)).join(',') + Math.round(r.height / Z()); if ((seen[k] || 0) + (loc[k] || 0) >= Math.min(cap, 2)) continue; if (!top(e, r)) continue;
        const it = []; [...e.childNodes].forEach(x => { if (x.nodeType === 3 && x.data.trim()) { const g = document.createRange(); g.selectNodeContents(x); const z = g.getBoundingClientRect(); if (!z.width) return; const cc = []; for (let i = 0; i < x.data.length && i < 60; i++) { if (/\s/.test(x.data[i])) continue; g.setStart(x, i); g.setEnd(x, i + 1); const y = g.getBoundingClientRect(); cc.push([y.left, y.right, OK.test(x.data[i]) ? 1 : 0, 0, (y.top + y.bottom) / 2]); } if (cc.some(y => y[2]) && z.height < 50 * Z()) it.push({ n: '#글', t: x.data.trim().slice(0, 12), y: r.top, h: r.height, c: cc, fs: parseFloat(c.fontSize) }); } });
        kids.forEach(x => { const q = chars(x), z = shown(x); if (q && z && q.c.some(y => y[2])) it.push({ n: one(x), t: x.textContent.trim().slice(0, 12), y: r.top, h: r.height, c: q.c, fs: q.fs }); }); { const cy = i => i.c[0][4], m = it.length ? cy(it[0]) : 0; for (let i = it.length - 1; i > 0; i--) if (Math.abs(cy(it[i]) - m) > 4.5 * Z()) it.splice(i, 1); } if (it.length < 2) continue;
        loc[k] = (loc[k] || 0) + 1; out.push({ k, row: 1, s: sig(e), al: c.alignItems, x: r.left, y: r.top, w: r.width, h: r.height, it }); if (out.length > 420) break; }
      return out; },
    // 눌러 볼 것 고르기: 창 안 → 펼침 → 안쪽 탭 → 바깥 탭
    next(done, bad, tabs, all1) { const B = new RegExp(bad), L = [], vis = all(); let n = 0;
      const ov = [...document.querySelectorAll('dialog[open],[role=dialog],[aria-modal=true]')].filter(d => !d.matches('.jh') && shown(d)).pop();
      for (const e of vis) { const tab = e.matches('[role=tab],[role=tablist] button,.seg button,.tabs button,[class*=tab] button,[class*=seg] button'); if (!tab && !e.matches('button,summary,[role=button],[tabindex="0"],label') && !(getComputedStyle(e).cursor === 'pointer' && (!e.parentElement || getComputedStyle(e.parentElement).cursor !== 'pointer'))) continue; if (e.matches('a[href^=http],input,select,textarea,option,[disabled]') || e.closest('.jn,.jh-nav,.adm-fab,.jnav') || !all1 && (e.closest('.jhw-panel,.jtr,.jbp') || e.matches('.jbell,.jtr-q')) || tabs && ['bt', 'gt', 'qt', 'ft', 'tab'].some(k => tabs.includes(e.dataset[k])) && e.tagName === 'BUTTON') continue;
        const r = shown(e); if (!r || r.top < 0 || r.bottom > innerHeight + 4 && r.height < 60 || !top(e, r)) continue; const t = (e.textContent.trim() || e.getAttribute('aria-label') || e.title || '').replace(/\s+/g, ' ').slice(0, 24); if (B.test(t) || B.test(e.getAttribute('aria-label') || '') || B.test(e.className && e.className.baseVal === undefined ? e.className : '')) continue;
        const sib = e.parentElement ? [...e.parentElement.children].filter(x => x.tagName === e.tagName).length : 1, tb = tab || e.tagName === 'BUTTON' && sib > 1 && sib <= 16; const k = sig(e) + (tb ? '|' + t.replace(/\d+/g, '#') : ''); if (done[k]) continue; const inn = ov && ov.contains(e);
        L.push({ e, k, t, p: (inn ? 0 : 1e6) + (tab ? 5e5 : tb ? 2e5 : 0) - (n++) }); }
      if (!L.length) return null; L.sort((a, b) => a.p - b.p); const z = L[0]; if (z.p >= 1e6 && ov) { /* 창 안은 다 봄 */ return { close: 1 }; } z.e.scrollIntoView({ block: 'nearest' }); z.e.click(); return { k: z.k, t: z.t }; },
  };
};

/* ---------- 재기 ---------- */
function ink(A, B, x0, x1, y0, y1) { // 글자색이 바뀐 점의 위 · 아래 끝
  const W = A.width; x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(W, Math.ceil(x1)); y0 = Math.max(0, y0); y1 = Math.min(A.height, y1); const row = []; let mx = 0; const D = (x, y) => { const i = (y * W + x) * 4; return Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]); };
  for (let y = y0; y < y1; y++) { let m = 0; for (let x = x0; x < x1; x++) { const d = D(x, y); if (d > m) m = d; } row.push(m); if (m > mx) mx = m; }
  if (mx < 40) return null; const th = mx * .4; let a = row.findIndex(v => v > th), b = row.length - 1; while (b > a && row[b] <= th) b--; return a < 0 ? null : [y0 + a, y0 + b + 1];
}
function inkX(A, B, x0, x1, y0, y1) { let l = 1e9, r = -1, mx = 0; const W = A.width, c = []; for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) { let m = 0; for (let y = Math.max(0, y0); y < Math.min(A.height, y1); y++) { const i = (y * W + x) * 4, d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]); if (d > m) m = d; } c.push([x, m]); if (m > mx) mx = m; } c.forEach(([x, m]) => { if (m > mx * .4) { if (x < l) l = x; r = x + 1; } }); return r < 0 ? null : [l, r]; }
const yInk = (A, B, cs, y0, y1, S, ox, oy) => { let a = 1e9, b = -1; cs.forEach(c => { if (!c[2]) return; const r = ink(A, B, (c[0] - ox) * S + .3, (c[1] - ox) * S - .3, y0 - oy, y1 - oy); if (r) { a = Math.min(a, r[0] + oy); b = Math.max(b, r[1] + oy); } }); return b < 0 ? null : [a, b]; };

(async () => {
  const b = await pw.chromium.launch({ args: PH ? ['--force-device-scale-factor=2'] : [] }), PH2 = PH ? 2 : 1; const mk = async (init) => { const ctx = await b.newContext({ viewport: null });
    // 바깥으로 보내는 것은 전부 막고(받기만), 우리 서버(워커)는 아예 안 부름
    await ctx.route(u => u.hostname !== '127.0.0.1' && !/\.test$/.test(u.hostname), r => r.request().method() !== 'GET' || /workers\.dev|api\.github|fflogs/.test(new URL(r.request().url()).hostname) ? r.abort() : r.continue());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('dialog', d => d.dismiss().catch(() => {})); ctx.on('page', q => { if (q !== p) q.close().catch(() => {}); });
    await p.addInitScript(() => { try { window.JAM_AUTH_URL = ''; window.JAM_LIVE_URL = ''; sessionStorage.setItem('jamkeon.guest', '1'); sessionStorage.setItem('j7', '1'); localStorage.setItem('jamkeon.guest', '1'); localStorage.setItem('jamkeon.tour', '{"x":1}'); localStorage.setItem('jamkeon.mkt.tourSeen', '1'); document.cookie = 'jamtourhi=1'; window.open = () => null; window.print = () => {}; } catch (e) {} });
    if (init) await init(p, ctx); p.cdp = await ctx.newCDPSession(p); return p; };
  const errs = [], REC = {}, seen = {}; let nState = 0;
  const setM = async (p, c) => { await p.cdp.send('Emulation.setDeviceMetricsOverride', { width: c[0], height: c[1], deviceScaleFactor: 0, mobile: !!c[3] }); if (!c[3]) await p.evaluate(z => { document.documentElement.style.zoom = z === 1 ? '' : z; window.__Z = z; }, c[2]).catch(() => {}); };
  const measure = async (p, scr, at) => {
    await p.evaluate(INJECT); await p.evaluate(() => document.fonts.ready); const probe = await p.evaluate(s => window.__CA.find(s, 1).map(x => x.k), seen); if (!probe.length) return 0; nState++;
    for (const [name, c] of CFG) { const S = PH2; await setM(p, c); await sleep(c[2] === 1 ? 60 : 160); await p.evaluate(() => document.documentElement.classList.add('__caF')); await sleep(60);
      const L = await p.evaluate(([s, r]) => window.__CA.find(s, 3, r), [Object.fromEntries(Object.entries(seen).filter(([k]) => k.startsWith(name + ' ')).map(([k, v]) => [k.slice(name.length + 1), v])), name === CFG[0][0]]);
      if (L.length) { const shot = async () => PNG.sync.read(Buffer.from((await p.cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, 'base64'));
        const A = await shot(); await p.evaluate(() => document.documentElement.classList.add('__caT')); await sleep(40); const B = await shot(); await p.evaluate(() => document.documentElement.classList.remove('__caT')); if (A.width !== c[0] * S) console.error('  사진 크기가 다름', name, A.width);
        for (const x of L) { const kk = name + ' ' + x.k; seen[kk] = (seen[kk] || 0) + 1; seen[x.k] = (seen[x.k] || 0) + (name === CFG[0][0] ? 1 : 0); const R = REC[x.k] = REC[x.k] || { scr, at, s: x.s, t: x.t, row: x.row, m: {}, n: 0 }; if (R.scr !== scr) continue;
          const y0 = Math.round(x.y * S), y1 = Math.round((x.y + x.h) * S);
          if (x.row) { const cs = x.it.map(i => { const r = yInk(A, B, i.c, y0 - 4, y1 + 4, S, 0, 0); return r ? (r[0] + r[1]) / 2 : null; }); const ok = cs.filter(v => v !== null); if (ok.length < 2) continue; const d = Math.max(...ok) - Math.min(...ok); if (!R.m[name] || d > R.m[name].d) { R.m[name] = { d, y: cs.map(v => v === null ? null : v - (y0 + y1) / 2), it: x.it.map(i => i.n + '「' + i.t + '」' + i.fs) }; R.al = x.al; } continue; }
          const r = yInk(A, B, x.c, y0, y1, S, 0, 0); if (!r) continue; const up = r[0] - y0, dn = y1 - r[1], d = up - dn; R.n++;
          let lr = null; if (x.center) { const q = inkX(A, B, x.x * S, (x.x + x.w) * S, r[0], r[1]); if (q) { const l = q[0] - Math.round(x.x * S), rr = Math.round((x.x + x.w) * S) - q[1]; lr = [l, rr]; } }
          const o = R.m[name]; const v = { up, dn, d, lr, dl: x.dl, dr: x.dr, fs: x.fs, lh: x.lh, pt: x.pt, pb: x.pb, bw: x.bw, ds: x.ds, h: x.oh && Math.abs(x.oh - x.ch) > 1.01 ? x.oh : x.ch, sc: x.oh && Math.abs(x.oh - x.ch) > 1.01 ? +(x.ch / x.oh).toFixed(3) : undefined, t: x.t }; if (!o || Math.abs(d) > Math.abs(o.d)) { R.m[name] = v; if (OUT && Math.abs(d) >= 2) { R.crop = R.crop || {}; } } (R.ds = R.ds || {})[name] = [...((R.ds || {})[name] || []), d]; if (!R.ru) R.ru = x.ru; R.fam = x.fam; R.bare = x.bare; } }
      await p.evaluate(() => document.documentElement.classList.remove('__caF')); }
    await setM(p, CFG[0][1]); await sleep(120); return probe.length; };
  // 「게시판:탭」 → 그 탭만 (gath:ocean 처럼) · 바깥 탭 줄은 안 누름
  const SIB = { gath: ['now', 'all', 'log', 'fav', 'crystal', 'dmc', 'ocean', 'intu'], etc: ['macro', 'dye', 'tmap', 'wx'], book: ['sslog', 'hunt', 'craft', 'coll', 'card'], quest: ['relic', 'tool', 'ult', 'jobgear', 'bq', 'unlock', 'tribe', 'dol'], gear: ['guide', 'bis', 'calc', 'cmp', 'lect'], field: ['dd', 'eureka', 'bz', 'cr'], sub: ['sea', 'route', 'price', 'make'], market: ['price', 'craft', 'gather', 'exchange', 'track', 'fav', 'cart', 'set'] };
  const BAD = '로그인|로그아웃|삭제|지우기|초기화|비우기|내려받|저장하기|파일|관리자|뒤로|입구|새로고침|전체 ?화면|재생|jh-|jn-|jg-|adm|스크린|붙여|가져오|내보내|인쇄|PDF|발표|공유|알림 켜|소리';
  const crawl = async (p, scr, open, max) => { await open(); await sleep(900); await measure(p, scr, ''); const home = await p.evaluate(() => window.__CA.root()), done = {}, t0 = Date.now(); let trail = '', idle = 0, clicks = 0, re = 0, decks = 0;
    while (Date.now() - t0 < max * 1000) { await p.evaluate(INJECT); const z = await p.evaluate(([d, B, s, a]) => window.__CA.next(d, B, s, a), [done, BAD, SIB[scr.split(':')[0]] && scr.includes(':') ? SIB[scr.split(':')[0]] : null, scr === 'hw']).catch(e => { console.error('고르기', e.message.slice(0, 200)); return null; });
      if (z && z.close) { await p.keyboard.press('Escape'); await sleep(450); const still = await p.evaluate(() => { const o = [...document.querySelectorAll('dialog[open],[role=dialog],[aria-modal=true]')].filter(d => !d.matches('.jh') && d.getBoundingClientRect().width > 0).pop(); if (!o) return 0; const x = [...o.querySelectorAll('button')].find(b => /닫기|취소|^[✕×]$/.test((b.getAttribute('aria-label') || '') + b.textContent.trim())); if (x) { x.click(); return 1; } return 2; }); await sleep(300); if (still === 2 || ++idle > 6) { if (++re > 8) break; idle = 0; await open(); await sleep(700); } continue; }
      if (!z) { if (++re > 3) break; await open(); await sleep(800); const again = await p.evaluate(() => 1); void again; if (!(await measure(p, scr, '다시')) && re > 1) break; continue; }
      done[z.k] = 1; clicks++; idle = 0; trail = z.t; await sleep(480); await p.evaluate(INJECT); if (scr !== 'find' && scr !== 'adminpage' && !(await p.evaluate(() => !!document.querySelector('dialog[open]:not(.rv)') )) && (await p.evaluate(() => window.__CA.root())) !== home) { await open(); await sleep(600); continue; } await measure(p, scr, trail).catch(e => console.error('  재기', e.message.slice(0, 120)));
      // 강의(넘기는 장): 끝까지 넘기며 장마다 잼
      if (decks < 4 && await p.evaluate(() => !!document.querySelector('.jlec,.jgl,.tppt,.fbppt'))) { decks++; for (let i = 0, h0 = ''; i < 90 && Date.now() - t0 < max * 1500; i++) { await p.keyboard.press('ArrowRight'); await sleep(330); await measure(p, scr, trail + ' ' + (i + 2) + '장').catch(() => {}); const h = await p.evaluate(() => { const e = document.querySelector('.jlec,.jgl,.tppt,.fbppt'); return e ? e.innerText.slice(0, 4000) : ''; }); if (!h || h === h0) break; h0 = h; } await p.keyboard.press('Escape'); await sleep(400); } }
    return clicks; };
 
  const boot = async (p, h) => { await p.goto(BASE + 'index.html?a3ddebug' + (h || HASH), { waitUntil: 'domcontentloaded' }); await setM(p, CFG[0][1]); await p.waitForFunction(() => window.JamHub, null, { timeout: 30000 }); await p.addStyleTag({ content: '.jgate,.jauth{display:none!important}' }); await sleep(700); };
  let page = null; const fresh = async init => { if (page) await page.context().close(); page = await mk(init); await setM(page, CFG[0][1]); return page; };
  for (const s of WANT) { const n0 = Object.keys(REC).length, t0 = Date.now(); let c = 0;
    try { const X = require('./center-audit-screens.js')[s]; const p = await fresh(X && X.init); const op = X && X.open ? () => X.open(p, BASE, boot) : async () => { await boot(p); if (s !== 'hub') { const [bd, tb] = s.split(':'); await p.evaluate(k => window.JamHub.go(k), bd); await sleep(1800); if (tb) { await p.evaluate(t => { const b = [...document.querySelectorAll('.jb button')].filter(e => e.offsetWidth).find(e => Object.values(e.dataset).includes(t)); if (b) b.click(); else console.log('탭 없음', t); }, tb); await sleep(1600); } } };
      if (s === 'hub') { await op(); await measure(p, s, ''); } else c = await crawl(p, s, op, MAX); } catch (e) { console.error('화면', s, e.message.slice(0, 300)); }
    console.log(`· ${s}: 글씨 상자·줄 ${Object.keys(REC).length - n0}종 · ${c}번 누름 · ${Math.round((Date.now() - t0) / 1000)}초`); }
  /* ---------- 판정 ---------- */
  const T = {}, TH = PH ? 3 : 2; for (const [k, x] of Object.entries(REC)) { const m = x.m, ds = Object.values(m).map(v => v.d); if (!ds.length) continue; const q = T[x.scr] = T[x.scr] || { n: 0, bad: 0, bias: 0, row: 0, lr: 0 };
    if (x.row) { x.v = ds.some(v => v >= TH) ? '≠' : ''; if (x.v) q.row++; continue; }
    q.n++; const s1 = m['1'] && m['1'].d, s8 = m['0.8'] && m['0.8'].d; x.v = ds.some(v => Math.abs(v) >= TH) ? '✖' : s1 && s8 && s1 * s8 > 0 ? '△' : ''; if (x.v === '✖') q.bad++; if (x.v === '△') q.bias++; if (Object.values(m).some(v => v.lr && Math.abs(v.lr[0] - v.lr[1]) >= 2 && Math.abs(v.dl - v.dr) > 1)) { x.v += '↔'; q.lr++; } }
  const L = Object.values(REC).filter(x => x.v || ALL).sort((a, b) => a.scr < b.scr ? -1 : a.scr > b.scr ? 1 : a.s < b.s ? -1 : 1);
  L.forEach(x => console.log(`${x.v || '  '} ${x.scr}${x.at ? '/' + x.at : ''}  ${x.s}  「${x.t || ''}」 ` + Object.entries(x.m).map(([k, v]) => x.row ? `${k}:${v.y.map(z => z === null ? '-' : z).join(',')}` : `${k}:${v.up}/${v.dn}${v.lr && Math.abs(v.lr[0] - v.lr[1]) >= 2 ? '(' + v.lr.join('|') + ')' : ''}`).join(' ') + (x.row ? ' ' + x.al : '')));
  console.log('\n화면별  잰 종류 / 어긋남 ✖ / 늘 한쪽 △ / 좌우 ↔ / 줄 ≠'); for (const [k, v] of Object.entries(T)) console.log(`  ${k}: ${v.n} / ${v.bad} / ${v.bias} / ${v.lr} / ${v.row}`); console.log('화면 오류', errs.length, [...new Set(errs)].slice(0, 3).join(' | '));
  if (OUT) fs.writeFileSync(path.join(OUT, WANT.join('-').replace(/:/g, '.').slice(0, 60) + '.json'), JSON.stringify(REC, null, 0));
  await b.close();
})();
