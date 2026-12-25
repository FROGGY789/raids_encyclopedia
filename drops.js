/* 🎁 드랍템 — 공략 화면 페이즈 알약 맨 끝 한 칸 (던전 · 토벌전 · 레이드 · 연합 · 절)
 *   window.JamDrops.mount(el, 공략 id) / unmount() — index.html 이 「드랍템」 알약을 처음 누를 때 이 파일을 받아 부름
 *   어떤 공략에 자료가 있는지: data/drops/index.json (공략을 열 때 index.html 이 받음 → 있는 곳에만 알약)
 *   자료: data/drops/<공략 id>.json (tools/drops-build.py — 모양 설명은 그 파일 머리글) · 누를 때만 받음
 *   사진: assets/drops/<사진>.webp (tools/drops-photos.py · 280px) · 손을 댈 때(폰은 누를 때)만 받음 — 맨 위 한 벌 줄만 바로
 *   모양: A 상자 장부(보스 · 상자마다 한 줄) + 한 벌이 직업군마다 다 나오는 곳만 맨 위에 옷 줄
 *   장터 값: 장터 · 제작수첩과 같은 시세(최근 거래 평균 · 장터 「기준 서버」) — 이 칸을 열 때만 100개씩 받아 10분 보관 · 못 파는 템은 「장터 거래 불가」
 *   권한: 공략일지의 한 칸 → notes · notes.view 를 그대로 따름 (저장하는 것 없음)
 */
