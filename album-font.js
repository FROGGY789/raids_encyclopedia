/* 연말 앨범 손글씨 글꼴 — 입구에 있을 때 미리 받아 두고(warm), 앨범을 그린 뒤 그 글자들이 다 준비되면 알려 줌(ready).
   한글 글꼴은 수백 조각이라, 저번에 쓴 글자 모음(글꼴별 · 순서 없는 글자만)을 브라우저에 적어 두고 그 조각만 받는다. */
(() => {
  const KEY = 'jamkeon.album.ch', FAM = ['Gaegu', 'Nanum Pen Script', 'Hi Melody', 'Poor Story', 'Gamja Flower', 'Cabin Sketch', 'Nanum Gothic Coding'];
  const BASIC = '올해돌아보기앙케이트롤링페이퍼우리연말앨범부대원들한해너무고생많았어요모두고맙사랑합니데이다가나는은을를의에서로도만지시자사진일월년명표위점전체소소일상굵직큰그리하고있던날첫눈밤함께였0123456789.,!?~·:<>()ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ';
  let lk = null, done = 0;
  const link = () => lk || (lk = new Promise(ok => {
    for (const h of ['https://fonts.googleapis.com', 'https://fonts.gstatic.com']) { const c = document.createElement('link'); c.rel = 'preconnect'; c.href = h; c.crossOrigin = ''; document.head.appendChild(c); }
    const f = document.createElement('link'); f.rel = 'stylesheet'; f.onload = () => ok(1); f.onerror = () => { lk = null; ok(0); };
    f.href = 'https://fonts.googleapis.com/css2?family=Cabin+Sketch:wght@700&family=Gaegu:wght@400;700&family=Gamja+Flower&family=Hi+Melody&family=Nanum+Gothic+Coding&family=Nanum+Pen+Script&family=Poor+Story&display=block'; document.head.appendChild(f); }));
  const get = M => link().then(() => Promise.all(Object.keys(M).map(k => { const [f, w] = k.split('|'); return document.fonts.load(`${w} 16px "${f}"`, M[k]).catch(() => {}); })));
  const read = () => { try { const m = JSON.parse(localStorage.getItem(KEY) || 'null'); return m && typeof m === 'object' ? m : null; } catch (e) { return null; } };
  function warm() { if (done || !document.fonts || !document.fonts.load) return; done = 1; const c = navigator.connection; if (c && c.saveData) return; get(read() || { 'Gaegu|400': BASIC, 'Gaegu|700': BASIC, 'Nanum Pen Script|400': BASIC, 'Hi Melody|400': BASIC }); }
  function scan(root) { const M = {}, C = new Map(), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const p = n.parentElement; if (!p || !n.data.trim()) continue; let k = C.get(p);
      if (k === undefined) { const s = getComputedStyle(p), f = s.fontFamily.split(',')[0].replace(/["']/g, '').trim(); k = FAM.includes(f) ? f + '|' + (f === 'Gaegu' ? (+s.fontWeight >= 600 ? 700 : 400) : f === 'Cabin Sketch' ? 700 : 400) : ''; C.set(p, k); }
      if (k) { const S = M[k] || (M[k] = new Set()); for (const c of n.data) S.add(c); } }
    const O = {}; for (const k in M) if (M[k].size) O[k] = [...M[k]].sort().join(''); return O; }
  // 다 준비되면 끝나는 약속 (길어도 max 밀리초)
  function ready(root, max) { if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const M = scan(root); if (root.textContent.length > 400) { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} }
    return Promise.race([get(M), new Promise(r => setTimeout(r, max || 2500))]); }
  window.JamAlbumFont = { warm, ready, link };
})();
