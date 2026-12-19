/* market-price.js — 💰 장터 「🔎 시세 검색」 (3단계)
 *
 * market.js 가 시세 검색 탭을 처음 열 때 받음.
 * 템 이름 목록: 데이터 창고 data/track/items.json ([아이디, 이름] · 거래 가능한 템 전부)
 * 시세: 고른 템만 Universalis 에서 바로 받음 (한국 데이터센터 전체 매물 + 14일 판매 기록)
 * 판매자 · 구매자 이름은 받아도 화면에 안 씀 (다른 사람 이름이라서).
 */
(function () {
  'use strict';
  const UNI = 'https://universalis.app/api/v2', DAYS = 14;
  const RKEY = 'jamkeon.mkt.recent', LKEY = 'jamkeon.mkt.priceSel';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gil = v => v == null || !isFinite(v) ? '-' : Math.round(v).toLocaleString('ko-KR');
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const choKey = k => { let o = ''; for (const ch of k) { const c = ch.charCodeAt(0); o += c >= 0xac00 && c <= 0xd7a3 ? CHO[((c - 0xac00) / 588) | 0] : ch; } return o; };
  const JJ = { 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
  const skey = s => String(s).toLowerCase().replace(/\s/g, '').replace(/[ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ]/g, c => JJ[c]);
  const med = a => { if (!a.length) return null; const s = a.slice().sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const ago = t => { if (!t) return '기록 없음'; const s = Math.max(0, Date.now() / 1000 - t); return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; };
  const two = n => String(n).padStart(2, '0');

  const css = `
.mkp{--good:#1f9d55;--bad:#d93d42;--soft:#f4f2fa}
.mkp .sbox{position:relative;z-index:5}
.mkp .sbig{display:flex;align-items:center;gap:10px;padding:6px 6px 6px 18px;border-radius:20px;background:#fff;border:1.5px solid #cfc6ff;box-shadow:0 12px 32px -20px #4b3bd6;transition:border-color .2s,box-shadow .2s}
.mkp .sbig:focus-within{border-color:#7c6cf0;box-shadow:0 14px 36px -18px #4b3bd6}
.mkp .sbig>span{font-size:18px;color:#8d89a0}
.mkp .sbig input{all:unset;flex:1;min-width:0;font-size:17px;font-weight:600;padding:12px 0;color:var(--ink)}
.mkp .sbig input::-webkit-search-cancel-button{-webkit-appearance:none;display:none}
.mkp .sbig input::placeholder{color:#a09cb0;font-weight:500}
.mkp .sbig button{all:unset;cursor:pointer;font-size:13.5px;font-weight:650;padding:11px 18px;border-radius:14px;background:var(--ac);color:#fff;white-space:nowrap}
.mkp .sbig button.x{background:none;color:var(--sub);padding:8px 10px;font-size:15px}
.mkp .ac{position:absolute;left:0;right:0;top:calc(100% + 8px);padding:6px;max-height:min(420px,60vh);overflow:auto;background:#fff!important;animation:mkpIn .16s ease-out both}
.mkp .ac button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border-radius:12px;font-size:14.5px;font-weight:600}
.mkp .ac button.on,.mkp .ac button:hover{background:#efecff}
.mkp .ac mark{background:#ffe9b8;border-radius:4px;padding:0 1px;color:inherit}
.mkp .ac .hint{padding:8px 10px 4px;font-size:12px;color:var(--sub);font-weight:500}
.mkp .ic{width:44px;height:44px;border-radius:12px;flex:none;display:grid;place-items:center;font-size:20px;overflow:hidden;background:linear-gradient(135deg,#f1eefb,#e6e1f7)}
.mkp .ic.s{width:30px;height:30px;border-radius:8px;font-size:15px}
.mkp .recent{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:12px 0 16px;min-height:30px}
.mkp .lbl{font-size:12px;font-weight:600;color:var(--sub);margin-right:2px}
.mkp .chip{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:#fff;border-radius:999px;padding:4px 11px 4px 4px;font-size:12.5px;font-weight:600;color:#3b3650}
.mkp .chip .ic{width:22px;height:22px;border-radius:999px;font-size:12px}
.mkp .chip.plain{padding:5px 11px}
.mkp .chip:hover{border-color:#b9adff}
.mkp .hero{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(0,1fr));gap:12px;margin-bottom:14px}
.mkp .hero>div{padding:18px 20px;min-width:0}
.mkp .hero .k{font-size:12.5px;font-weight:600;color:var(--sub)}
.mkp .hero .v{font-size:28px;font-weight:750;letter-spacing:-.04em;margin-top:6px;font-variant-numeric:tabular-nums;line-height:1.1}
.mkp .hero .v small{font-size:14px;font-weight:600;color:var(--sub);margin-left:3px}
.mkp .hero .d{font-size:12.5px;font-weight:500;color:var(--sub);margin-top:6px;line-height:1.45}
.mkp .best{background:linear-gradient(135deg,#2b2350,#4b3bd6)!important;color:#fff;border:0!important}
.mkp .best .k,.mkp .best .d{color:#d9d3ff}.mkp .best .v{color:#8ff0b5}.mkp .best .v small{color:#d9d3ff}
.mkp .best .nm{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:19px;font-weight:700;letter-spacing:-.03em;min-width:0}
.mkp .best .nm span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mkp .best .ic{background:#ffffff26;box-shadow:inset 0 0 0 1px #fff4}
.mkp .grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:14px;align-items:start}
.mkp .pane{padding:18px 20px 20px;min-width:0}
.mkp .sec{font-size:14.5px;font-weight:700;margin:22px 0 10px;display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}
.mkp .sec:first-child{margin-top:0}
.mkp .sec small{font-weight:500;color:var(--sub);font-size:12px}
.mkp .cheap{display:grid;gap:6px}
.mkp .cheap>div{display:grid;grid-template-columns:28px minmax(70px,.8fr) minmax(0,1fr) 70px 110px;gap:10px;align-items:center;padding:11px 12px;border-radius:14px;background:var(--soft);font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}
.mkp .cheap>div.h{background:none;padding:0 12px 2px;font-size:12px;color:#8d89a0}
.mkp .cheap>div.top{background:#e3f6ea;box-shadow:inset 0 0 0 1.5px #9fdcb8}
.mkp .cheap b{font-size:16px;font-weight:750}
.mkp .cheap .wnc{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}
.mkp .no{font-weight:700;color:#a39fb3;text-align:center}.mkp .no.t{color:var(--gold)}
.mkp .r{text-align:right}
.mkp .hq{font-size:10.5px;font-weight:750;color:#9a6a00;background:#fff3cf;border-radius:6px;padding:1px 5px;margin-left:5px;vertical-align:2px}
.mkp .home{font-size:11px;font-weight:600;color:var(--sub);margin-left:4px}
.mkp .stab{display:grid;gap:4px}
.mkp .stab>div{display:grid;grid-template-columns:minmax(78px,.9fr) minmax(0,1fr) 96px 56px 74px;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}
.mkp .stab>div.h{font-size:12px;color:#8d89a0;padding:0 12px 2px}
.mkp .stab>div.win{background:#e3f6ea}
.mkp .stab i{display:block;height:10px;border-radius:5px;background:#cfc8f5;min-width:3px}
.mkp .stab .win i{background:#3fb873}
.mkp .stab small{display:block;color:var(--sub);font-weight:500;font-size:11.5px}
.mkp .stab .up{font-size:12px;color:var(--sub);font-weight:500}
.mkp .links{display:flex;gap:8px;flex-wrap:wrap}
.mkp .links button{all:unset;cursor:pointer;font-size:13px;font-weight:650;padding:8px 13px;border-radius:12px;background:#efecff;color:#3d2fb8}
.mkp .links button:hover{background:#e4dfff}
.mkp .links button.trk{background:var(--ac);color:#fff}.mkp .links button.trk.on{background:#dff6e8;color:#147a43}
.mkp .links button.fav{background:#fff8e1;color:#8a6200;box-shadow:inset 0 0 0 1px #f1d47a}.mkp .links button.fav.on{background:#ffe9a8;color:#6b4a00;box-shadow:inset 0 0 0 1px #e8bf45}
.mkp .note{font-size:12px;color:var(--sub);font-weight:500;line-height:1.6;margin-top:12px}
.mkp .chart{width:100%;height:auto;display:block;touch-action:pan-y;cursor:crosshair}
.mkp .ctip{position:absolute;left:0;top:0;pointer-events:none;background:#2b2640;color:#fff;font-size:12px;font-weight:600;line-height:1.35;padding:6px 10px;border-radius:9px;white-space:nowrap;box-shadow:0 6px 18px rgba(30,20,70,.22);z-index:5}
.mkp .ctip small{display:block;font-size:11px;font-weight:500;color:#cfc8f5}
.mkp .empty,.mkp .loading{padding:34px 20px;text-align:center;color:var(--sub);font-size:14px;line-height:1.7}
.mkp .welcome{padding:30px 26px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px 22px;align-items:center}
.mkp .welcome .big{font-size:44px}
.mkp .welcome h2{margin:0 0 6px;font-size:20px;font-weight:700;letter-spacing:-.03em}
.mkp .welcome p{margin:0;color:#4b4760;font-size:14px;line-height:1.65}
.mkp .btn2{all:unset;cursor:pointer;display:inline-block;padding:8px 14px;border-radius:999px;background:var(--ac);color:#fff;font-size:13px;font-weight:600}
.mkp .btn2.ghost{background:#fff;color:var(--ac);box-shadow:inset 0 0 0 1px var(--line)}
.mkp .spin{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #cfc6ff;border-top-color:#4b3bd6;animation:mkpSp .8s linear infinite;vertical-align:-2px;margin-right:8px}
@keyframes mkpSp{to{transform:rotate(360deg)}}
@keyframes mkpIn{from{opacity:0;transform:translateY(-4px)}}
.mkp .res.swap>*{animation:mkpUp .26s cubic-bezier(.2,.8,.2,1) both}.mkp .res.swap>:nth-child(2){animation-delay:.04s}
@keyframes mkpUp{from{opacity:0;transform:translateY(6px)}}
@media(prefers-reduced-motion:reduce){.mkp *{animation:none!important;transition:none!important}}
@media(max-width:1100px){.mkp .hero{grid-template-columns:repeat(2,minmax(0,1fr))}.mkp .hero .best{grid-column:1/-1}}
@media(max-width:960px){.mkp .grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){
  .mkp .sbig{padding-left:14px}.mkp .sbig input{font-size:16px}.mkp .sbig button{padding:10px 14px}
  .mkp .hero .v{font-size:22px}.mkp .hero>div{padding:15px 16px}.mkp .hero>div:nth-child(4){grid-column:1/-1;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.mkp .hero>div:nth-child(4) .v,.mkp .hero>div:nth-child(4) .d{margin-top:0}
  .mkp .pane{padding:16px 14px 18px}
  .mkp .cheap>div{grid-template-columns:22px minmax(0,.9fr) minmax(0,1fr) 54px;gap:8px;padding:10px}
  .mkp .cheap .tot{display:none}
  .mkp .stab>div{grid-template-columns:minmax(64px,.9fr) minmax(0,1fr) 84px 44px;gap:8px;padding:9px 8px}
  .mkp .stab .up{display:none}
  .mkp .welcome{grid-template-columns:minmax(0,1fr);padding:22px 18px}
}
@media(prefers-color-scheme:dark){
  .mkp{--soft:#262330}
  .mkp .sbig,.mkp .ac,.mkp .chip{background:#1f1d28!important;border-color:#3a3650}
  .mkp .ac button.on,.mkp .ac button:hover{background:#2e2950}
  .mkp .ic{background:linear-gradient(135deg,#2e2a40,#262236)}
  .mkp .cheap>div.top,.mkp .stab>div.win{background:#173826;box-shadow:inset 0 0 0 1.5px #2a6b45}
  .mkp .stab i{background:#4a4378}.mkp .chip{color:#c9c5d8}
  .mkp .links button{background:#2e2950;color:#cfc6ff}.mkp .links button.fav{background:#3b3214;color:#f2d27a;box-shadow:inset 0 0 0 1px #6b5a20}.mkp .links button.trk{color:#16151a}.mkp .links button.trk.on{background:#173826;color:#8fe0b1}
  .mkp .welcome p{color:#c9c5d8}.mkp .hq{background:#3a3020;color:#ffd56b}
  .mkp .sbig button:not(.x),.mkp .btn2{color:#16151a}
}
/* 글씨 가운데: 줄 높이 = 알약 높이. padding-top 은 배율 80·90·100·125% 에서 픽셀로 재어 고름 (기본 1.5px · 잰 결과 짝수 높이 작은 글씨는 0 이 맞음) */
.mkp .btn2.rf{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:23px;line-height:23px;padding:1.5px 10px 0;font-size:12px;white-space:nowrap;vertical-align:middle}
`;

  let A = null, host = null, st = null;
  let names = null, namesP = null, namesErr = null;
  let sel = load(LKEY, null), recent = load(RKEY, []), data = {}, acOpen = false, acList = [], acHi = 0, qv = '', swap = false;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  /* ---------- 템 이름 목록 ---------- */
  function loadNames() {
    return namesP || (namesP = Promise.all([A.getJSON('track/items.json'), A.getJSON('track/more.json').catch(() => [])]).then(([l1, l2]) => {
      const seen = new Set(l1.map(x => x[0])), list = l1.concat(l2.filter(x => !seen.has(x[0])));
      names = list.map(([id, n]) => { const k = skey(n); return { id, n, k, c: choKey(k) }; });
      names.byId = new Map(names.map(o => [o.id, o])); namesErr = null; return names;
    }).catch(e => { namesP = null; namesErr = e; throw e; }));
  }
  function search(q) {
    const k = skey(q); if (!k || !names) return [];
    const cho = /^[ㄱ-ㅎ]+$/.test(k), out = [];
    for (const o of names) {
      const hay = cho ? o.c : o.k, i = hay.indexOf(k); if (i < 0) continue;
      out.push([o, hay === k ? 0 : i === 0 ? 1 : 2]);
    }
    out.sort((a, b) => a[1] - b[1] || a[0].n.length - b[0].n.length || a[0].n.localeCompare(b[0].n, 'ko'));
    return out.slice(0, 14).map(x => x[0]);
  }
  function hl(name, q) {
    const k = skey(q); if (!k || /^[ㄱ-ㅎ]+$/.test(k)) return esc(name);
    // 띄어쓰기 무시하고 찾은 자리를 원래 이름 위에 표시
    const map = []; let flat = '';
    for (let i = 0; i < name.length; i++) if (!/\s/.test(name[i])) { map.push(i); flat += name[i].toLowerCase(); }
    const at = flat.indexOf(k); if (at < 0) return esc(name);
    const s = map[at], e = map[at + k.length - 1] + 1;
    return esc(name.slice(0, s)) + '<mark>' + esc(name.slice(s, e)) + '</mark>' + esc(name.slice(e));
  }

  /* ---------- 시세 (Universalis 바로) ---------- */
  async function fetchItem(id, M) {
    const meta = M || A.meta(), dc = encodeURIComponent(meta.dc || '한국');
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
    try {
      const [cur, hist] = await Promise.all([
        fetch(`${UNI}/${dc}/${id}?listings=100&entries=0`, { signal: ac.signal }).then(r => { if (r.status === 404) return { listings: [] }; if (!r.ok) throw new Error('시세 서버 응답 ' + r.status); return r.json(); }),
        fetch(`${UNI}/history/${dc}/${id}?entriesWithin=${DAYS * 86400}&entriesToReturn=999`, { signal: ac.signal }).then(r => r.ok ? r.json() : { entries: [] }).catch(() => ({ entries: [] }))
      ]);
      return digest(cur, hist, meta);
    } catch (e) { throw e.name === 'AbortError' ? new Error('시세 서버가 응답이 없어요') : e; }
    finally { clearTimeout(to); }
  }
  // 받은 걸 화면에 쓸 숫자로만 정리 (판매자 · 구매자 이름은 여기서 버림)
  function digest(cur, hist, meta) {
    const servers = (meta.servers || []).filter(s => s.key !== 'dc'), nameOf = {};
    servers.forEach(s => { nameOf[s.key] = s.name; });
    const wn = o => nameOf[String(o.worldID)] || o.worldName || '?';
    const FC = window.JamMarketFC && window.JamMarketFC.on() ? window.JamMarketFC : null; // 🏠 우리 부대: 부대원 집사면 닉네임만 남김
    const L = (cur.listings || []).map(o => ({ w: String(o.worldID), wn: wn(o), p: o.pricePerUnit, q: o.quantity, hq: !!o.hq, fc: FC ? FC.who(o.retainerName, wn(o)) : null })).sort((a, b) => a.p - b.p);
    const now = Date.now() / 1000, H = (hist.entries || []).filter(o => o.timestamp >= now - DAYS * 86400).map(o => ({ w: String(o.worldID), p: o.pricePerUnit, q: o.quantity, hq: !!o.hq, t: o.timestamp }));
    const worlds = servers.map(s => {
      const l = L.filter(o => o.w === s.key), h = H.filter(o => o.w === s.key), nq = l.filter(o => !o.hq), hq = l.filter(o => o.hq);
      const up = (cur.worldUploadTimes || {})[s.key];
      return { key: s.key, name: s.name, home: !!s.home, min: l.length ? l[0].p : null, minNq: nq.length ? nq[0].p : null, minHq: hq.length ? hq[0].p : null, count: l.length, sold: med(h.map(o => o.p)), up: up ? up / 1000 : null };
    });
    // 날짜별 (오늘 포함 14일) 판매 중앙값 · 판매 개수
    const days = [], dayKey = t => { const d = new Date(t * 1000); return `${two(d.getMonth() + 1)}/${two(d.getDate())}`; };
    for (let i = DAYS - 1; i >= 0; i--) days.push(dayKey(now - i * 86400));
    const by = {}; H.forEach(o => { const k = dayKey(o.t); (by[k] = by[k] || []).push(o); });
    const trend = { d: days, m: days.map(k => by[k] ? med(by[k].map(o => o.p)) : null), u: days.map(k => by[k] ? by[k].reduce((a, o) => a + o.q, 0) : 0) };
    const units = H.reduce((a, o) => a + o.q, 0), withMin = worlds.filter(w => w.min != null);
    const best = withMin.length ? withMin.reduce((a, w) => (w.min < a.min ? w : a)) : null;
    const t = new Date();
    const fcM = L.filter(o => o.fc && !o.fc.me), fcBy = new Map(); fcM.forEach(o => { const k = o.fc.nick + '|' + o.wn; if (!fcBy.has(k)) fcBy.set(k, { nick: o.fc.nick, wn: o.wn, p: o.p }); });
    return { L, cheap: L.slice(0, 5), fcMates: [...fcBy.values()], fcMine: L.filter(o => o.fc && o.fc.me).length, worlds, best, home: worlds.find(w => w.home) || null, total: L.length, hqCount: L.filter(o => o.hq).length,
      sold: med(H.map(o => o.p)), perDay: units / DAYS, sales: H.length, trend, at: `${two(t.getHours())}:${two(t.getMinutes())}`, atTs: Date.now() };
  }

  /* ---------- 그리기 ---------- */
  let CW = 360, chartTr = null, chartGeo = null, rzT = 0;
  function fitChart() {
    const sv = host && host.querySelector('svg.chart'); if (!sv || !chartTr) return;
    const pe = sv.parentElement, cs = getComputedStyle(pe), w = Math.floor(pe.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)); if (w > 120 && Math.abs(w - CW) > 4) { CW = w; sv.outerHTML = chart(chartTr); }
    bindChart();
  }
  // 마우스 대면(폰은 누르면) 그날 가격·팔린 개수 말풍선
  function bindChart() {
    const sv = host && host.querySelector('svg.chart'); if (!sv || sv._hov || !chartTr || !chartGeo) return; sv._hov = 1;
    const tr = chartTr, G = chartGeo, pe = sv.parentElement;
    if (getComputedStyle(pe).position === 'static') pe.style.position = 'relative';
    let tip = pe.querySelector(':scope > .ctip'); if (!tip) { tip = document.createElement('div'); tip.className = 'ctip'; pe.appendChild(tip); } tip.hidden = true;
    const hl = sv.querySelector('.hov line'), hc = sv.querySelector('.hov circle'), hg = sv.querySelector('.hov');
    const hide = () => { tip.hidden = true; hg.style.display = 'none'; };
    const show = e => {
      const r = sv.getBoundingClientRect(); if (!r.width) return;
      const k = r.width / G.W, x = (e.clientX - r.left) / k;
      const i = G.n === 1 ? 0 : Math.max(0, Math.min(G.n - 1, Math.round((x - G.pl) / (G.W - G.pl - G.pr) * (G.n - 1))));
      const v = tr.m[i], u = tr.u[i] || 0, cx = G.X(i), cy = v == null ? null : G.Y(v);
      hg.style.display = ''; hl.setAttribute('x1', cx); hl.setAttribute('x2', cx);
      if (cy == null) hc.style.display = 'none'; else { hc.style.display = ''; hc.setAttribute('cx', cx); hc.setAttribute('cy', cy); }
      tip.innerHTML = `${esc(tr.d[i])} · ${v == null ? '안 팔림' : gil(v) + ' 길'}<small>${v == null ? '이날 거래 없음' : '그날 판매 중간값 · ' + u + '개 팔림'}</small>`;
      tip.hidden = false;
      const pr = pe.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      const ax = r.left - pr.left - pe.clientLeft + pe.scrollLeft + cx * k, ay = r.top - pr.top - pe.clientTop + pe.scrollTop + (cy == null ? G.pt : cy) * k;
      const lx = pe.scrollLeft + Math.max(4, Math.min(pe.clientWidth - tw - 4, ax - pe.scrollLeft - tw / 2));
      let ty = ay - th - 10; if (ty < pe.scrollTop) ty = ay + 12;
      tip.style.transform = `translate(${lx}px,${ty}px)`;
    };
    sv.addEventListener('pointermove', show); sv.addEventListener('pointerdown', show);
    sv.addEventListener('pointerleave', hide); sv.addEventListener('pointercancel', hide);
  }
  addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(fitChart, 150); });
  function chart(tr) {
    if (!tr || !tr.m.some(v => v != null)) return '<div class="empty" style="padding:16px">최근 14일 동안 팔린 기록이 없어요.</div>';
    chartTr = tr;
    // 칸 실제 폭(CW)으로 그림 → 넓은 화면에서도 글자 크기 그대로 (fitChart 가 폭 바뀌면 다시 그림)
    const W = CW, H = 170, pl = 8, pr = 8, pt = 22, pb = 34, gap = 18, n = tr.d.length, ms = tr.m.filter(v => v != null);
    let lo = Math.min(...ms), hi = Math.max(...ms); if (hi === lo) { hi *= 1.05; lo *= 0.95; } if (hi === lo) hi = lo + 1;
    const umax = Math.max(1, ...tr.u), X = i => pl + (W - pl - pr) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => pt + (H - pt - pb - gap) * (1 - (v - lo) / (hi - lo));
    const pts = tr.m.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = pts.length > 1 ? `${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - pb} L${pts[0][0].toFixed(1)} ${H - pb}Z` : '';
    const bw = Math.max(3, (W - pl - pr) / n * 0.5);
    const bars = tr.u.map((u, i) => u ? `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${(H - pb + 14 - 12 * u / umax).toFixed(1)}" width="${bw.toFixed(1)}" height="${(12 * u / umax).toFixed(1)}" rx="1.5" fill="#cfc8f5"/>` : '').join('');
    chartGeo = { W, H, pl, pr, pt, n, X, Y };
    const last = pts[pts.length - 1], imax = tr.m.indexOf(Math.max(...ms)), imin = tr.m.indexOf(Math.min(...ms));
    const lab = (i, v, up) => `<text x="${Math.min(W - 4, Math.max(4, X(i))).toFixed(1)}" y="${(Y(v) + (up ? -6 : 14)).toFixed(1)}" font-size="10.5" font-weight="600" fill="${up ? '#1f9d55' : '#d93d42'}" text-anchor="${X(i) < 40 ? 'start' : X(i) > W - 40 ? 'end' : 'middle'}">${gil(v)}</text>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="날짜별 판매가 추이"><defs><linearGradient id="mkpG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c6cf0" stop-opacity=".28"/><stop offset="1" stop-color="#7c6cf0" stop-opacity="0"/></linearGradient></defs>
      <line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="#e7e4ef"/>${area ? `<path d="${area}" fill="url(#mkpG)"/>` : ''}<path d="${line}" fill="none" stroke="#5b4be0" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" fill="#5b4be0"/>`).join('')}<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4.5" fill="#5b4be0" stroke="#fff" stroke-width="2"/>
      ${ms.length > 1 ? lab(imax, tr.m[imax], true) + (imin !== imax ? lab(imin, tr.m[imin], false) : '') : ''}${bars}
      <text x="${pl}" y="${H - 4}" font-size="10.5" font-weight="500" fill="#8d89a0">${esc(tr.d[0])}</text><text x="${W - pr}" y="${H - 4}" font-size="10.5" font-weight="500" fill="#8d89a0" text-anchor="end">${esc(tr.d[n - 1])}</text>
      <text x="${W / 2}" y="${H - 4}" font-size="10" font-weight="500" fill="#a7a3b8" text-anchor="middle">막대 = 그날 팔린 개수</text>
      <g class="hov" style="display:none;pointer-events:none"><line x1="0" x2="0" y1="${pt - 6}" y2="${H - pb}" stroke="#5b4be0" stroke-opacity=".35" stroke-dasharray="3 3"/><circle r="5" fill="#fff" stroke="#5b4be0" stroke-width="2.4"/></g></svg>`;
  }
  const ico = (id, cls, big) => `<span class="ic${cls ? ' ' + cls : ''}" aria-hidden="true">${A.icon(id, '📦', big)}</span>`;
  const nm = id => (names && names.byId.get(id) || {}).n || (sel && sel.id === id ? sel.n : '') || '#' + id;
  function recentHtml() {
    if (!recent.length) return '<div class="recent"><span class="lbl">이름 일부나 초성(ㅁㄱㄹ)으로도 찾아요 · 거래 가능한 템 전부</span></div>';
    return `<div class="recent"><span class="lbl">최근 본 것</span>${recent.map(o => `<button type="button" class="chip" data-pick="${o.id}">${ico(o.id)}${esc(o.n)}</button>`).join('')}<button type="button" class="chip plain" data-rclear="1">✕ 지우기</button></div>`;
  }
  function craftLink(id) {
    const C = window.JamMarketCraft, ds = C && C.dataset && C.dataset();
    const row = ds && ds.rows && ds.rows.find(r => r.item === id);
    if (row) return `<button type="button" data-craft="${esc(row.name)}">⚒ 제작 수익에서 보기</button>`;
    if (ds && ds.rows) return '';
    return `<button type="button" data-craft="${esc(nm(id))}">⚒ 만들어 팔면? 제작 수익에서 찾기</button>`;
  }
  // 📈 재료 트래킹에 담기 (이미 있으면 ✓)
  // ☆ 즐겨찾기 (만들 수 있는 템이면 완성품으로, 아니면 그냥 템으로) → ⭐ 즐겨찾기 탭
  function craftRow(id) { const C = window.JamMarketCraft, ds = C && C.dataset && C.dataset(); return ds && ds.rows ? ds.rows.find(r => r.item === id && r.id < 10000000) || null : null; }
  function favBtn() {
    if (!A.track || !A.track.fav || !A.track.fav.hasItem || !sel) return '';
    const on = A.track.fav.hasItem(sel.id);
    return `<button type="button" class="fav${on ? ' on' : ''}" data-fav="1" aria-pressed="${on}" title="⭐ 즐겨찾기 탭에 담기">${on ? '★ 즐겨찾기' : '☆ 즐겨찾기'}</button>`;
  }
  function trkBtn() { if (!A.track || !sel) return ''; const on = A.track.has(sel.id); return `<button type="button" class="trk${on ? ' on' : ''}" data-trk="1">${on ? '✓ 트래킹 중 · 보러 가기' : '📈 재료 트래킹에 담기'}</button>`; }
  function resHtml() {
    if (!sel) return `<div class="card welcome"><div class="big">🔎</div><div><h2>어떤 템 시세가 궁금해요?</h2><p>위에 이름을 치면 한국 서버 5곳의 지금 매물을 바로 받아 와요. 제일 싼 매물 5개, 서버별 최저가 · 매물 수, 최근 14일 판매가까지 한 번에 보여 줘요.</p></div></div>`;
    const D = data[sel.id];
    if (!D || D.loading) return `<div class="card loading"><span class="spin"></span>${esc(sel.n)} 시세 받는 중…</div>`;
    if (D.err) return `<div class="card empty">시세를 못 받았어요.<br><small>${esc(D.err)}</small><br><button type="button" class="btn2" data-refresh="1" style="margin-top:10px">다시 시도</button></div>`;
    const R = D.r, b = R.best, h = R.home;
    const cheaper = b && h && h.min != null && h !== b ? h.min - b.min : 0;
    const mx = Math.max(1, ...R.worlds.map(w => w.min || 0));
    const link = craftLink(sel.id);
    return `<div class="hero">
        <div class="card best"><div class="k">💸 제일 싼 곳</div><div class="nm">${ico(sel.id, '', true)}<span>${esc(sel.n)}</span></div>
          ${b ? `<div class="v">${gil(b.min)}<small>길 · ${esc(b.name)}</small></div><div class="d">${cheaper > 0 ? `${esc(h.name)}(기본 서버)보다 ${gil(cheaper)}길 쌈` : h && h === b ? '기본 서버가 제일 싸요' : '지금 매물 중 최저가'}</div>` : '<div class="v" style="font-size:20px;color:#fff">지금 매물 없음</div><div class="d">한국 서버 5곳 모두 올라온 게 없어요</div>'}</div>
        <div class="card"><div class="k">📦 전체 매물</div><div class="v">${gil(R.total)}<small>건</small></div><div class="d">서버 ${R.worlds.length}곳 합계${R.hqCount ? ` · HQ ${R.hqCount}건` : ''}</div></div>
        <div class="card"><div class="k">🧾 최근 판매가</div><div class="v">${R.sold == null ? '-' : gil(R.sold)}${R.sold == null ? '' : '<small>길</small>'}</div><div class="d">${DAYS}일 판매 ${gil(R.sales)}건 중간값 · 하루 ${R.perDay >= 10 ? Math.round(R.perDay) : R.perDay.toFixed(1)}개 팔림</div></div>
        <div class="card"><div class="k">⏱ 시세 받은 때</div><div class="v" style="font-size:22px">${esc(R.at)}</div><div class="d">실시간 · <button type="button" class="btn2 ghost rf" data-refresh="1">⟳ 새로</button></div></div>
      </div>
      <div class="grid">
        <div class="card pane"><div class="sec">💸 제일 싼 매물 5개 <small>서버 상관없이 싼 순 · 판매자 이름은 안 보여줘요</small></div>
          ${R.fcMates && R.fcMates.length ? `<div class="fcw"><i aria-hidden="true">🏠</i><span>부대원 ${new Set(R.fcMates.map(m => m.nick)).size}명이 이미 팔고 있어요 · ${R.fcMates.slice(0, 4).map(m => `${esc(m.nick)}(${esc(m.wn)} ${gil(m.p)})`).join(' · ')}${R.fcMates.length > 4 ? ' …' : ''}</span></div>` : ''}
          ${R.cheap.length ? `<div class="cheap"><div class="h"><span></span><span>서버</span><span>개당</span><span class="r">수량</span><span class="r tot">합계</span></div>
          ${R.cheap.map((c, i) => `<div class="${i === 0 ? 'top' : ''}"><span class="no${i < 3 ? ' t' : ''}">${i + 1}</span><span class="wnc">${esc(c.wn)}${c.fc ? `<span class="fcb${c.fc.me ? ' me' : ''}">🏠 ${c.fc.me ? '내 매물' : esc(c.fc.nick)}</span>` : ''}</span><b>${gil(c.p)}${c.hq ? '<span class="hq">HQ</span>' : ''}</b><span class="r">${gil(c.q)}개</span><span class="r tot">${gil(c.p * c.q)}</span></div>`).join('')}</div>` : '<div class="empty" style="padding:16px">지금 올라온 매물이 없어요.</div>'}
          <div class="sec">시세 흐름 <small>${DAYS}일 · 한국 전체 · 날마다 판매 중간값</small></div>${chart(R.trend)}</div>
        <div class="card pane"><div class="sec">🗺 서버별 <small>최저가 · 매물 수 · 매물 올라온 때</small></div>
          <div class="stab"><div class="h"><span>서버</span><span></span><span class="r">최저가</span><span class="r">매물</span><span class="r up">갱신</span></div>
          ${R.worlds.map(w => `<div class="${b && w === b ? 'win' : ''}"><span>${b && w === b ? '👑 ' : ''}${esc(w.name)}${w.home ? '<span class="home">기본</span>' : ''}</span><i style="width:${w.min ? Math.round(w.min / mx * 100) : 0}%"></i><span class="r"><b>${gil(w.min)}</b>${w.minHq != null && w.minNq != null ? `<small>HQ ${gil(w.minHq)}</small>` : w.minHq != null ? '<small>HQ만</small>' : ''}</span><span class="r">${w.count}건</span><span class="r up">${esc(ago(w.up))}</span></div>`).join('')}</div>
          <div class="note">「갱신」은 그 서버 매물 정보가 마지막으로 올라온 때예요. 오래됐으면 지금 게임이랑 다를 수 있어요.${R.worlds.some(w => w.sold != null) ? ` · 서버별 최근 판매가: ${R.worlds.filter(w => w.sold != null).map(w => `${esc(w.name)} ${gil(w.sold)}`).join(' · ')}` : ''}</div>
          <div class="sec">이 템 지켜보기${link ? ' · 돈 벌기' : ''} <small>📈 담으면 쌀 때를 알려 줘요</small></div><div class="links">${favBtn()}${sel && window.JamMarketFC && window.JamMarketFC.sellBtn ? window.JamMarketFC.sellBtn(sel.id) : ''}${trkBtn()}${link}</div></div>
      </div>`;
  }
  function acHtml() {
    if (!acOpen || !qv) return '';
    if (!names) return `<div class="card ac"><div class="hint">${namesErr ? '템 이름 목록을 못 받았어요 · ' + esc(namesErr.message) : '<span class="spin"></span>템 이름 목록 받는 중… (처음 한 번)'}</div></div>`;
    if (!acList.length) return `<div class="card ac"><div class="hint">「${esc(qv)}」 이름의 거래 가능한 템이 없어요.</div></div>`;
    return `<div class="card ac" role="listbox">${acList.map((o, i) => `<button type="button" role="option" class="${i === acHi ? 'on' : ''}" data-pick="${o.id}" aria-selected="${i === acHi}">${ico(o.id, 's')}<span>${hl(o.n, qv)}</span></button>`).join('')}<div class="hint">↑↓ 로 고르고 Enter · 초성(ㄱㅎㅇㅇ)으로도 찾아요</div></div>`;
  }
  // 검색칸은 처음 한 번만 만들고 그다음엔 절대 다시 안 그림 (다시 그리면 한글 조합 중인 글자가 끊김)
  function draw() {
    if (!host || !host.isConnected || !A.meta()) return;
    if (!host.querySelector('.mkp .sbox')) {
      host.innerHTML = `<div class="mkp"><div class="sbox"><label class="sbig"><span aria-hidden="true">🔎</span><input type="search" autocomplete="off" enterkeyhint="search" placeholder="템 이름 · 초성으로 시세 찾기 (예: 암흑물질, ㅇㅎㅁㅈ)" value="${esc(qv)}" aria-label="시세 찾을 템 이름" aria-autocomplete="list"><button type="button" class="x" data-qx="1" aria-label="지우기"${qv ? '' : ' hidden'}>✕</button><button type="button" data-go="1">검색</button></label><div class="acw"></div></div>
        <div class="recentw"></div><div class="res"></div></div>`;
    }
    syncX(); drawAc();
    host.querySelector('.recentw').innerHTML = recentHtml();
    const res = host.querySelector('.res'); res.innerHTML = resHtml();
    res.classList.remove('swap'); if (swap && !RM) { void res.offsetWidth; res.classList.add('swap'); }
    swap = false;
    fitChart();
  }
  function syncX() { const x = host && host.querySelector('.sbig .x'); if (x) x.hidden = !qv; }
  function drawAc() { const w = host && host.querySelector('.acw'); if (w) w.innerHTML = acHtml(); }

  function pick(id) {
    const o = names && names.byId.get(id) || recent.find(r => r.id === id) || (sel && sel.id === id ? sel : null);
    if (!o) return;
    sel = { id: o.id, n: o.n }; save(LKEY, sel);
    recent = [sel].concat(recent.filter(r => r.id !== sel.id)).slice(0, 8); save(RKEY, recent);
    acOpen = false; qv = ''; swap = true;
    const inp = host && host.querySelector('.sbig input'); if (inp) { inp.value = ''; inp.blur(); }
    const D = data[sel.id];
    if (!D || D.err || Date.now() - (D.r ? D.r.atTs : 0) > 5 * 60e3) refresh();
    else draw();
  }
  function refresh() {
    if (!sel) return; const id = sel.id;
    data[id] = { loading: true }; draw();
    fetchItem(id).then(r => { data[id] = { r }; if (sel && sel.id === id) { swap = true; draw(); } }, e => { data[id] = { err: e.message || String(e) }; if (sel && sel.id === id) draw(); });
  }

  /* ---------- 이벤트 ---------- */
  let qT = 0, enterAfter = false;
  function enter() {
    clearTimeout(qT);
    if (!names || !qv) return;
    const list = search(qv); acList = list;
    const o = list[acHi] || list[0]; if (o) pick(o.id); else { acOpen = true; drawAc(); }
  }
  function bind() {
    host.addEventListener('click', e => {
      const t = e.target;
      const p = t.closest('[data-pick]'); if (p) { pick(+p.dataset.pick); return; }
      if (t.closest('[data-go]')) { if (acList[acHi]) pick(acList[acHi].id); else { const i = host.querySelector('.sbig input'); if (i) i.focus(); } return; }
      if (t.closest('[data-qx]')) { qv = ''; acOpen = false; const i = host.querySelector('.sbig input'); if (i) { i.value = ''; i.focus(); } syncX(); drawAc(); return; }
      if (t.closest('[data-rclear]')) { recent = []; save(RKEY, recent); draw(); return; }
      if (t.closest('[data-refresh]')) { refresh(); return; }
      const c = t.closest('[data-craft]'); if (c) { A.go('craft', { q: c.dataset.craft }); return; }
      if (t.closest('[data-fav]') && sel && A.track && A.track.fav) {
        const r = craftRow(sel.id), on = A.track.fav.hasItem(sel.id);
        if (r && !(on && !A.track.fav.has(r.id))) A.track.fav.toggle({ rid: r.id, item: r.item, n: r.name });
        else A.track.fav.toggleItem({ id: sel.id, n: sel.n, k: 'item' });
        draw(); return;
      }
      if (t.closest('[data-trk]') && sel && A.track) { if (A.track.has(sel.id)) A.go('track', { sel: sel.id }); else { A.track.add({ id: sel.id, n: sel.n, qty: 99, from: '🔎 시세 검색' }); draw(); } return; }
    });
    host.addEventListener('input', e => {
      if (!e.target.matches('.sbig input')) return;
      qv = e.target.value.trim(); acOpen = true;
      syncX();
      if (!names) { drawAc(); loadNames().then(() => { acList = search(qv); acHi = 0; drawAc(); }, () => drawAc()); return; }
      clearTimeout(qT); qT = setTimeout(() => { acList = search(qv); acHi = 0; drawAc(); }, 90);
    });
    host.addEventListener('keydown', e => {
      if (!e.target.matches('.sbig input')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!acList.length) return; e.preventDefault(); acOpen = true; acHi = (acHi + (e.key === 'ArrowDown' ? 1 : -1) + acList.length) % acList.length; drawAc(); const on = host.querySelector('.ac .on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); if (e.isComposing || e.keyCode === 229) { enterAfter = true; return; } enter(); }
      else if (e.key === 'Escape') { acOpen = false; drawAc(); }
    });
    // 한글 조합 중에 Enter → 조합이 끝난 뒤에 검색 (한 번만 눌러도 되게)
    host.addEventListener('compositionend', e => { if (enterAfter && e.target.matches('.sbig input')) { enterAfter = false; setTimeout(() => { qv = e.target.value.trim(); enter(); }, 0); } });
    host.addEventListener('focusin', e => { if (e.target.matches('.sbig input')) { loadNames().catch(() => {}); if (qv) { acOpen = true; drawAc(); } } });
    document.addEventListener('click', e => { if (acOpen && host && host.isConnected && !e.target.closest('.mkp .sbox')) { acOpen = false; drawAc(); } });
  }
  function mount(el, api) {
    A = api; addCss();
    if (host !== el) { host = el; bind(); }
    // 다른 탭(⭐ 즐겨찾기 🔎)에서 「이 템 시세 보기」로 들어옴
    const p = A.pending && A.pending('price');
    if (p && p.id) { const o = { id: +p.id, n: p.n || '#' + p.id }; sel = o; save(LKEY, sel); recent = [sel].concat(recent.filter(r => r.id !== sel.id)).slice(0, 8); save(RKEY, recent); swap = true; const D = data[sel.id]; if (D && !D.loading && (D.err || Date.now() - (D.r ? D.r.atTs : 0) > 5 * 60e3)) delete data[sel.id]; }
    draw();
    if (A.icons && !A.iconsReady()) A.icons().then(draw);
    if (sel && !data[sel.id]) refresh();
  }
  // 채집 도우미 상세 창이 템 하나의 시세만 물어볼 때 (화면 없이 숫자만 · meta = JamMarket.meta())
  window.JamMarketPrice = { mount, quote: (id, meta) => fetchItem(id, meta) };
})();