(() => {
  'use strict';
  if (window.JamDrops) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const ICO = n => { const s = String(n || 0).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SL = ['그 밖', '무기', '머리', '몸통', '손', '다리', '발', '귀걸이', '목걸이', '팔찌', '반지'], ORD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0];
  const cache = {};
  let host = null, D = null, id = '', pop = null, dim = null, css = null, onEl = null, FROM = {};

  const CSS = `
.jdr{font-size:14px;word-break:keep-all;color:var(--ink);padding-top:4px;--dye:color-mix(in srgb,var(--accent) 72%,#4a35b8)}
.jdr button,.jdr-pop button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}
.jdr button:focus-visible,.jdr-pop button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.jdr-hd{display:flex;justify-content:space-between;align-items:flex-end;gap:10px 20px;flex-wrap:wrap}
.jdr-ph{display:flex;gap:14px}.jdr-ph>i{flex:0 0 4px;border-radius:4px;background:var(--accent)}
.jdr-ph small{display:block;font:400 9.5px/1.4 'JetBrains Mono',monospace;letter-spacing:.14em;color:var(--sub);white-space:nowrap}
.jdr-ph h2{margin:2px 0 0;font-size:26px;line-height:1.2;font-weight:600;letter-spacing:-.03em;white-space:nowrap}
.jdr-lg{display:flex;gap:4px 16px;flex-wrap:wrap;font-size:12.5px;color:var(--sub)}.jdr-lg span{display:inline-flex;gap:6px;align-items:center;white-space:nowrap}
.jdr-dy,.jdr-pop .jdr-dy{display:inline-flex;gap:3px;align-items:center;flex:none;vertical-align:middle}.jdr-dy b{display:block;width:9px;height:9px;border-radius:50%;background:var(--dye)}
.jdr-dy.d0 b{background:linear-gradient(135deg,transparent 43%,var(--rim) 43%,var(--rim) 57%,transparent 57%);box-shadow:inset 0 0 0 1.2px var(--rim)}
.jdr-pt{margin:14px 0 0;font-size:13.5px;line-height:1.7}.jdr-pt b{font-weight:650}.jdr-pt span{color:var(--sub)}.jdr-pt i{font-style:normal}
.jdr-ic{display:block;flex:none;width:38px;height:38px;border-radius:8px;overflow:hidden;background:var(--floor);box-shadow:0 1px 2px rgba(20,18,30,.28)}.jdr-ic img{display:block;width:100%;height:100%}
/* 옷 줄: 직업군 한 벌이 나란히 */
.jdr-lk{display:flex;margin:16px 0 0;overflow-x:auto;scrollbar-width:none}.jdr-lk::-webkit-scrollbar{display:none}
.jdr-lk.many{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:20px 0}.jdr-fg{flex:1 1 0;min-width:122px;max-width:220px}
.jdr-fp{position:relative;height:300px;background:#777776;overflow:hidden}.jdr-fp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 25%}
.jdr-fp u{position:absolute;left:0;right:0;bottom:0;padding:26px 10px 9px;background:linear-gradient(transparent,rgba(24,24,28,.8));color:#fff;font-size:12px;line-height:1.45;font-weight:600;text-decoration:none;opacity:0;transition:opacity .15s}.jdr-fg.hot .jdr-fp u{opacity:1}
.jdr-fp u s{display:block;text-decoration:none;font-weight:500;opacity:.86;white-space:nowrap}
.jdr-fg h4{margin:9px 8px 0 0;font-size:14.5px;line-height:1.3;font-weight:650;letter-spacing:-.02em;white-space:nowrap}.jdr-fg p{margin:1px 8px 0 0;font-size:11.5px;line-height:1.5;min-height:17px;color:var(--sub);letter-spacing:-.02em}.jdr-fg p span{white-space:nowrap}
.jdr-fi{display:flex;gap:3px;margin:7px 0 0}.jdr-fi .jdr-ic{width:21px;height:21px;border-radius:5px}.jdr-fi button.on .jdr-ic,.jdr-fi button:hover .jdr-ic{box-shadow:0 0 0 1.5px var(--bg),0 0 0 3px var(--accent)}
/* 상자 장부 */
.jdr-bxs{margin-top:18px}.jdr-bx{display:grid;grid-template-columns:190px minmax(0,1fr);gap:0 24px;padding:20px 0 18px;border-top:1px solid var(--line)}.jdr-bxs>.jdr-bx:first-child{border-top:2px solid var(--ink)}
.jdr-bx h3{margin:0;font-size:17px;line-height:1.35;font-weight:650;letter-spacing:-.025em}.jdr-bx h3 span{white-space:nowrap}
.jdr-w{margin:4px 0 0;font-size:12.5px;line-height:1.7;color:var(--sub)}.jdr-w span{display:block;white-space:nowrap}.jdr-w b{color:var(--ink);font-weight:700}
.jdr-src{display:flex;gap:10px;align-items:flex-start}.jdr-src .jdr-ic{margin-top:1px}.jdr-src h3{font-size:14.5px}
.jdr-gh{margin:26px 0 12px;font-size:19px;font-weight:650;letter-spacing:-.025em}.jdr-gh+.jdr-bx{border-top:2px solid var(--ink)}
.jdr-r{display:grid;gap:6px;align-content:start}
.jdr-sl{display:grid;grid-template-columns:52px minmax(0,1fr)}.jdr-sl>span{font-size:12.5px;color:var(--sub);line-height:42px;white-space:nowrap}
.jdr-gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(264px,1fr));gap:2px 12px}
.jdr-it{display:flex;align-items:center;gap:10px;height:42px;min-width:0;white-space:nowrap}.jdr-it .t{font-size:14px;font-weight:500;letter-spacing:-.015em;white-space:nowrap}
.jdr-it .t small{display:block;margin-top:-1px;font-size:11.5px;line-height:1.35;font-weight:400;color:var(--sub);letter-spacing:-.01em}.jdr-pr{font-style:normal;font-variant-numeric:tabular-nums}.jdr-pr:empty{display:inline-block;min-height:1em}.jdr-pr.on{color:color-mix(in srgb,#a86a00 86%,var(--ink));font-weight:650}.jdr-it.w{grid-column:span 2}.jdr-it:hover .t,.jdr-it.on .t{text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--accent);text-decoration-thickness:2px}
.jdr-it.on .jdr-ic,.jdr-it:hover .jdr-ic,.jdr-sm:hover .jdr-ic,.jdr-sm.on .jdr-ic{box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--accent)}
.jdr-fx{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:20px;line-height:20px;padding:0 8px;border-radius:5px;background:var(--floor);color:var(--ink);font-size:11.5px;font-weight:600;white-space:nowrap}
.jdr-sa{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;min-height:32px;font-size:13.5px}.jdr-sa b{font-weight:600}.jdr-sa em{font-style:normal;color:var(--sub)}.jdr-sa .q{display:flex;gap:4px;flex-wrap:wrap}.jdr-sm .jdr-ic{width:26px;height:26px;border-radius:6px}
.jdr-ct{margin:0 0 2px;font-size:13.5px;line-height:1.6;font-weight:600}.jdr-ct span{font-weight:500;color:var(--sub)}.jdr-r>*+.jdr-ct{margin-top:10px}
.jdr-nt{margin:24px 0 0;padding-top:14px;border-top:1px solid var(--line);font-size:13px;line-height:1.7;color:var(--sub)}
.jdr-ld{padding:26px 0;font-size:14px;color:var(--sub)}
/* 착용 외형 창 */
.jdr-pop{position:fixed;z-index:9000;width:252px;box-sizing:border-box;background:var(--bg);color:var(--ink);border-radius:12px;overflow:hidden;box-shadow:0 18px 44px -10px rgba(24,20,44,.42),0 0 0 1px var(--line);pointer-events:none;display:none;word-break:keep-all;font-size:13px;--dye:color-mix(in srgb,var(--accent) 72%,#4a35b8)}
.jdr-pop .p{position:relative;height:300px;background:#777776;display:grid;place-items:center;overflow:hidden}.jdr-pop .p>img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 25%}
.jdr-pop.sq .p{height:252px}.jdr-pop.no .p{height:132px;background:var(--floor);align-content:center;gap:8px;color:var(--sub);font-size:12.5px}.jdr-pop.no .jdr-ic{width:64px;height:64px;border-radius:12px}
.jdr-pop .x{padding:12px 14px 13px}.jdr-pop .n{font-size:15px;line-height:1.4;font-weight:650;letter-spacing:-.02em}.jdr-pop .r{margin-top:4px;font-size:12.5px;line-height:1.65;color:var(--sub)}.jdr-pop .r strong{color:var(--ink);font-weight:600}.jdr-pop .r .jdr-dy{margin-right:6px;transform:translateY(-1px)}
.jdr-pop .cl{display:none}.jdr-dim{display:none}
@media(max-width:760px){
.jdr-pt span{display:block}.jdr-pt i{display:none}
.jdr-bx{grid-template-columns:minmax(0,1fr);gap:10px}.jdr-w span{display:inline}.jdr-w span+span:before{content:"·";margin:0 5px}
.jdr-sl{grid-template-columns:46px minmax(0,1fr)}.jdr-gr{grid-template-columns:minmax(0,1fr)}.jdr-it{height:46px}.jdr-it.w{grid-column:auto}.jdr-sl>span{line-height:46px}.jdr-it .t{overflow:hidden;text-overflow:ellipsis}.jdr-it.w .t{font-size:12.5px;letter-spacing:-.03em}
.jdr-lk,.jdr-lk.many{display:flex;gap:0;margin-left:-20px;margin-right:-20px;padding:0 20px;scroll-snap-type:x proximity;scroll-padding-left:20px}.jdr-fg{flex:0 0 172px;max-width:none;scroll-snap-align:start}.jdr-fp{height:340px}.jdr-fi{gap:5px}.jdr-fi .jdr-ic{width:28px;height:28px;border-radius:6px}
.jdr-sm .jdr-ic{width:32px;height:32px}
.jdr-dim.on{display:block;position:fixed;inset:0;background:rgba(18,16,26,.46);z-index:8999}
.jdr-pop{left:0!important;top:auto!important;bottom:0;width:100%;border-radius:18px 18px 0 0;pointer-events:auto}
.jdr-pop .p,.jdr-pop.sq .p{height:min(52vh,430px);background:#777776}.jdr-pop .p>img{object-fit:contain;object-position:50% 50%}.jdr-pop.no .p{height:150px}
.jdr-pop .x{padding:16px 20px calc(24px + env(safe-area-inset-bottom,0px))}.jdr-pop .n{font-size:18px}.jdr-pop .r{font-size:14px}
.jdr-pop .cl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;position:absolute;right:12px;top:12px;height:32px;line-height:32px;padding:0 14px;border-radius:999px;background:rgba(255,255,255,.94);color:#16151a;font-size:13px;font-weight:600;white-space:nowrap;z-index:1}}`;

  const G = i => D.it[i] || ['', 0, 0, 0, 0, 0, ''];
  const dy = n => `<i class="jdr-dy d${n}" role="img" aria-label="${n ? '염색 ' + n + '칸' : '염색 불가'}">${'<b></b>'.repeat(Math.max(1, n))}</i>`;
  const dyT = n => n ? `염색 ${n}칸` : '염색 불가';
  const ic = i => `<span class="jdr-ic"><img src="${esc(ICO(G(i)[1]))}" alt="" loading="lazy" decoding="async"></span>`;
  const pic = p => /^u\d/.test(p) ? `${BASE}assets/ult/${p.slice(1)}.webp` : `${BASE}assets/drops/${encodeURIComponent(p)}.webp`; // u… = 절 무기(퀘스트 도감과 같은 그림)
  const nm = i => esc(G(i)[0]);
  // 긴 이름의 꼬리표(「… 궤짝[아이템 레벨 95]」 · 「오케스트리온 악보: …」)는 작은 둘째 줄로 → 이름은 언제나 한 줄
  const split = i => { const n = G(i)[0]; let m; return (m = n.match(/^(.+?)\s*\[(아이템 레벨.+)\]$/)) ? [m[1], m[2].replace(/레벨(?=\d)/, '레벨 ')] : (m = n.match(/^(오케스트리온 악보|낡은 악보): (.+)$/)) ? [m[2], m[1]] : [n, '']; };
  const long = (i, fx) => [...split(i)[0]].reduce((w, c) => w + (c > '\u2fff' ? 12.3 : c === ' ' ? 3.4 : 7.8), fx ? 92 : 0) > 184; // 한 칸(264px)에 안 들어가는 긴 이름은 두 칸
  // 던전 보스 순서 (1넴 · 2넴 …): 상자는 만나는 순서대로 들어 있음 · 한 보스가 상자를 둘 주면(c: 1 · 2) 같은 번호 · 앞 보스가 상자를 안 주는 곳은 시작 번호를 적음 · 길을 골라 가는 던전은 정해진 순서가 없어 뺌
  const NEM0 = { 'dun-castrum': 3, 'dun-praetorium': 3 }, NEMX = ['dun-aloalo', 'dun-rokkon', 'dun-sildihn', 'dun-merchant'];
  function nems() { const m = new Map(); if (!/^dun-/.test(id) || NEMX.includes(id)) return m; let n = (NEM0[id] || 1) - 1; D.box.forEach(b => { if (b.k !== 'b') return; if (!(b.c > 1)) n++; m.set(b, n); }); return m; }
  const boxT = b => b.k === 'b' ? b.n + (b.c ? ` 상자 ${b.c}` : '') : b.k === 'r' ? '클리어 보상' : b.k === 'm' ? b.n + ' 갈무리' : b.n;
  const pack = L => { const o = []; L.forEach(n => { const m = n.match(/^(.*상자) (\d+)$/), p = o[o.length - 1]; if (m && p && p.startsWith(m[1] + ' ')) o[o.length - 1] = p + ' · ' + m[2]; else o.push(n); }); return o; };

  /* ---------- 장터 값 ---------- */
  const PC = new Map(); let TRD = null, prSt = 0, prName = ''; // prSt 0 받는 중 · 1 다 받음 · 2 못 받음
  const scope = () => { let t = {}; try { t = JSON.parse(localStorage.getItem('jamkeon.mkt.set')) || {}; } catch (e) {} const M = window.JamMarket && window.JamMarket.meta && window.JamMarket.meta(); return t.server && t.server !== 'dc' ? String(t.server) : (M && M.dc) || '한국'; };
  const pOf = i => { const c = PC.get(scope() + '|' + i); return c && Date.now() - c.t < 600e3 ? c : null; };
  const avg = L => { const p = (L || []).map(l => l.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null; const k = p.filter(v => v <= p[p.length >> 1] * 3); return Math.round(k.reduce((a, v) => a + v, 0) / k.length); };
  const prT = i => { if (TRD && !TRD.has(+i)) return ['장터 거래 불가', 0]; const c = pOf(i); return c ? c.v == null ? ['장터 매물 없음', 0] : [`장터 ${c.v.toLocaleString('ko-KR')}길`, 1] : [prSt === 2 ? '장터 시세 없음' : prSt === 1 ? '장터 매물 없음' : '', 0]; };
  const prH = i => { const [t, on] = prT(i); return `<em class="jdr-pr${on ? ' on' : ''}" data-pr="${i}">${t}</em>`; };
  const paintPr = () => { if (host) host.querySelectorAll('[data-pr]').forEach(e => { const [t, on] = prT(e.dataset.pr); e.textContent = t; e.classList.toggle('on', !!on); }); const n = host && host.querySelector('[data-prs]'); if (n) n.textContent = prSt === 2 ? '장터 시세를 불러오지 못했어요' : prSt ? `장터 값은 최근 거래 평균 · ${prName || '모든 서버'} 기준` : '장터 시세를 불러오고 있어요'; };
  async function prices(rid) {
    prSt = 0;
    try {
      if (!TRD) TRD = await fetch(`${BASE}market-icons.json?v=${VER}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(([d]) => { const s = new Set(); let n = 0; d.forEach(x => { n += x; s.add(n); }); return s; });
      const sc = scope(), want = Object.keys(D.it).filter(i => TRD.has(+i) && !pOf(i)), P = [];
      for (let k = 0; k < want.length; k += 100) P.push(want.slice(k, k + 100));
      await Promise.all(P.map(async L => {
        const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
        try {
          const r = await fetch(`https://universalis.app/api/v2/${encodeURIComponent(sc)}/${L.join(',')}?listings=20&entries=20`, { signal: ac.signal });
          const j = r.status === 404 ? {} : r.ok ? await r.json() : Promise.reject(new Error(r.status)), I = L.length === 1 ? { [L[0]]: j } : j.items || {};
          if (j.worldName) prName = j.worldName;
          L.forEach(i => { const x = I[i] || {}, h = avg(x.recentHistory); PC.set(sc + '|' + i, { t: Date.now(), v: h == null ? avg(x.listings) : h }); });
        } finally { clearTimeout(to); }
      }));
      if (id === rid) prSt = 1;
    } catch (e) { if (id === rid) prSt = 2; }
    if (id === rid) paintPr();
  }

  const row = (i, fx, q) => `<button type="button" class="jdr-it${long(i, fx) ? ' w' : ''}" data-i="${i}">${ic(i)}<span class="t">${esc(split(i)[0])}${q ? ` ${q}개` : ''}<small>${split(i)[1] ? `${esc(split(i)[1])} ` : ''}${prH(i)}</small></span>${G(i)[2] ? dy(G(i)[4]) : ''}${fx ? '<span class="jdr-fx">일정 확률</span>' : ''}</button>`;
  const bySlot = (L, b) => ORD.map(s => { const x = L.filter(i => G(i)[2] === s); return x.length ? `<div class="jdr-sl"><span>${SL[s]}</span><div class="jdr-gr">${x.map(i => row(i, b && b.fx && b.fx.includes(i), b && b.q && b.q[i])).join('')}</div></div>` : ''; }).join('');
  const kinds = L => ORD.filter(s => L.some(i => G(i)[2] === s)).map(s => SL[s]).join(' · ');
  // 앞에서 이미 나온 템은 작은 아이콘 줄로 접음
  function list(L, seen, name, b) {
    const old = L.filter(i => seen[i]), fresh = L.filter(i => !seen[i]);
    let h = bySlot(fresh, b);
    [...new Set(old.map(i => seen[i]))].forEach(sn => {
      const x = old.filter(i => seen[i] === sn);
      h += x.length < 3 && !fresh.length ? bySlot(x, b) : `<div class="jdr-sa"><span><b>${esc(kinds(x))} ${x.length}종</b> <em>· ${esc(sn)} 목록과 같아요</em></span><span class="q">${x.map(i => `<button type="button" class="jdr-sm" data-i="${i}" aria-label="${nm(i)}">${ic(i)}</button>`).join('')}</span></div>`;
    });
    L.forEach(i => { seen[i] = seen[i] || name; });
    return h;
  }

  function lookRow() {
    if (!D.set) return '';
    return `<div class="jdr-lk${D.set.length > 8 ? ' many' : ''}">${D.set.map(([n, job, p, pc], k) => {
      const base = p || G(pc[1])[5];
      return `<div class="jdr-fg" data-k="${k}"><div class="jdr-fp">${base ? `<img src="${esc(pic(base))}" alt="${esc(n)} ${p ? '한 벌' : '몸통'} 착용 모습" decoding="async">` : ''}<u></u></div><h4>${esc(n)}</h4><p>${n === job ? '' : job.split(' · ').map((j, x, a) => `<span>${esc(j)}${x < a.length - 1 ? ' ·' : ''}</span>`).join(' ')}</p><div class="jdr-fi">${pc.map(i => i ? `<button type="button" data-f="${i}" aria-label="${nm(i)}">${ic(i)}</button>` : '').join('')}</div></div>`;
    }).join('')}</div>`;
  }

  function exRow(e, seen) {
    // 「… 궤짝[아이템 레벨 95]」 의 괄호는 왼쪽 칸에서 아랫줄로
    const [n0, lv] = split(e.s), n = esc(n0), W = lv ? [esc(lv)] : [];
    if (e.k === 'o') W.push(e.one ? '직업에 맞는 1개' : '열면 나와요');
    else {
      const [who, where, x, y, more] = e.p;
      W.push(esc(who) + (more > 0 ? ` 외 ${more}곳` : ''));
      if (where) W.push(esc(where)); if (x) W.push(`X ${x} · Y ${y}`);
    }
    const key = e.k === 'o' ? G(e.s)[0].replace(/\[.*$/, '') : G(e.s)[0] + ' 교환';
    const body = e.g.map(g => {
      const c = g.c.map(([i, q]) => `${nm(i)} ${q}개`).join(' + ') + (g.up ? ' + 바탕 장비 1개' : '');
      return (e.k === 'x' ? `<p class="jdr-ct">${c} <span>→ 1개</span></p>` : '') + list(g.it, seen, key);
    }).join('');
    return `<section class="jdr-bx"><div class="jdr-src">${ic(e.s)}<div><h3>${n.split(' ').map(w => `<span>${w}</span>`).join(' ')}</h3><p class="jdr-w">${W.map(w => `<span>${w}</span>`).join('')}</p></div></div><div class="jdr-r">${body}</div></section>`;
  }

  function draw() {
    const seen = {}, all = Object.keys(D.it).map(Number), gear = all.filter(i => G(i)[2]);
    FROM = {}; const put = (L, n) => L.forEach(i => { (FROM[i] = FROM[i] || []).includes(n) || FROM[i].push(n); });
    D.box.forEach(b => put(b.it, boxT(b)));
    (D.ex || []).forEach(e => e.g.forEach(g => put(g.it, e.k === 'o' ? G(e.s)[0] : `${G(e.s)[0]} ${(g.c.find(c => c[0] === e.s) || [0, 1])[1]}개로 교환`)));
    const best = {}; gear.forEach(i => { best[G(i)[2]] = Math.max(best[G(i)[2]] || 0, G(i)[4]); });
    const S = ORD.filter(s => s && s in best), can = S.filter(s => best[s]), no = S.filter(s => !best[s]), nms = L => L.map(s => SL[s]).join(' · ');
    const parts = !S.length ? '' : can.length ? `<p class="jdr-pt"><b>염색되는 부위</b> ${nms(can)}${no.length ? ` <span><i>&nbsp;/&nbsp; </i>안 되는 부위 ${nms(no)}</span>` : ''}</p>` : `<p class="jdr-pt"><b>염색되는 장비가 없어요.</b> <span>${nms(no)} 모두 염색 불가예요.</span></p>`;
    const nem = nems(), boxes = D.box.map(b => {
      const w = b.k === 'b' ? [b.it.length ? '보스 상자' + (b.c ? ' ' + b.c : '') : '상자 없음'] : b.k === 'c' ? ['길목 상자'] : b.k === 'm' ? ['갈무리로 얻는 재료'] : ['상자 없이 바로 받아요'];
      if (b.t) w.push(`알라그 석판: 시학 ${b.t}개`);
      if (b.xy) w.push(`X ${b.xy[0]} · Y ${b.xy[1]}`);
      if (b.it.length && 'bc'.includes(b.k)) w.push(`나올 수 있는 템 ${b.it.length}종`);
      const t = b.k === 'r' ? '클리어 보상' : b.n;
      return `<section class="jdr-bx"><div><h3>${t.split(' ').map(x => `<span>${esc(x)}</span>`).join(' ')}</h3><p class="jdr-w">${w.map((x, i) => `<span>${!i && nem.has(b) ? `<b>${nem.get(b)}넴</b> ` : ''}${esc(x)}</span>`).join('')}</p></div><div class="jdr-r">${b.it.length ? list(b.it, seen, boxT(b), b) : '<div class="jdr-sa"><em>이 보스는 석판만 줘요.</em></div>'}</div></section>`;
    }).join('');
    const E = D.ex || [], o = E.filter(e => e.k === 'o'), x = E.filter(e => e.k === 'x');
    host.innerHTML = `<div class="jdr"><div class="jdr-hd"><div class="jdr-ph"><i></i><div><small>${gear.length ? `장비 ${gear.length} · 그 밖 ${all.length - gear.length}` : `템 ${all.length}`}</small><h2>드랍템</h2></div></div>${gear.length ? `<div class="jdr-lg"><span>${dy(1)}염색 1칸</span><span>${dy(2)}염색 2칸</span><span>${dy(0)}염색 불가</span></div>` : ''}</div>
${parts}${lookRow()}<div class="jdr-bxs">${boxes}</div>
${o.length ? `<h3 class="jdr-gh">궤짝을 열면</h3>${o.map(e => exRow(e, seen)).join('')}` : ''}${x.length ? `<h3 class="jdr-gh">모아서 바꾸는 것</h3>${x.map(e => exRow(e, seen)).join('')}` : ''}
<p class="jdr-nt">확률 공개 안 됨 · 한 상자에서 나올 수 있는 템을 모두 보여 드려요.<br><span data-prs></span></p></div>`;
    wire(); paintPr(); prices(id);
  }

  const touch = () => innerWidth <= 760 || matchMedia('(hover:none)').matches;
  function hide() { if (pop) pop.style.display = 'none'; if (dim) dim.classList.remove('on'); if (onEl) onEl.classList.remove('on'); onEl = null; }
  function show(e) {
    const i = e.dataset.i, x = G(i); hide(); onEl = e; e.classList.add('on');
    const from = pack(FROM[i] || []);
    pop.className = 'jdr-pop' + (x[5] ? (x[2] === 1 || x[2] > 6 ? ' sq' : '') : ' no');
    pop.innerHTML = `<div class="p">${x[5] ? `<img src="${esc(pic(x[5]))}" alt="${esc(x[0])} 착용 모습">` : `${ic(i)}${x[2] ? '<span>외형 그림 없음</span>' : ''}`}</div><div class="x"><div class="n">${esc(x[0])}</div><div class="r">${x[2] ? `${SL[x[2]]} · 아이템 레벨 ${x[3]}${x[6] ? '<br>' + esc(x[6]) : ''}<br>${dy(x[4])}<strong>${dyT(x[4])}</strong>` : esc(x[6])}${from.length ? '<br>' + from.slice(0, 4).map(esc).join('<br>') + (from.length > 4 ? ` 외 ${from.length - 4}곳` : '') : ''}${prT(i)[0] ? `<br><strong>${prT(i)[0]}</strong>` : ''}</div></div><button type="button" class="cl">닫기</button>`;
    const im = pop.querySelector('.p>img');
    if (im) im.onerror = () => { pop.classList.add('no'); pop.querySelector('.p').innerHTML = `${ic(i)}<span>외형 그림 없음</span>`; };
    pop.style.display = 'block';
    if (touch()) { dim.classList.add('on'); pop.querySelector('.cl').onclick = hide; return; }
    const r = e.querySelector('.jdr-ic').getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, t = e.querySelector('.t');
    const right = (t ? t.getBoundingClientRect().right + 34 : r.right + 14); // 오른쪽에 자리가 있으면 이름 옆, 없으면 아이콘 왼쪽
    pop.style.left = (right + w < innerWidth - 12 ? right : Math.max(12, r.left - w - 14)) + 'px';
    pop.style.top = Math.max(12, Math.min(r.top - h * .42, innerHeight - h - 12)) + 'px';
  }
  function figure(b) { // 옷 줄: 그 칸이 고른 부위로 바뀜
    const f = b.closest('.jdr-fg'), i = b.dataset.f, x = G(i), im = f.querySelector('.jdr-fp img');
    if (im && !f._src) f._src = im.src;
    f.querySelectorAll('.on').forEach(e => e.classList.remove('on')); b.classList.add('on'); f.classList.add('hot');
    if (im && x[5]) im.src = pic(x[5]);
    f.querySelector('u').innerHTML = `${esc(x[0])}<s>${dyT(x[4])}${x[5] ? '' : ' · 외형 그림 없음'}</s>`;
  }
  function unfig(f) { const im = f.querySelector('.jdr-fp img'); if (im && f._src) im.src = f._src; f.classList.remove('hot'); f.querySelectorAll('.on').forEach(e => e.classList.remove('on')); }
  function wire() {
    host.querySelectorAll('[data-i]').forEach(e => {
      e.onmouseenter = () => { if (!touch()) show(e); }; e.onmouseleave = () => { if (!touch()) hide(); };
      e.onfocus = () => { if (!touch() && e.matches(':focus-visible')) show(e); }; e.onblur = () => { if (!touch()) hide(); };
      e.onclick = () => show(e);
    });
    host.querySelectorAll('[data-f]').forEach(b => { b.onmouseenter = () => { if (!touch()) figure(b); }; b.onfocus = () => { if (!touch()) figure(b); }; b.onclick = () => { const f = b.closest('.jdr-fg'); if (touch() && b.classList.contains('on')) unfig(f); else figure(b); }; });
    host.querySelectorAll('.jdr-fg').forEach(f => { f.onmouseleave = () => { if (!touch()) unfig(f); }; });
  }
  const onKey = e => { if (e.key === 'Escape') hide(); };
  const onScroll = () => { if (!touch()) hide(); };

  function mount(el, rid) {
    unmount(); host = el; id = rid;
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    pop = document.createElement('div'); pop.className = 'jdr-pop'; dim = document.createElement('div'); dim.className = 'jdr-dim'; dim.onclick = hide; document.body.append(dim, pop);
    addEventListener('keydown', onKey); addEventListener('scroll', onScroll, { passive: true });
    el.innerHTML = '<div class="jdr jdr-ld">드랍템을 불러오고 있어요…</div>';
    (cache[rid] || (cache[rid] = fetch(`${BASE}data/drops/${encodeURIComponent(rid)}.json?v=${VER}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })))
      .then(j => { if (host === el && id === rid) { D = j; draw(); } })
      .catch(() => { delete cache[rid]; if (host === el && id === rid) el.innerHTML = '<div class="jdr jdr-ld">드랍템 자료를 불러오지 못했어요. 잠시 뒤에 다시 눌러 주세요.</div>'; });
  }
  function unmount() {
    hide(); if (pop) pop.remove(); if (dim) dim.remove(); pop = dim = null; host = null; id = '';
    removeEventListener('keydown', onKey); removeEventListener('scroll', onScroll);
  }
  window.JamDrops = { mount, unmount };
})();
