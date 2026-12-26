/* 🐤 기타 > 초코보 염색 — 색 고르기 → 먹이기 → 6시간 기다리기
 *   window.JamEtcDye.mount(el) / unmount() — etc.js 가 탭을 처음 누를 때 이 파일을 받아 부름 · 권한 etc.dye
 * 셈: 과일 하나 = 빨강 · 초록 · 파랑이 5씩 오르거나 내림(F). 지금 색에서 목표 색에 가장 가까워지는 조합 중 제일 적게 드는 것을 고르고(solve),
 *   어느 값도 0~255 를 벗어나지 않게 먹이는 순서를 정함(order · 벗어나면 게임에서 염색이 실패함). 색 번호 · 이름 · 값 = 게임 데이터 Stain 1~85, 기본색 36 사막노란색.
 *   첫 과일을 먹이고 6시간 뒤에 색이 바뀜 → at = 첫 과일 먹인 때
 * 저장: 이 브라우저(jamkeon.etc.dye) + 로그인하고 권한 etc.sync 가 「쓰기」면 계정(/api/dye · 나중에 고친 것이 이김)
 *   { c 지금 색, t 바꿀 색, go 먹이는 중 1, n 먹인 개수, at 첫 과일 먹인 때, u 고친 때 }
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const PAL = '1,하얀 눈색,e4dfd0,2|2,회색,aca8a2,2|3,구부 회색,898784,2|4,진회색,656565,2|5,탄회색,484742,2|6,숯검정색,2b2923,2|7,장미색,e69f96,4|8,라일락색,836969,4|9,롤란베리색,5b1729,4|10,달라가브색,781a1a,4|11,녹슨 빨간색,622207,4|12,포도주색,451511,4|13,산호색,cc6c5e,4|14,선홍색,913b27,4|15,연어색,e4aa8a,4|16,노을색,b75c2d,5|17,황야의 붉은색,7d3906,5|18,나무껍질색,6a4b37,5|19,초콜릿색,6e3d24,5|20,적갈색,4f2d1f,5|21,코볼드색,30211b,5|22,코르크색,c99156,5|23,키키룬색,996e3f,5|24,오포오포색,7b5c2d,5|25,큰뿔염소색,a2875c,5|26,늙은호박색,c57424,5|27,도토리색,8e581b,5|28,과수원 흙색,644216,5|29,밤색,3d290d,5|30,고블린색,b9a489,5|31,찰흙색,92816c,5|32,두더지색,615245,5|33,비옥토색,3f3329,5|34,상아색,ebd3a0,6|35,울다하 갈색,b7a370,6|36,사막노란색,dbb457,6|37,꿀색,fac62b,6|38,옥수수색,e49e34,6|39,커얼색,bc8804,6|40,크림색,f2d770,6|41,할라탈리 노란색,a58430,6|42,건포도색,403311,6|43,습지 녹색,585230,7|44,실프색,bbbb8a,7|45,라임색,abb054,7|46,이끼색,707326,7|47,풀색,8b9c63,7|48,올리브색,4b5232,7|49,늪지 녹색,323621,7|50,풋사과색,9bb363,7|51,선인장색,658241,7|52,진녹색,284b2c,7|53,오츄색,406339,7|54,금강거북색,5f7558,7|55,노피카의 녹색,3b4d3c,7|56,밀림 녹색,1e2a21,7|57,옅은 청록색,96bdb9,7|58,터키석색,437272,7|59,몰볼색,1f4646,7|60,옅은 하늘색,b2c4ce,8|61,하늘색,83b0d2,8|62,바다안개색,6481a0,8|63,공작깃 파란색,3b6886,8|64,로타노 바다색,1c3d54,8|65,좀비의 얼굴색,8e9bac,8|66,청린수색,4f5766,8|67,쪽빛 파란색,2f3851,8|68,검푸른색,1a1f27,8|69,랍토르색,5b7fc0,8|70,오사드 바다색,2f5889,8|71,선명한 파란색,234172,8|72,보이드의 파란색,112944,8|73,감청색,273067,8|74,밤하늘색,181937,8|75,청회색,373747,8|76,청보라색,312d57,8|77,라벤더색,877fae,9|78,어두운 보라색,514560,9|79,머루색,322c3b,9|80,붓꽃색,b79ebc,9|81,포도색,3b2a3d,9|82,연꽃색,fecef5,9|83,콜리브리색,dc9bca,9|84,매화색,79526c,9|85,자주색,66304e,9'.split('|').map(s => { const [i, n, h, g] = s.split(','); return { i: +i, n, h: '#' + h, g: +g, c: [0, 2, 4].map(k => parseInt(h.slice(k, k + 2), 16)) }; });
  const BY = new Map(PAL.map(p => [p.i, p])), BASE = 36, G = { 2: '흰색 · 회색', 4: '빨간색', 5: '갈색', 6: '노란색', 7: '초록색', 8: '파란색', 9: '보라색' };
  const F = [['젤파톨 사과', 8157, [1, -1, -1]], ['마무크 배', 8159, [-1, 1, -1]], ['오고모로 포도', 8161, [-1, -1, 1]], ['도마 자두', 8158, [-1, 1, 1]], ['발 딸기', 8160, [1, -1, 1]], ['시엘달레 파인애플', 8162, [1, 1, -1]], ['라자한 레몬', 8163, null]];
  const H6 = 6 * 36e5, KEY = 'jamkeon.etc.dye', AID = 9900001, RM = matchMedia('(prefers-reduced-motion: reduce)');
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, add = (p, f) => p.map((v, k) => v + 5 * F[f][2][k]), inR = p => p.every(v => v >= 0 && v <= 255);
  const near = c => PAL.reduce((m, p) => d2(p.c, c) < d2(m.c, c) ? p : m), css = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
  // 과일 개수: 오르내린 칸 수(r, g, b)를 과일 셋(또는 그 반대 과일)으로 나눔
  function solve(a, t) {
    const b = t.c, d = b.map((v, k) => Math.trunc((v - a[k]) / 5)); let best = null;
    for (let r = d[0] - 3; r < d[0] + 4; r++) for (let g = d[1] - 3; g < d[1] + 4; g++) for (let l = d[2] - 3; l < d[2] + 4; l++) {
      if ((r + g) & 1 || (g + l) & 1) continue; const e = [a[0] + 5 * r, a[1] + 5 * g, a[2] + 5 * l]; if (!inR(e)) continue;
      const x = -(g + l) / 2, y = -(r + l) / 2, z = -(r + g) / 2, k = d2(e, b) * 1e3 + Math.abs(x) + Math.abs(y) + Math.abs(z); if (best && k >= best.k || near(e) !== t) continue;
      best = { k, n: [x, y, z, -x, -y, -z].map(v => Math.max(v, 0)) };
    }
    return best && best.n;
  }
  // 먹이는 순서: 같은 과일을 이어서 · 0~255 를 벗어나려 하면 남은 것이 가장 많은 과일로 갈아탐
  function order(a, n) {
    const c = n.slice(), o = []; let p = a, last = -1; const ok = f => c[f] > 0 && inR(add(p, f));
    while (c.some(v => v)) { const f = last >= 0 && ok(last) ? last : [0, 1, 2, 3, 4, 5].filter(ok).sort((i, j) => c[j] - c[i])[0]; if (f === undefined) return null; c[f]--; p = add(p, f); if (f === last) o[o.length - 1].n++; else o.push({ f, n: 1 }); last = f; }
    return o;
  }
  const PC = {}; // 지금 색 → 바꿀 색: { L [{ f 과일, n 개수 }], S [과일을 하나씩 먹인 뒤의 색], n 모두 }
  function plan(c, t) {
    const k = c + '>' + t; if (PC[k]) return PC[k]; if (c === t) return PC[k] = { L: [], S: [], n: 0 };
    if (t === BASE) return PC[k] = { L: [{ f: 6, n: 1 }], S: [BY.get(BASE).c], n: 1 };
    const a = BY.get(c).c, n = solve(a, BY.get(t)), L = n && order(a, n); if (!L) return PC[k] = null; const S = []; let p = a; L.forEach(o => { for (let i = 0; i < o.n; i++) S.push(p = add(p, o.f)); }); return PC[k] = { L, S, n: S.length };
  }

  /* ---------- 저장 ---------- */
  const AU = () => window.JamAuth, uid = () => { const a = AU(), u = a && a.active && a.ready && a.user; return u && a.dyeGet && a.can('etc.sync') === 'w' ? String(u.id) : ''; };
  const okS = s => { const o = s && typeof s === 'object' ? s : {}, id = v => BY.has(v), n = v => Number.isInteger(v) && v >= 0; const c = id(o.c) ? o.c : BASE, t = id(o.t) ? o.t : 71; const m = plan(c, t); return { c, t, go: o.go === 1 && m && m.n ? 1 : 0, n: o.go === 1 && n(o.n) && m ? Math.min(o.n, m.n) : 0, at: o.go === 1 && n(o.at) ? o.at : 0, u: n(o.u) ? o.u : 0 }; };
  let st = okS({}), acc = '', srv = 0, sv = '', sT = 0, busy = null, again = 0;
  const lk = () => acc ? KEY + '.u' + acc : KEY, rd = () => { try { return JSON.parse(localStorage.getItem(lk())) || {}; } catch (e) { return {}; } }, wr = () => { try { localStorage.setItem(lk(), JSON.stringify(st)); } catch (e) {} };
  function save() { st.u = Date.now(); wr(); if (acc) { sv = 'wt'; saveTx(); clearTimeout(sT); sT = setTimeout(push, 600); } }
  async function push() {
    if (!acc) return; if (busy) { again = 1; return; } const id = acc, sent = JSON.stringify(st);
    try { busy = AU().dyeSave({ d: st, s: srv }); const r = await busy; if (acc !== id) return; srv = r.t || 0;
      if (r.x) { const f = okS(r.d); if (f.u > st.u) { st = f; wr(); draw(); sv = 'ok'; } else again = 1; } else if (JSON.stringify(st) !== sent) again = 1; else sv = 'ok';
    } catch (e) { if (acc === id) sv = 'er'; }
    finally { busy = null; if (again) { again = 0; clearTimeout(sT); sT = setTimeout(push, 300); } saveTx(); }
  }
  function loadSt() {
    acc = ''; const loc = rd(); acc = uid(); const own = rd(); st = okS((own.u || 0) >= (loc.u || 0) ? own : loc); srv = 0; sv = ''; if (!acc) return; const id = acc; sv = 'wt';
    AU().dyeGet().then(r => { if (acc !== id) return; srv = r.t || 0; const f = okS(r.d); if (f.u > st.u) { st = f; wr(); draw(); } else if (st.u > f.u) push(); sv = 'ok'; saveTx(); }, e => { if (acc !== id) return; if (e.status === 404 || e.status === 403) { acc = ''; sv = ''; } else sv = 'er'; saveTx(); });
  }
  const saveTx = () => { const e = root && root.querySelector('.dy-sv'); if (e) e.textContent = acc ? sv === 'er' ? '계정에 못 넣었어요 · 이 브라우저에는 있어요' : sv === 'ok' ? '내 계정에 저장돼요' : '계정에 저장하는 중이에요' : '이 브라우저에만 저장돼요'; };

  /* ---------- 초코보 그림: 깃털 자리만 색을 바꿔 그림 ---------- */
  let im = null; const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = './assets/etc/' + s + '?v=' + VER; });
  const pics = () => im || (im = Promise.all([img('chocobo.webp'), img('chocobo-m.webp')]).then(([a, m]) => { const W = a.naturalWidth, Hh = a.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0, W, Hh); const M = x.getImageData(0, 0, W, Hh).data; x.clearRect(0, 0, W, Hh); x.drawImage(a, 0, 0); const A = x.getImageData(0, 0, W, Hh); const L = []; for (let i = 0; i < M.length; i += 4) if (M[i] && A.data[i + 3]) L.push(i); const I = Uint32Array.from(L), w = new Float32Array(L.length), k = new Float32Array(L.length); L.forEach((i, n) => { w[n] = M[i] / 255; k[n] = (.35 * A.data[i] + .5 * A.data[i + 1] + .15 * A.data[i + 2]) / 178.5; }); return { W, H: Hh, A, I, w, k }; }, e => { im = null; throw e; }));
  function paint(cv, c, P) {
    if (cv.width !== P.W) { cv.width = P.W; cv.height = P.H; } const D = new ImageData(new Uint8ClampedArray(P.A.data), P.W, P.H), p = D.data, S = P.A.data;
    for (let n = 0; n < P.I.length; n++) { const i = P.I[n], k = P.k[n], f = P.w[n]; for (let j = 0; j < 3; j++) { const t = c[j], v = k <= 1 ? t * k : t + (255 - t) * Math.min(1, (k - 1) * .75); p[i + j] = S[i + j] + (v - S[i + j]) * f; } }
    cv.getContext('2d').putImageData(D, 0, 0);
  }
  let now = null, aT = 0; // now 큰 초코보가 지금 띤 색
  function dye(cv, c, jump) {
    if (!cv) return; pics().then(P => {
      if (!cv.isConnected) return; if (cv.dataset.s) { paint(cv, c, P); return; } cancelAnimationFrame(aT); const a = now || c, t0 = performance.now(), T = jump || RM.matches || !now ? 0 : 420;
      const step = t => { const q = T ? Math.min(1, Math.max(0, (t - t0) / T)) : 1, z = 1 - (1 - q) ** 3; now = a.map((v, k) => v + (c[k] - v) * z); if (!cv.isConnected) return; paint(cv, now, P); if (q < 1) aT = requestAnimationFrame(step); }; step(t0);
    }, () => {});
  }

  /* ---------- 장터 값 (최근 거래 평균) ---------- */
  const PR = {}; let prS = '', prK = '';
  const scope = () => { let t = {}; try { t = JSON.parse(localStorage.getItem('jamkeon.mkt.set')) || {}; } catch (e) {} return t.server && t.server !== 'dc' ? String(t.server) : '한국'; }, can = k => { const A = AU(); return !(A && A.active) || A.can(k) !== 'h'; };
  const avg = L => { const p = (L || []).map(l => l.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null; const k = p.filter(v => v <= p[p.length >> 1] * 3); return Math.round(k.reduce((a, v) => a + v, 0) / k.length); };
  async function prices() {
    const sc = scope(); if (!can('market.price') || prK === sc && prS) return; prK = sc; prS = 'ld'; const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
    try { const r = await fetch(`https://universalis.app/api/v2/${encodeURIComponent(sc)}/${F.map(f => f[1]).join(',')}?listings=20&entries=20`, { signal: ac.signal }); if (!r.ok) throw 0; const I = (await r.json()).items || {}; F.forEach(f => { const x = I[f[1]] || {}, h = avg(x.recentHistory); PR[f[1]] = h == null ? avg(x.listings) : h; }); prS = 'ok'; } catch (e) { prS = 'er'; } finally { clearTimeout(to); }
    if (root) price();
  }
  const num = v => v.toLocaleString('ko-KR');
  function price() {
    if (!root) return; root.querySelectorAll('[data-pr]').forEach(e => { const v = PR[e.dataset.pr]; e.textContent = !can('market.price') ? '' : prS === 'ok' ? v == null ? '장터 매물 없음' : `장터 ${num(v)}길` : prS === 'er' ? '장터 값을 못 받았어요' : ''; });
    const s = root.querySelector('.dy-sum'), M = plan(st.c, st.t); if (!s) return; const v = M && M.L.map(o => PR[F[o.f][1]] == null ? null : PR[F[o.f][1]] * o.n); s.textContent = prS === 'ok' && v && v.length && v.every(x => x != null) ? `장터에서 모두 사면 약 ${num(v.reduce((a, b) => a + b, 0))}길` : '';
  }

  /* ---------- 화면 ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fr = (f, z) => `<img class="dy-f" src="./assets/etc/f${f}.webp?v=${VER}" width="${z}" height="${z}" alt="">`, dot = p => `<i class="dy-d" style="background:${p.h}"></i>`;
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const hm = t => { const d = new Date(t), h = d.getHours(), n = new Date(); return `${d.toDateString() === n.toDateString() ? '오늘' : d.toDateString() === new Date(+n + 864e5).toDateString() ? '내일' : `${d.getMonth() + 1}월 ${d.getDate()}일`} ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const left = ms => { const m = Math.max(0, Math.ceil(ms / 6e4)); return m >= 60 ? `${m / 60 | 0}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; };
  const GA = () => window.JamGathAlarm, CK = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 10.300l3.700 3.700 7.300-8"/></svg>', BACK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.500 3.500L5 8l4.500 4.500"/></svg>';
  let root = null, side = 't', sP = null, tick = 0;
  const mode = () => !st.go ? 'pick' : st.n < plan(st.c, st.t).n ? 'feed' : 'wait';
  function slide() { const g = root.querySelector('.dy-sg'), b = g && g.querySelector('.on'), k = g && g.querySelector('.dy-sl'); if (!b || !b.offsetWidth) return; const to = [b.offsetLeft, b.offsetWidth], put = p => { k.style.transform = `translateX(${p[0]}px)`; k.style.width = p[1] + 'px'; }; k.style.transition = 'none'; put(sP || to); void k.offsetWidth; k.style.transition = ''; put(to); sP = to; }
  let was = '';
  function draw(jump) {
    if (!root) return; const m = mode(); if (m !== was) { root.innerHTML = m === 'pick' ? pickH() : feedH(); root.className = 'jdy ' + m; if (was && !RM.matches) root.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); was = m; sP = null; jump = 1; }
    if (m === 'pick') pickU(jump); else feedU(jump); saveTx();
  }
  const pickH = () => `<div class="dy-st"><div class="dy-t"><h2></h2><p></p></div><div class="dy-mn"><span><canvas data-s="1"></canvas>지금</span><svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6h15M12 2l4 4-4 4"/></svg><span><canvas data-s="1"></canvas>6시간 뒤</span></div><canvas class="dy-c" role="img"></canvas></div>
    <div class="dy-r"><div class="dy-sg" role="tablist" aria-label="고를 색"><i class="dy-sl" aria-hidden="true"></i>${['c', 't'].map(k => `<button type="button" role="tab" data-sd="${k}"><span>${k === 'c' ? '지금 색' : '바꿀 색'}</span><b></b></button>`).join('')}</div>
    <div class="dy-g">${Object.keys(G).map(g => `<span class="hd">${G[g]}</span><div class="sw">${PAL.filter(p => p.g === +g).map(p => `<button type="button" data-p="${p.i}" style="background:${p.h}" aria-label="${esc(p.n)}" data-jtip="${esc(p.n)}"></button>`).join('')}</div>`).join('')}</div>
    <div class="dy-fd"><div class="dy-h"><h3></h3><span class="dy-sum"></span></div><div class="dy-fr"></div><div class="dy-bs"><button type="button" class="dy-b" data-a="go">먹이기 시작</button><span class="dy-sv"></span></div></div></div>`;
  function pickU(jump) {
    const C = BY.get(st.c), T = BY.get(st.t), M = plan(st.c, st.t), $ = s => root.querySelector(s), lum = (.3 * T.c[0] + .59 * T.c[1] + .11 * T.c[2]) / 255;
    $('.dy-t h2').textContent = T.n; $('.dy-t p').textContent = M && M.n ? `과일 ${M.n}개 · 첫 과일을 먹이고 6시간 뒤에 바뀌어요` : '지금 색과 같아요';
    const S = $('.dy-st'); S.style.setProperty('--a', css(T.c.map(v => v * .72))); S.style.setProperty('--b', css(T.c.map(v => v + (255 - v) * .5))); S.classList.toggle('lt', lum > .56); $('.dy-c').setAttribute('aria-label', T.n + ' 초코보');
    const [a, b] = root.querySelectorAll('.dy-mn canvas'); dye(a, C.c); dye(b, T.c); dye($('.dy-c'), T.c, jump);
    root.querySelectorAll('[data-sd]').forEach(x => { const on = x.dataset.sd === side, p = x.dataset.sd === 'c' ? C : T; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); x.lastChild.innerHTML = dot(p) + esc(p.n); }); slide();
    root.querySelectorAll('[data-p]').forEach(x => { const on = +x.dataset.p === st[side]; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    $('.dy-h h3').textContent = M && M.n ? M.L.length > 1 ? '이 순서로 먹이세요' : '이것만 먹이세요' : '다른 색을 골라 보세요';
    $('.dy-fr').innerHTML = M ? M.L.map(o => { const f = F[o.f], h = `${fr(o.f, 52)}<span><b>${o.n}개</b><span class="n">${f[0]}</span><small data-pr="${f[1]}"></small></span>`; return can('market.price') ? `<button type="button" data-mk="${f[1]}" data-jtip="장터에서 보기">${h}</button>` : `<div>${h}</div>`; }).join('') : ''; $('[data-a="go"]').disabled = !(M && M.n); price(); prices();
  }
  const feedH = () => { const C = BY.get(st.c), T = BY.get(st.t), M = plan(st.c, st.t); return `<div class="dy-tp"><button type="button" class="dy-bk" data-a="back">${BACK}색 다시 고르기</button><span class="dy-ft">${dot(C)}${esc(C.n)}<em>→</em>${dot(T)}${esc(T.n)}</span></div>
    <div class="dy-m"><ol class="dy-l">${M.L.map(o => `<li>${fr(o.f, 44)}<span class="ok">${CK}</span><span><b>${F[o.f][0]}</b><small></small></span></li>`).join('')}</ol><canvas class="dy-c" role="img" aria-label="초코보"></canvas><div class="dy-n" aria-live="polite"></div></div>
    <div class="dy-br"><div class="c" aria-hidden="true">${M.S.map(c => `<i style="background:${css(c)}"></i>`).join('')}</div><p><span>지금 색</span><span class="dy-sv"></span><span>${esc(T.n)}</span></p></div>`; };
  function feedU(jump) {
    const M = plan(st.c, st.t), $ = s => root.querySelector(s), n = st.n, T = Date.now(), end = st.at ? st.at + H6 : 0, over = end && T >= end; let k = 0, i = n; while (k < M.L.length && i >= M.L[k].n) i -= M.L[k++].n;
    root.querySelectorAll('.dy-l li').forEach((e, j) => { e.className = j < k ? 'done' : j === k ? 'on' : ''; e.querySelector('small').textContent = j < k ? '다 먹였어요' : `${M.L[j].n}개`; });
    root.querySelectorAll('.dy-br .c i').forEach((e, j) => { e.className = j < n ? 'd' : j === n ? 'n' : ''; }); dye($('.dy-c'), n ? M.S[n - 1] : BY.get(st.c).c, jump);
    const N = $('.dy-n'), sg = [mode(), k, over ? 1 : 0].join(); let h = '';
    if (n < M.n && !over) { const o = M.L[k]; h = `${fr(o.f, 76)}<h2>${F[o.f][0]}</h2><p class="ct"><b>${i + 1}</b><small>/ ${o.n}</small></p><p class="s" data-lf></p><div class="dy-bs"><button type="button" class="dy-b" data-a="eat">먹였어요</button><button type="button" class="dy-b o" data-a="undo"${n ? '' : ' disabled'}>되돌리기</button>${o.n - i > 1 ? `<button type="button" class="dy-x" data-a="all">남은 ${o.n - i}개도 먹였어요</button>` : ''}</div>`; }
    else if (n < M.n) h = `<h2>6시간이 지났어요</h2><p class="s">초코보 색을 확인하고 지금 색을 다시 골라 주세요.</p><div class="dy-bs"><button type="button" class="dy-b" data-a="part">지금 색 고르기</button></div>`;
    else if (!over) { const on = !!(GA() && GA().get && GA().get(AID)); h = `<h2>다 먹였어요</h2><p class="ct t"><b data-cd></b></p><p class="s">${hm(end)}에 바뀌어요. 그때까지 초코보를 축사에서 꺼내지 마세요.</p><div class="dy-bs"><button type="button" class="dy-b${on ? ' y' : ''}" data-a="bell" aria-pressed="${on}">${on ? '알람 켜짐' : '알람 받기'}</button><button type="button" class="dy-b o" data-a="undo">되돌리기</button></div>`; }
    else h = `<h2>${esc(BY.get(st.t).n)} 초코보가 됐어요</h2><p class="s">축사에서 초코보를 확인해 보세요.</p><div class="dy-bs"><button type="button" class="dy-b" data-a="fin">다른 색도 고르기</button></div>`;
    if (N.dataset.h !== h) { const f = document.activeElement && N.contains(document.activeElement) && document.activeElement.dataset.a, nw = N.dataset.g !== sg; N.innerHTML = h; N.dataset.h = h; N.dataset.g = sg; if (nw && !jump && !RM.matches) N.animate([{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); if (f) { const b = N.querySelector(`[data-a="${f}"]:not(:disabled)`) || N.querySelector('.dy-b'); if (b) b.focus({ preventScroll: true }); } }
    clock();
  }
  function clock() { if (!root || !st.go) return; const e = root.querySelector('[data-lf]'), c = root.querySelector('[data-cd]'), end = st.at + H6; if (st.at && Date.now() >= end && root.querySelector('[data-lf],[data-cd]')) { feedU(); return; } if (e) e.textContent = st.at ? `${left(end - Date.now())} 안에 다 먹이세요` : '초코보를 축사에 맡긴 뒤 먹이세요'; if (c) c.textContent = left(end - Date.now()); }
  function feed(n) { const M = plan(st.c, st.t); if (!st.n && n) st.at = Date.now(); st.n = Math.max(0, Math.min(M.n, n)); if (!st.n) st.at = 0; if (st.n < M.n) bell(0); save(); draw(); }
  function bell(on) {
    const H = window.JamHub, g = GA(); if (!on) { if (g && g.get && g.get(AID)) g.remove(AID, true); return; }
    (g ? Promise.resolve(g) : H && H.gathAlarm ? H.gathAlarm() : Promise.reject()).then(A => { if (!A.get(AID)) A.add({ id: AID, gaSnap: () => ({ r: { s: st.at + H6, d: 36e5 }, nm: `초코보 염색 · ${BY.get(st.t).n}`, ic: 0, z: '초코보 축사', cd: '색을 확인해 보세요', k: 'dye' }), gaOpt: () => ({ lead: 0 }) }); feedU(); }, () => {});
  }
  function click(e) {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return; const d = t.dataset;
    if (d.sd) { side = d.sd; draw(); return; }
    if (d.p) { st[side] = +d.p; save(); draw(); return; }
    if (d.mk) { const f = F.find(x => x[1] === +d.mk); if (window.JamHub && f) window.JamHub.open('market', { go: 'price', data: { id: f[1], n: f[0] } }); return; }
    if (d.a === 'go') { st.go = 1; st.n = 0; st.at = 0; save(); draw(); top(); }
    else if (d.a === 'eat') feed(st.n + 1);
    else if (d.a === 'undo') feed(st.n - 1);
    else if (d.a === 'all') { let i = st.n, k = 0; const M = plan(st.c, st.t); while (i >= M.L[k].n) i -= M.L[k++].n; feed(st.n + M.L[k].n - i); }
    else if (d.a === 'back') { const q = st.n ? (window.JamUI && window.JamUI.confirm ? window.JamUI.confirm('먹인 개수가 지워져요. 색을 다시 고를까요?') : Promise.resolve(confirm('먹인 개수가 지워져요. 색을 다시 고를까요?'))) : Promise.resolve(true); q.then(ok => { if (ok) { stop(); draw(); } }); }
    else if (d.a === 'part') { stop(); side = 'c'; draw(); }
    else if (d.a === 'fin') { st.c = st.t; side = 't'; stop(); draw(); top(); }
    else if (d.a === 'bell') { if (GA() && GA().get && GA().get(AID)) { bell(0); feedU(); } else bell(1); }
  }
  function stop() { bell(0); st.go = 0; st.n = 0; st.at = 0; save(); }
  const top = () => { const h = root.closest('.jb'); if (h) h.scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' }); };
  const reAu = () => { if (root && uid() !== acc) { loadSt(); draw(); } }, reAl = () => { if (root && mode() !== 'pick') feedU(); }, reSz = () => { if (root && mode() === 'pick') { sP = null; slide(); } };

  function cssOn() {
    if (document.getElementById('jdy-css')) return; const s = document.createElement('style'); s.id = 'jdy-css'; s.textContent = `
.jdy{--ink:#221d3d;--sub:#6b6585;--ln:#dcd6ec;--bt:#fff;--bg:#f6f5f8;color:var(--ink);font:500 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all;font-variant-numeric:tabular-nums}
.jdy *{box-sizing:border-box}.jdy h2,.jdy h3,.jdy p,.jdy ol{margin:0;padding:0}.jdy h2{font:700 44px/54px 'Gowun Batang',serif;letter-spacing:-.04em}.jdy h3{font:700 24px/32px 'Gowun Batang',serif;letter-spacing:-.03em}.jdy canvas,.jdy img{display:block}.jdy .s{color:var(--sub);font-size:15px;line-height:24px}.jdy button{all:unset;box-sizing:border-box;cursor:pointer;white-space:nowrap}.jdy button:focus-visible{outline:2px solid #6d4fe0;outline-offset:3px}
.dy-d{display:inline-block;width:16px;height:16px;border-radius:50%;box-shadow:inset 0 0 0 1px #0002;flex:none}.dy-f{border-radius:10px;flex:none}
.jdy.pick{display:grid;grid-template-columns:minmax(0,44fr) minmax(0,56fr);gap:clamp(28px,3.4vw,52px);align-items:stretch}
.dy-st{position:relative;min-height:640px;border-radius:28px;overflow:hidden;color:#fff;background:linear-gradient(170deg,var(--a),var(--b));isolation:isolate}.dy-st.lt{color:#221d3d}.dy-st::after{content:"";position:absolute;inset:auto 0 0;height:32%;background:linear-gradient(#0000,#0000001f);z-index:-1}
.dy-t{position:absolute;left:32px;top:28px;z-index:2}.dy-t h2{white-space:nowrap}.dy-t p{font-size:14.5px;line-height:22px;opacity:.9;white-space:nowrap}.dy-st .dy-c{position:absolute;left:50%;bottom:34px;height:min(calc(100% - 170px),620px);aspect-ratio:392/624;transform:translateX(-54%)}
.dy-mn{position:absolute;right:24px;top:118px;display:flex;align-items:center;gap:8px;font-size:12px;line-height:16px;font-weight:650;z-index:2}.dy-mn span{display:grid;justify-items:center;gap:4px;white-space:nowrap}.dy-mn canvas{height:70px;aspect-ratio:392/624}
.dy-r{min-width:0;padding-top:4px}.dy-sg{position:relative;display:flex;width:max-content;max-width:100%;padding:4px;border-radius:999px;background:var(--bt)}.dy-sg .dy-sl{position:absolute;left:0;top:4px;height:44px;border-radius:999px;background:var(--ink);transition:transform .3s cubic-bezier(.2,.8,.2,1),width .3s cubic-bezier(.2,.8,.2,1)}
.jdy .dy-sg button{position:relative;display:flex;align-items:center;gap:10px;height:44px;line-height:44px;padding:0 20px;border-radius:999px;color:var(--sub);font-size:13.5px;transition:color .25s}.jdy .dy-sg button b{display:flex;align-items:center;gap:7px;color:var(--ink);font-size:14.5px;font-weight:700;transition:color .25s}.jdy .dy-sg button.on,.jdy .dy-sg button.on b{color:var(--bg)}
.dy-g{display:grid;grid-template-columns:84px minmax(0,1fr);gap:14px 12px;align-items:center;margin-top:26px}.dy-g .hd{color:var(--sub);font-size:13px;white-space:nowrap}.dy-g .sw{display:flex;flex-wrap:wrap;gap:8px}
.jdy .dy-g .sw button{width:34px;height:34px;border-radius:50%;box-shadow:inset 0 0 0 1px #00000014;transition:transform .18s,box-shadow .18s}.jdy .dy-g .sw button:hover{transform:scale(1.14)}.jdy .dy-g .sw button.on{box-shadow:inset 0 0 0 1px #00000014,0 0 0 3px var(--bg),0 0 0 6px var(--ink)}
.dy-fd{margin-top:30px;padding-top:26px;border-top:1px solid var(--ln)}.dy-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 16px}.dy-sum{color:var(--sub);font-size:14px;white-space:nowrap}
.dy-fr{display:flex;flex-wrap:wrap;gap:18px 30px;margin:18px 0 24px;min-height:64px}.jdy .dy-fr>*{display:flex;align-items:center;gap:13px;border-radius:14px}.dy-fr b{display:block;font-size:26px;line-height:30px;font-weight:720;letter-spacing:-.03em}.dy-fr .n{display:block;font-size:13.5px;line-height:18px;white-space:nowrap}.dy-fr small{display:block;font-size:12px;line-height:16px;min-height:16px;color:var(--sub);white-space:nowrap}.jdy button[data-mk]:hover .n{text-decoration:underline;text-underline-offset:3px}
.dy-bs{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}.jdy .dy-b{height:50px;line-height:50px;padding:0 28px;border-radius:15px;background:var(--ink);color:var(--bg);font-size:15.5px;font-weight:700;text-align:center;transition:transform .15s,opacity .2s}.jdy .dy-b:active{transform:scale(.97)}.jdy .dy-b.o{background:var(--bt);color:var(--ink)}.jdy .dy-b.y{background:#6d4fe0;color:#fff}.jdy .dy-b:disabled{opacity:.35;cursor:default}.dy-sv{color:var(--sub);font-size:12.5px;white-space:nowrap}
.dy-tp{display:flex;align-items:center;justify-content:space-between;gap:16px}.jdy .dy-bk{display:inline-flex;align-items:center;gap:6px;height:36px;line-height:36px;padding:0 14px 0 10px;margin-left:-10px;border-radius:12px;font-weight:650}.jdy .dy-bk:hover{background:var(--bt)}.dy-ft{display:inline-flex;align-items:center;gap:8px;font-weight:650;font-size:15px;white-space:nowrap}.dy-ft em{font-style:normal;margin:0 4px;color:var(--sub)}
.dy-m{display:grid;grid-template-columns:minmax(200px,250px) minmax(0,1fr) minmax(320px,430px);gap:24px;align-items:center;min-height:540px;margin-top:6px}.dy-m .dy-c{height:min(560px,calc(100vh - 370px));min-height:380px;aspect-ratio:392/624;margin:0 auto}
.dy-l{list-style:none;display:grid;gap:20px}.dy-l li{display:flex;align-items:center;gap:13px;opacity:.45;transition:opacity .3s}.dy-l li.on,.dy-l li.done{opacity:1}.dy-l b{display:block;font-size:15.5px;line-height:22px;font-weight:680;white-space:nowrap}.dy-l small{color:var(--sub);font-size:13px;line-height:18px}.dy-l .ok{display:none;width:44px;height:44px;border-radius:50%;background:var(--ink);color:var(--bg);place-items:center;flex:none}.dy-l li.done .dy-f{display:none}.dy-l li.done .ok{display:grid}
.dy-n h2{margin-top:14px;font-size:42px;line-height:52px}.dy-n .ct{display:flex;align-items:baseline;gap:10px;margin:6px 0 8px;font-family:'Gowun Batang',serif}.dy-n .ct b{font-size:112px;line-height:112px;font-weight:700;letter-spacing:-.06em}.dy-n .ct small{font-size:40px;color:var(--sub)}.dy-n .ct.t b{font-size:58px;line-height:72px;letter-spacing:-.04em;white-space:nowrap}.dy-n .dy-bs{margin-top:22px}.jdy .dy-n .dy-b{height:58px;line-height:58px;padding:0 32px;border-radius:17px;font-size:17px}.jdy .dy-x{height:36px;line-height:36px;color:var(--sub);font-weight:600;text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--ln)}.jdy .dy-x:hover{color:var(--ink)}
.dy-br{margin-top:20px}.dy-br .c{display:flex;gap:3px;height:42px}.dy-br .c i{flex:1;min-width:0;border-radius:5px;opacity:.32;transition:opacity .3s,box-shadow .2s}.dy-br .c i.d{opacity:1}.dy-br .c i.n{opacity:1;box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--ink)}.dy-br p{display:flex;justify-content:space-between;gap:12px;margin-top:12px;font-weight:650;white-space:nowrap}
@media(max-width:1100px){.jdy.pick{grid-template-columns:minmax(0,1fr)}.dy-st{min-height:480px}.dy-m{grid-template-columns:minmax(0,1fr) minmax(300px,1fr)}.dy-l{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:14px 26px}}
@media(max-width:760px){.jdy h2{font-size:32px;line-height:40px}.jdy.pick{gap:20px}.dy-st{min-height:372px;border-radius:22px}.dy-t{left:20px;top:18px}.dy-t p{font-size:13px;line-height:20px}.dy-mn{top:auto;bottom:18px;right:14px}.dy-mn canvas{height:52px}.dy-st .dy-c{height:268px;bottom:14px;transform:translateX(-66%)}
.dy-sg{width:100%}.jdy .dy-sg button{flex:1 1 0;min-width:0;padding:0 8px;gap:0;justify-content:center;flex-direction:column;height:52px;line-height:20px}.jdy .dy-sg button span{font-size:12px;line-height:16px}.dy-sg .dy-sl{height:52px;border-radius:20px}.dy-sg{border-radius:24px}.jdy .dy-sg button b{font-size:13.5px;line-height:20px}.dy-sg .dy-d{width:12px;height:12px}
.dy-g{grid-template-columns:minmax(0,1fr);gap:6px;margin-top:18px}.dy-g .sw{gap:9px;margin-bottom:8px}.dy-fd{margin-top:14px;padding-top:20px}.dy-fr{display:grid;gap:12px}.jdy .dy-fr>*{justify-self:start}.jdy .dy-b{flex:1 1 auto}
.dy-tp{flex-wrap:wrap;gap:4px 12px}.dy-ft{font-size:13.5px;gap:6px}.dy-m{display:block;min-height:0}.dy-l{display:none}.dy-m .dy-c{height:240px;min-height:0;margin:8px auto 4px}.dy-n{position:relative;min-height:292px}.dy-n>.dy-f{width:44px;height:44px;position:absolute;right:0;top:0}.dy-n h2{margin:0;font-size:28px;line-height:42px}.dy-n .ct{margin:2px 0 4px}.dy-n .ct b{font-size:72px;line-height:76px}.dy-n .ct small{font-size:26px}.dy-n .ct.t b{font-size:44px;line-height:56px}.dy-n .dy-bs{margin-top:14px}.jdy .dy-n .dy-b{padding:0 18px;flex:1 1 0;height:56px;line-height:56px;font-size:16px}.jdy .dy-x{flex-basis:100%;text-align:center}.dy-br{margin-top:14px}.dy-br .c{gap:1px;height:32px}.dy-br .c i{border-radius:2px}.dy-br p{font-size:12.5px}}
@media(hover:none){.jdy .dy-g .sw button:hover{transform:none}}@media(prefers-reduced-motion:reduce){.jdy *{transition:none!important}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jdy{--ink:#eceaf3;--sub:#a39fb8;--ln:#34313f;--bt:#2a2736;--bg:#15141b}}`; document.head.appendChild(s);
  }
  function mount(el) { cssOn(); el.innerHTML = '<div class="jdy"></div>'; root = el.firstChild; was = ''; now = null; sP = null; side = 't'; loadSt(); root.addEventListener('click', click); draw(1); clearInterval(tick); tick = setInterval(clock, 5000); addEventListener('jam:auth', reAu); addEventListener('jam:gath-alarm', reAl); addEventListener('resize', reSz); }
  function unmount() { clearInterval(tick); cancelAnimationFrame(aT); removeEventListener('jam:auth', reAu); removeEventListener('jam:gath-alarm', reAl); removeEventListener('resize', reSz); if (root && root.parentNode) root.parentNode.innerHTML = ''; root = null; }
  window.JamEtcDye = { mount, unmount, _t: { PAL, plan, near, inR } };
})();
