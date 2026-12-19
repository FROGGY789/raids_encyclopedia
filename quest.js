/* 📜 퀘스트 — 입구 「퀘스트」 아이콘 페이지 (S1)
 *   window.JamQuest.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   탭: ⚔️ 고대무기 (지금) · 🤝 우호부족 · 🔓 콘텐츠 해금 · 🛠️ 채집·제작 퀘스트 (준비 중)
 *   고대무기 화면 = 무기 카드(입구) → 단계 길잡이(세로 단계 + 재료 · 얻는 곳 · 교환처) · 「표로 보기」 = 직업 × 단계 표
 *   데이터: data/quest/relic.json (tools/relic-build.js — 한섭 게임 데이터 번호로 이름 맞춤)
 *   저장: 로그인 + quest.sync 면 계정(/api/quest · 본인 것만), 아니면 이 브라우저(localStorage)
 *   권한: quest(입구) · quest.relic(고대무기 탭) · quest.sync(계정 저장)
 */
(() => {
  'use strict';
  if (window.JamQuest) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.quest.v1';
  const ICO = n => { if (!n) return ''; const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const can = k => !AU() || !window.JamAuth.ready || window.JamAuth.can(k) !== 'h';
  const sync = () => AU() && window.JamAuth.ready && window.JamAuth.user && window.JamAuth.can('quest.sync') === 'w' && window.JamAuth.questGet;
  const TABS = [['relic', '⚔️', '고대무기'], ['tribe', '🤝', '우호부족'], ['unlock', '🔓', '콘텐츠 해금'], ['dol', '🛠️', '채집·제작 퀘스트']];
  const TYPE = { duty: '콘텐츠', fate: '돌발', dungeon: '던전', trial: '토벌전', raid: '레이드', shop: '교환', quest: '퀘스트', gather: '채집', craft: '제작', market: '거래소', drop: '획득', other: '기타' };
  const ROLE = { 나이트: 't', 전사: 't', 암흑기사: 't', 건브레이커: 't', 백마도사: 'h', 학자: 'h', 점성술사: 'h', 현자: 'h' };
  let D = null, dP = null, host = null, root = null, S = null, saveT = 0, srvT = 0;

  /* ---------- 저장 ---------- */
  // S = { v:1, tab, ser(시리즈 key), job, view:'step'|'grid', r:{ 'ser|job': 마친 단계 수 }, m:{ 재료 번호: 모은 개수 } }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    return Object.assign({ v: 1, tab: 'relic', ser: '', job: '', view: 'step', r: {}, m: {}, open: {} }, j && j.v === 1 ? j : {});
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!sync()) return;
    clearTimeout(saveT); saveT = setTimeout(push, 1200);
  }
  // 서버 모양: r = '시리즈 순번.직업 순번.단계' (36진수, 쉼표) · m = '재료 번호:개수'
  function enc() {
    const r = [], m = [];
    for (const k in S.r) { const [sk, jb] = k.split('|'); const si = D.series.findIndex(x => x.key === sk); if (si < 0) continue; const ji = D.series[si].jobs.indexOf(jb); if (ji < 0 || !S.r[k]) continue; r.push(si.toString(36) + '.' + ji.toString(36) + '.' + Math.min(35 * 36, S.r[k]).toString(36)); }
    for (const id in S.m) { const n = S.m[id] | 0; if (n > 0 && +id > 0 && +id < 36 ** 5) m.push((+id).toString(36) + ':' + Math.min(36 ** 3 - 1, n).toString(36)); }
    return { r: r.join(','), m: m.join(',') };
  }
  function dec(o) {
    const r = {}, m = {};
    for (const t of String(o.r || '').split(',').filter(Boolean)) { const [a, b, c] = t.split('.').map(x => parseInt(x, 36)); const se = D.series[a]; if (se && se.jobs[b]) r[se.key + '|' + se.jobs[b]] = c; }
    for (const t of String(o.m || '').split(',').filter(Boolean)) { const [a, b] = t.split(':').map(x => parseInt(x, 36)); if (a) m[a] = b; }
    return { r, m };
  }
  function push() { if (!sync()) return; window.JamAuth.questSave(enc()).then(o => { srvT = (o && o.t) || Date.now(); badge(); }).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }
  function pull() {
    if (!sync()) { badge(); return; }
    window.JamAuth.questGet().then(o => {
      if (!o) return; const x = dec(o);
      // 합치기: 단계는 큰 쪽, 재료는 서버 값이 있으면 서버 값
      for (const k in x.r) S.r[k] = Math.max(S.r[k] || 0, x.r[k]);
      for (const k in x.m) S.m[k] = x.m[k];
      srvT = o.t || 0; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      draw(); badge();
    }).catch(() => badge());
  }
  function badge(err) {
    const b = root && root.querySelector('.jqs .sv'); if (!b) return;
    if (err) { b.className = 'sv bad'; b.textContent = err; return; }
    if (sync()) { b.className = 'sv on'; b.textContent = '☁️ 계정에 저장'; }
    else { b.className = 'sv'; b.textContent = AU() && window.JamAuth.user ? '💾 이 브라우저에만 저장 (권한 없음)' : '💾 이 브라우저에만 저장'; }
  }

  /* ---------- 데이터 ---------- */
  function data() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(BASE + 'data/quest/relic.json?v=' + VER).then(r => { if (!r.ok) throw new Error('고대무기 자료를 못 받았어요'); return r.json(); }).then(j => (D = j)).catch(e => { dP = null; throw e; }));
  }
  // 확장팩 고르기: 처음 열면 언제나 신생(첫 시리즈) · 이번 방문 동안만 고른 것을 기억 (저장값 S.ser 는 안 읽음)
  let curSer = '';
  const ser = () => D.series.find(x => x.key === curSer) || D.series[0];
  const done = (se, jb) => S.r[se.key + '|' + jb] || 0;
  const role = j => ROLE[j] || 'd';
  const jl = j => j.slice(0, 1);
  function stageMats(se, upto, from) { // from..upto-1 단계 재료 합계 (번호별)
    const T = new Map();
    for (let i = from; i < upto; i++) for (const m of se.stages[i].mats || []) { const o = T.get(m.id) || { m, n: 0 }; o.n += m.n || 0; T.set(m.id, o); }
    return [...T.values()];
  }

  /* ---------- 그리기 ---------- */
  function pill(cls, t) { return `<span class="pl ${cls}">${esc(t)}</span>`; }
  function where(src) {
    if (!src || !src.length) return '<div class="src none">얻는 곳 자료를 아직 모았어요 — 곧 채워요</div>';
    return src.map(s => {
      const sh = s.shop;
      const xy = (x, y) => x ? `<span class="xy">X ${(+x).toFixed(1)} Y ${(+y).toFixed(1)}</span>` : '';
      const cost = sh && sh.cost && sh.cost.length ? sh.cost.map(c => `<b class="nm">${esc(c.ko)} ${fmt(c.n)}</b>`).join(' + ') : '';
      return `<div class="src">${pill('t-' + (s.type || 'other'), TYPE[s.type] || TYPE.other)}<div class="sw"><div class="w1 nm">${esc(s.ko || s.where || '')}${s.where && s.ko ? ` <i>· ${esc(s.where)}</i>` : ''}${xy(s.x, s.y)}</div>${sh ? `<div class="w2">🔁 <b class="nm">${esc(sh.npc || '')}</b> <span class="nm">${esc(sh.place || '')}</span>${xy(sh.x, sh.y)}${cost ? ` · ${cost}` : ''}</div>` : ''}${s.tip ? `<div class="w3">${esc(s.tip)}</div>` : ''}</div></div>`;
    }).join('');
  }
  function matRow(m, need, key) {
    const have = Math.min(need, S.m[m.id] | 0), ok = need > 0 && have >= need;
    const op = !!S.open[key];
    return `<div class="mt${ok ? ' ok' : ''}${op ? ' op' : ''}" data-k="${esc(key)}"><button type="button" class="mh" data-mo="${esc(key)}" aria-expanded="${op}">${m.icon ? `<img class="mi" src="${ICO(m.icon)}" alt="" loading="lazy">` : '<span class="mi"></span>'}<span class="mn nm">${esc(m.ko)}</span><span class="mq">${need ? `<input type="number" min="0" max="${need}" value="${have}" data-mid="${m.id}" aria-label="${esc(m.ko)} 모은 개수"><small>/ ${fmt(need)}</small>` : ''}</span><span class="ar">${op ? '▴' : '▾'}</span></button>${op ? `<div class="mw">${where(m.src)}</div>` : ''}</div>`;
  }
  const JAB_K = { 나이트: 'PLD', 전사: 'WAR', 암흑기사: 'DRK', 건브레이커: 'GNB', 백마도사: 'WHM', 학자: 'SCH', 점성술사: 'AST', 현자: 'SGE', 몽크: 'MNK', 용기사: 'DRG', 닌자: 'NIN', 사무라이: 'SAM', 리퍼: 'RPR', 바이퍼: 'VPR', 음유시인: 'BRD', 기공사: 'MCH', 무도가: 'DNC', 흑마도사: 'BLM', 소환사: 'SMN', 적마도사: 'RDM', 픽토맨서: 'PCT' };
  function viewCards(se) {
    return `<div class="cards">${se.jobs.map(j => { const n = done(se, j), T = se.stages.length, p = Math.round(n / T * 100);
      return `<button type="button" class="wc${S.job === j ? ' sel' : ''}" data-job="${esc(j)}" title="${esc(j)}" aria-label="${esc(j)} ${n}/${T}"><span class="ring" style="--p:${p}%"><span>${JAB_K[j] ? `<img src="./assets/jobs/r/${JAB_K[j]}.png" alt="" onerror="this.outerHTML='<i class=&quot;jic ${role(j)}&quot;>${esc(jl(j))}</i>'">` : `<i class="jic ${role(j)}">${esc(jl(j))}</i>`}</span></span><span class="wq${n >= T ? ' dn' : ''}">${n}/${T}</span></button>`; }).join('')}</div>`;
  }
  function viewStep(se) {
    const j = S.job && se.jobs.includes(S.job) ? S.job : se.jobs[0]; S.job = j;
    const n = done(se, j), T = se.stages.length;
    const steps = se.stages.map((st, i) => {
      const cls = i < n ? 'ok' : i === n ? 'now' : '';
      const q = st.quest || {};
      const wp = st.weapons && st.weapons[j];
      const head = `<h4><span class="sn nm">${i + 1}단계 · ${esc(st.ko)}</span>${st.il ? pill('p-il', 'IL ' + st.il) : ''}${i < n ? pill('p-ok', '완료') : i === n ? pill('p-now', '지금 할 것') : pill('p-lk', '다음')}</h4>`;
      const body = i === n || S.open['s' + i] ? `<div class="box">
        ${q.ko ? `<div class="qq">📜 <b class="nm">${esc(q.ko)}</b>${q.npc ? ` <span class="nm">· ${esc(q.npc)}</span>` : ''}${q.place ? ` <span class="nm">· ${esc(q.place)}</span>` : ''}${q.x ? ` <span class="xy">X ${(+q.x).toFixed(1)} Y ${(+q.y).toFixed(1)}</span>` : ''}</div>` : ''}
        ${wp ? `<div class="wp">${wp.icon ? `<img class="mi" src="${ICO(wp.icon)}" alt="" loading="lazy">` : ''}<span class="nm">${esc(wp.ko)}</span></div>` : ''}
        ${(st.mats || []).map(m => matRow(m, m.n || 0, i + ':' + m.id)).join('') || '<div class="src none">이 단계는 퀘스트만 하면 돼요</div>'}
        ${st.tip ? `<div class="tip">💡 ${esc(st.tip)}</div>` : ''}
        <div class="bt">${i === n ? `<button type="button" class="go" data-adv="1">✓ ${i + 1}단계 마쳤어요</button>` : ''}${i < n ? `<button type="button" class="gh" data-back="${i}">이 단계부터 다시</button>` : ''}</div></div>` : `<button type="button" class="more" data-so="${i}">재료 · 얻는 곳 보기</button>`;
      return `<div class="sp ${cls}"><span class="dot">${i < n ? '✓' : i + 1}</span>${head}${st.sum ? `<p>${esc(st.sum)}</p>` : ''}${body}</div>`;
    }).join('');
    const left = stageMats(se, T, n);
    const sum = `<div class="card sum"><h3><span class="nm">${esc(j)}</span> · 남은 재료 합계</h3>${left.length ? left.map(o => { const have = Math.min(o.n, S.m[o.m.id] | 0); return `<div class="mat">${o.m.icon ? `<img class="mi" src="${ICO(o.m.icon)}" alt="" loading="lazy">` : '<span class="mi"></span>'}<span class="nm">${esc(o.m.ko)}</span><span class="q">${fmt(Math.max(0, o.n - have))}${have ? ` <small>(${fmt(have)} 모음)</small>` : ''}</span></div>`; }).join('') : '<div class="src none">남은 재료가 없어요 🎉</div>'}
      ${se.share ? `<div class="tip">💡 ${esc(se.share)}</div>` : ''}</div>`;
    return `<div class="g A"><div class="card dr"><div class="drh"><h3><i class="jic ${role(j)}">${esc(jl(j))}</i><span class="nm">${esc(j)}</span></h3><span class="meta nm">${esc(se.ko)} · ${n >= T ? '완성' : `지금 ${n + 1}단계`}</span></div>
      <div class="seg">${se.stages.map((_, i) => `<i class="${i < n ? 'ok' : i === n ? 'now' : ''}"></i>`).join('')}</div><div class="st">${steps}</div></div>${sum}</div>`;
  }
  function viewGrid(se) {
    const T = se.stages.length;
    const head = `<tr><th>직업</th>${se.stages.map((st, i) => `<th title="${esc(st.ko)}">${i + 1}</th>`).join('')}<th>진행</th></tr>`;
    const rows = se.jobs.map(j => { const n = done(se, j);
      return `<tr><td><span class="job"><i class="jic ${role(j)}">${esc(jl(j))}</i><span class="nm">${esc(j)}</span></span></td>${se.stages.map((st, i) => `<td><button type="button" class="c ${i < n ? 'ok' : i === n ? 'now' : ''}" data-gj="${esc(j)}" data-gi="${i}" title="${esc(st.ko)}" aria-label="${esc(j)} ${i + 1}단계">${i < n ? '✓' : i + 1}</button></td>`).join('')}<td>${n >= T ? pill('p-gd', '완성') : n ? pill('p-now', `${n}/${T}`) : pill('p-lk', '시작 전')}</td></tr>`; }).join('');
    // 진행 중인 직업들의 다음 단계 재료
    const need = new Map();
    for (const j of se.jobs) { const n = done(se, j); if (n <= 0 || n >= T) continue; for (const m of se.stages[n].mats || []) { const o = need.get(m.id) || { m, n: 0, js: [] }; o.n += m.n || 0; o.js.push(j); need.set(m.id, o); } }
    return `<div class="g B"><div class="card mx"><div class="sc"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div><div class="legend"><span>칸을 누르면 그 단계까지 마친 것으로 바뀌어요 · 같은 칸을 다시 누르면 하나 전으로</span></div></div>
      <div class="card need"><h3>진행 중인 직업의 다음 단계 재료</h3>${need.size ? [...need.values()].map(o => `<div class="row">${o.m.icon ? `<img class="mi" src="${ICO(o.m.icon)}" alt="" loading="lazy">` : '<span class="mi"></span>'}<span class="nm">${esc(o.m.ko)}</span><b>${fmt(o.n)}개</b></div>`).join('') : '<div class="src none">진행 중인 직업이 없어요 — 표 칸을 눌러 진행을 넣어 보세요</div>'}
      <div class="tip">이 고대무기 가능 직업: ${se.jobs.map(esc).join(' · ')}</div></div></div>`;
  }
  function viewRelic() {
    if (!D) return '<div class="card"><div class="src none">고대무기 자료 받는 중…</div></div>';
    const se = ser(); curSer = se.key;
    const exp = `<div class="exp">${D.series.map(x => `<button type="button" class="tab${x.key === se.key ? ' on' : ''}" data-ser="${esc(x.key)}">${esc(x.exp)} <small>${x.jobs.length}직업 · ${x.stages.length}단계</small></button>`).join('')}</div>`;
    const intro = `<div class="card in"><div class="ih"><h2 class="nm">${esc(se.ko)}</h2>${se.patch ? pill('p-lk', se.patch) : ''}${se.kr === false ? pill('p-warn', '한국 서버 아직 없음') : ''}</div>${se.start ? `<p>시작: <b class="nm">${esc(se.start.quest || '')}</b>${se.start.npc ? ` · <span class="nm">${esc(se.start.npc)}</span>` : ''}${se.start.place ? ` · <span class="nm">${esc(se.start.place)}</span>` : ''}${se.start.x ? ` <span class="xy">X ${(+se.start.x).toFixed(1)} Y ${(+se.start.y).toFixed(1)}</span>` : ''}${se.start.req ? ` <i>(조건: ${esc(se.start.req)})</i>` : ''}</p>` : ''}${se.about ? `<p class="ab">${esc(se.about)}</p>` : ''}</div>`;
    const vw = `<div class="vw"><button type="button" class="tab${S.view !== 'grid' ? ' on' : ''}" data-vw="step">🧭 단계 길잡이</button><button type="button" class="tab${S.view === 'grid' ? ' on' : ''}" data-vw="grid">📋 표로 보기</button></div>`;
    return exp + intro + (S.view === 'grid' ? vw + viewGrid(se) : viewCards(se) + vw + viewStep(se));
  }
  function draw() {
    if (!root) return;
    const tabs = TABS.filter(t => t[0] !== 'relic' || can('quest.relic'));
    if (!tabs.some(t => t[0] === S.tab)) S.tab = tabs[0][0];
    const body = S.tab === 'relic' ? viewRelic() : `<div class="card"><div class="src none">${esc(TABS.find(t => t[0] === S.tab)[2])} 정리는 준비 중이에요.</div></div>`;
    const y = window.scrollY, oldNeed = root.querySelector('.g.B .card.need'), oh = oldNeed ? oldNeed.offsetHeight : 0;
    root.innerHTML = `<div class="jqs"><div class="hd"><div><h1>📜 퀘스트</h1><p class="lead">고대무기 단계 · 재료를 어디서 얻는지 · 교환처까지 한곳에서 확인해요.</p></div><span class="sv"></span></div>
      <div class="tabs">${tabs.map(t => `<button type="button" class="tab${S.tab === t[0] ? ' on' : ''}" data-qt="${t[0]}">${t[1]} ${esc(t[2])}${t[0] !== 'relic' ? ' <small>준비 중</small>' : ''}</button>`).join('')}</div>${body}</div>`;
    badge(); window.scrollTo(0, y);
    // 표로 보기: 오른쪽 재료 칸은 늘고 줄 때 부드럽게
    const nn = root.querySelector('.g.B .card.need');
    if (nn && oh && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const nh = nn.offsetHeight; if (Math.abs(nh - oh) > 2) nn.animate([{ height: oh + 'px', overflow: 'hidden' }, { height: nh + 'px', overflow: 'hidden' }], { duration: 320, easing: 'cubic-bezier(.3,.8,.3,1)' }); }
  }

  /* ---------- 동작 ---------- */
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    const se = D && ser();
    if (b.dataset.qt) { S.tab = b.dataset.qt; save(); draw(); return; }
    if (b.dataset.ser) { curSer = S.ser = b.dataset.ser; S.job = ''; S.open = {}; save(); draw(); return; }
    if (b.dataset.vw) { S.view = b.dataset.vw; save(); draw(); return; }
    if (b.dataset.job) { S.job = b.dataset.job; S.open = {}; save(); draw(); const d = root.querySelector('.dr'); if (d && d.getBoundingClientRect().top > innerHeight * .6) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (b.dataset.so != null) { S.open['s' + b.dataset.so] = 1; draw(); return; }
    if (b.dataset.mo) { if (e.target.closest('input')) return; S.open[b.dataset.mo] = S.open[b.dataset.mo] ? 0 : 1; draw(); return; }
    if (b.dataset.adv && se) { const k = se.key + '|' + S.job; S.r[k] = Math.min(se.stages.length, (S.r[k] || 0) + 1); S.open = {}; save(); draw(); return; }
    if (b.dataset.back != null && se) { S.r[se.key + '|' + S.job] = +b.dataset.back; save(); draw(); return; }
    if (b.dataset.gj && se) { const k = se.key + '|' + b.dataset.gj, i = +b.dataset.gi; S.r[k] = (S.r[k] || 0) === i + 1 ? i : i + 1; save(); draw(); return; }
  }
  function onInput(e) {
    const t = e.target; if (!t.dataset || !t.dataset.mid) return;
    const v = Math.max(0, Math.min(+t.max || 9999, Math.floor(+t.value || 0)));
    S.m[t.dataset.mid] = v; save();
    clearTimeout(onInput.t); onInput.t = setTimeout(() => { const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.mid; draw(); if (f) { const n = root.querySelector(`input[data-mid="${f}"]`); if (n) { n.focus(); n.select(); } } }, 700);
  }

  /* ---------- CSS ---------- */
  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const CSS = `
.jqs-host{--bg:#f4f2f8;--card:rgba(255,255,255,.86);--ln:rgba(40,30,80,.09);--tx:#1d1a2b;--sub:#6b6781;--ac:#3b5bdb;--gd:#c99a2e;--ok:#2f9e44;--in:#fff}
.jqs{max-width:1300px;margin:0 auto;padding:28px 16px 80px;color:var(--tx);font-family:${F}}
.jqs .nm{white-space:nowrap;word-break:keep-all}
.jqs .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.jqs h1{font-size:40px;margin:4px 0 2px;letter-spacing:-.02em}.jqs .g.B{align-items:start}
.jqs .lead{color:var(--sub);margin:10px 0 18px;font-size:14px;line-height:1.55}
.jqs .sv{height:28px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0 12px .5px;border-radius:999px;font:700 12px/1 ${F};background:#efedf3;color:var(--sub);white-space:nowrap;margin-top:14px}
.jqs .sv.on{background:#e6f6ea;color:#2b7a3b}.jqs .sv.bad{background:#fde8e8;color:#b42318}
.jqs .tabs,.jqs .exp,.jqs .vw{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
.jqs .tab{all:unset;cursor:pointer;height:34px;display:inline-flex;align-items:center;justify-content:center;padding:1.5px 14px 0;border-radius:999px;background:var(--in);border:1px solid var(--ln);font:700 13.5px/1 ${F};white-space:nowrap;box-sizing:border-box;color:var(--tx)}
.jqs .tab:hover{border-color:#c9c4da}.jqs .tab.on{background:#1d1a2b;color:#fff;border-color:#1d1a2b}
.jqs .tab small{font-weight:600;opacity:.6;margin-left:6px;font-size:11.5px}
.jqs .g{display:grid;gap:16px}.jqs .card{background:var(--card);backdrop-filter:blur(14px);border:1px solid var(--in);border-radius:22px;box-shadow:0 10px 30px rgba(40,30,80,.07);padding:18px;min-width:0}
.jqs .card.in{margin-bottom:14px}.jqs .ih{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.jqs .ih h2{margin:0;font-size:20px}
.jqs .in p{margin:8px 0 0;font-size:13.5px;color:var(--sub);line-height:1.6}.jqs .in p b{color:var(--tx)}.jqs .in .ab{word-break:keep-all}
.jqs .pl{height:22px;display:inline-flex;align-items:center;justify-content:center;padding:1.5px 9px 0;border-radius:999px;font:700 11.5px/1 ${F};white-space:nowrap;box-sizing:border-box;flex:none}
.jqs .p-ok{background:#e6f6ea;color:#2b7a3b}.jqs .p-now{background:#e7edff;color:#3b5bdb}.jqs .p-lk{background:#efedf3;color:#8a86a0}.jqs .p-gd{background:#fff4d6;color:#9a6c00}.jqs .p-il{background:#f3efe2;color:#7a5a00}.jqs .p-warn{background:#fde8e8;color:#b42318}
.jqs .t-shop{background:#fff4d6;color:#9a6c00}.jqs .t-duty,.jqs .t-dungeon,.jqs .t-trial,.jqs .t-raid{background:#e7edff;color:#3b5bdb}.jqs .t-fate{background:#ffe9dc;color:#b4501d}.jqs .t-quest{background:#efe6ff;color:#6d3fd0}.jqs .t-gather,.jqs .t-craft{background:#e6f6ea;color:#2b7a3b}.jqs .t-market,.jqs .t-drop,.jqs .t-other{background:#efedf3;color:#6b6781}
.jqs .jic{width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font:800 12px/1 ${F};font-style:normal;color:#fff;padding-top:1.5px;box-sizing:border-box;flex:none}
.jqs .jic.t{background:#3b6fd8}.jqs .jic.h{background:#2f9e5a}.jqs .jic.d{background:#d24a4a}
.jqs .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.jqs .cards{grid-template-columns:repeat(auto-fit,minmax(54px,1fr));gap:5px}
.jqs .cards .wc{padding:7px 1px 6px;gap:4px;border-radius:12px;min-width:0}.jqs .cards .wc.sel{padding:6px 0 5px}
.jqs .cards .ring{width:50px;height:50px}.jqs .cards .ring span{width:40px;height:40px}.jqs .cards .ring img{width:30px;height:30px;display:block}.jqs .cards .ring .jic{width:24px;height:24px;font-size:11px}.jqs .cards .wq{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;padding:1px 0 0;font-size:11.5px;font-weight:800;line-height:1;color:var(--sub);white-space:nowrap}.jqs .cards .wq.dn{color:var(--gd)}
.jqs .cards .wn{font-size:10.5px;gap:3px;white-space:nowrap;word-break:keep-all;flex-direction:column;letter-spacing:-.02em;line-height:1.15}.jqs .cards .wn .jic{width:16px;height:16px;border-radius:5px;font-size:9px}
.jqs .cards .wc>.pl{transform:scale(.78);margin:-3px -6px -2px}
.jqs .wc{all:unset;cursor:pointer;box-sizing:border-box;background:var(--in);border:1px solid var(--ln);border-radius:18px;padding:12px 10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.jqs .wc:hover{border-color:#c9c4da}.jqs .wc.sel{border:2px solid var(--ac);padding:11px 9px}
.jqs .ring{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:conic-gradient(var(--gd) var(--p),#eee9f6 0)}
.jqs .ring span{width:50px;height:50px;border-radius:50%;background:var(--in);display:flex;align-items:center;justify-content:center;font:800 13.5px/1 ${F};padding-top:1px;box-sizing:border-box}
.jqs .wn{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13.5px}.jqs .wn .jic{width:20px;height:20px;border-radius:6px;font-size:10.5px}
.jqs .A{grid-template-columns:minmax(0,1fr) 340px}.jqs .B{grid-template-columns:minmax(0,1fr) 320px}
.jqs .drh{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.jqs .drh h3{margin:0;font-size:18px;display:inline-flex;align-items:center;gap:8px}.jqs .meta{color:var(--sub);font-size:13px}
.jqs .seg{display:flex;gap:4px;margin:12px 0 18px}.jqs .seg i{flex:1;height:8px;border-radius:9px;background:#ebe8f2}.jqs .seg i.ok{background:var(--ok)}.jqs .seg i.now{background:var(--ac)}
.jqs .st{position:relative;padding-left:34px}
.jqs .sp{position:relative;padding:0 0 18px}.jqs .sp:before{content:"";position:absolute;left:-23px;top:26px;bottom:0;width:2px;background:#e3dff0}.jqs .sp:last-child:before{display:none}
.jqs .sp .dot{position:absolute;left:-34px;top:0;width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:800 11.5px/1 ${F};padding-top:1.5px;box-sizing:border-box;background:#efedf3;color:#8a86a0}
.jqs .sp.ok .dot{background:var(--ok);color:#fff}.jqs .sp.now .dot{background:var(--ac);color:#fff;box-shadow:0 0 0 5px #dfe6ff}
.jqs .sp h4{margin:0 0 4px;font-size:15px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-height:24px}
.jqs .sp p{margin:0;color:var(--sub);font-size:13px;word-break:keep-all}
.jqs .box{margin-top:8px;background:var(--in);border:1px solid var(--ln);border-radius:14px;padding:10px 12px;font-size:13px}
.jqs .qq,.jqs .wp{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:4px 0 8px;border-bottom:1px solid var(--ln);margin-bottom:4px}
.jqs .xy{display:inline-flex;align-items:center;height:20px;padding:1.5px 7px 0;box-sizing:border-box;border-radius:6px;background:#f1eff6;color:var(--sub);font:700 11px/1 ${F};white-space:nowrap}
.jqs .mi{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#ffe8a3,#e0a93a);flex:none;object-fit:cover}
.jqs img.mi{background:none}
.jqs .mt{border-top:1px solid var(--ln)}.jqs .mt:first-of-type{border-top:0}
.jqs .mh{all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:7px 0}
.jqs .mn{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis}
.jqs .mq{margin-left:auto;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.jqs .mq input{width:52px;height:28px;box-sizing:border-box;border:1px solid var(--ln);border-radius:8px;padding:0 6px;font:700 13px ${F};text-align:right;background:var(--in);color:var(--tx)}
.jqs .mq small{color:var(--sub);font-weight:700}
.jqs .mt.ok .mn{color:var(--ok)}.jqs .mt.ok .mq input{border-color:#9bd3a8}
.jqs .ar{color:var(--sub);width:14px;text-align:center}
.jqs .mw{padding:0 0 8px 38px}
.jqs .src{display:flex;gap:8px;align-items:flex-start;padding:6px 0}.jqs .src .pl{margin-top:1px}
.jqs .src.none{display:block;color:var(--sub);font-size:13px;padding:8px 0}
.jqs .sw{min-width:0;font-size:12.5px;line-height:1.55}.jqs .sw i{font-style:normal;color:var(--sub)}
.jqs .w1,.jqs .w2{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.jqs .w2{color:var(--sub)}.jqs .w2 b{color:var(--tx)}.jqs .w3{color:#7a5a00;word-break:keep-all}
.jqs .tip{word-break:keep-all;margin-top:10px;background:#fff8e6;border-radius:12px;padding:9px 12px;font-size:12.5px;color:#7a5a00;line-height:1.55}
.jqs .bt{display:flex;gap:8px;flex-wrap:wrap}
.jqs .go,.jqs .gh,.jqs .more{all:unset;cursor:pointer;height:34px;display:inline-flex;align-items:center;justify-content:center;padding:1.5px 15px 0;box-sizing:border-box;border-radius:999px;font:700 13px/1 ${F};white-space:nowrap;margin-top:10px}
.jqs .go{background:#1d1a2b;color:#fff}.jqs .gh{background:#efedf3;color:var(--sub)}.jqs .more{height:28px;padding:1.5px 12px 0;font-size:12px;background:#f1eff6;color:var(--sub);margin-top:6px}
.jqs .sum h3,.jqs .need h3{margin:0 0 8px;font-size:15px}
.jqs .mat,.jqs .need .row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--ln);font-size:13.5px}
.jqs .mat .q,.jqs .need .row b{margin-left:auto;font-weight:800;white-space:nowrap}.jqs .mat .q small{color:var(--sub);font-weight:600}
.jqs .sc{overflow:auto}.jqs table{border-collapse:separate;border-spacing:0;width:100%;font-size:13px}
.jqs th,.jqs td{padding:7px 5px;text-align:center;border-bottom:1px solid var(--ln);white-space:nowrap}
.jqs th{font-size:11.5px;color:var(--sub);font-weight:700}.jqs td:first-child,.jqs th:first-child{text-align:left;position:sticky;left:0;background:var(--in);z-index:1}
.jqs .job{display:inline-flex;align-items:center;gap:6px}
.jqs .c{all:unset;cursor:pointer;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font:800 12px/1 ${F};padding-top:1.5px;box-sizing:border-box;background:#f1eff6;color:#b3afc4}
.jqs .c.ok{background:var(--ok);color:#fff}.jqs .c.now{background:var(--ac);color:#fff}.jqs .c:hover{outline:2px solid #c9c4da}
.jqs .legend{font-size:12.5px;color:var(--sub);margin:10px 0 0;word-break:keep-all}
@media(max-width:900px){.jqs .A,.jqs .B{grid-template-columns:1fr}.jqs h1{font-size:32px}}
@media(max-width:520px){.jqs{padding-left:12px;padding-right:12px}.jqs .card{padding:14px}.jqs .cards{grid-template-columns:repeat(auto-fit,minmax(54px,1fr))}.jqs .st{padding-left:28px}.jqs .sp .dot{left:-30px}.jqs .sp:before{left:-19px}.jqs .box{padding:8px 9px}.jqs .mh{gap:7px}.jqs .mi{width:24px;height:24px;border-radius:7px}.jqs .mq input{width:44px;padding:0 4px}.jqs .ar{display:none}.jqs .mw{padding-left:0}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jqs-host{--card:rgba(32,30,42,.88);--ln:rgba(255,255,255,.09);--tx:#eceaf3;--sub:#a09cb0;--in:#25232f}
:root:not([data-theme="light"]) .jqs .tab.on,:root:not([data-theme="light"]) .jqs .go{background:#eceaf3;color:#1d1a2b}
:root:not([data-theme="light"]) .jqs .xy,:root:not([data-theme="light"]) .jqs .more,:root:not([data-theme="light"]) .jqs .c,:root:not([data-theme="light"]) .jqs .seg i,:root:not([data-theme="light"]) .jqs .sp .dot{background:#34313f}
:root:not([data-theme="light"]) .jqs .tip{background:#3a3120;color:#f0d79a}:root:not([data-theme="light"]) .jqs .w3{color:#f0d79a}}
`;
  let css = null;
  function mount(el) {
    host = el; S = load();
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    el.innerHTML = '<div class="jb-in jqs-root"></div>'; root = el.firstChild;
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    draw();
    data().then(() => { draw(); pull(); }).catch(e => { root.innerHTML = `<div class="jqs"><div class="card"><div class="src none">${esc(e.message)} — 새로고침 해 주세요.</div></div></div>`; });
  }
  function unmount() { if (saveT) { clearTimeout(saveT); push(); } host = null; root = null; }
  window.JamQuest = { mount, unmount };
})();
