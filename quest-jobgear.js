/* 👕 잡룩 — 퀘스트 페이지의 한 탭 (직업 전용 아티팩트 방어구 · 확장팩별)
 *   window.JamJobGear.mount(el, ctx) / unmount() — quest.js 가 탭을 처음 누를 때 이 파일을 받아 부름 (XM)
 *   ctx.ord = 직업 순서 (quest.js ROLE_ORD · 탱커 → 근딜 → 원딜 → 캐스터 → 힐러) — 없으면 아래 같은 순서
 *   데이터: data/quest/jobgear.json (tools/jobgear-build.py — 한섭 게임 데이터 번호로 이름 · 아이콘 · 레벨 · 얻는 곳)
 *     jobs[{ab, ko, exp:{확장팩 key:[카드]}}] · 카드 = 겉모습이 같은 단계 묶음 {key, ttl, ph:[폭,높이]?, tiers[{lb, st, il, lv, box?, pcs[{id, ko, slot, icon, il, src[]}]}]}
 *   사진: assets/jobgear/<카드 key>.webp (tools/jobgear-photos.py) · 사진이 없는 카드는 다섯 부위 아이콘
 *   저장: 고른 직업 · 확장팩만 이 브라우저(localStorage 'jamkeon.jobgear.v1') — 개인 기록 없음
 *   권한: quest.jobgear (quest.js 탭 목록이 거름)
 */
(() => {
  'use strict';
  if (window.JamJobGear) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.jobgear.v1';
  const ICO = n => { if (!n) return ''; const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('ko-KR');
  const ORD0 = ['PLD', 'WAR', 'DRK', 'GNB', 'MNK', 'DRG', 'NIN', 'SAM', 'RPR', 'VPR', 'BRD', 'MCH', 'DNC', 'BLM', 'SMN', 'RDM', 'PCT', 'WHM', 'SCH', 'AST', 'SGE', 'BLU'];
  const ROLE = { PLD: 't', WAR: 't', DRK: 't', GNB: 't', MNK: 'm', DRG: 'm', NIN: 'm', SAM: 'm', RPR: 'm', VPR: 'm', BRD: 'r', MCH: 'r', DNC: 'r', BLM: 'c', SMN: 'c', RDM: 'c', PCT: 'c', WHM: 'h', SCH: 'h', AST: 'h', SGE: 'h', BLU: 'l' };
  const ROLE_KO = { t: '탱커', m: '근거리', r: '원거리', c: '캐스터', h: '힐러', l: '리미티드 잡' };
  const SLOT = { head: '머리', body: '몸통', hands: '손', legs: '다리', feet: '발' };
  let D = null, dP = null, host = null, root = null, ctx = {}, S = null, css = null;
  const TS = {}; // 카드 key → 고른 단계 (이번 방문 동안만)

  function load() {
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    return Object.assign({ job: '', exp: 'all' }, o && typeof o === 'object' ? o : {});
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ job: S.job, exp: S.exp })); } catch (e) {} }
  function data() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(BASE + 'data/quest/jobgear.json?v=' + VER).then(r => { if (!r.ok) throw new Error('잡룩 자료를 못 받았어요'); return r.json(); })
      .then(j => (D = j)).catch(e => { dP = null; throw e; }));
  }

  // 직업 순서: quest.js 의 ROLE_ORD(한글 이름)를 받으면 그 순서
  function jobs() {
    const L = D.jobs.slice(), ko = ctx.ord;
    const idx = j => { if (Array.isArray(ko)) { const i = ko.indexOf(j.ko); if (i >= 0) return i; } const k = ORD0.indexOf(j.ab); return k < 0 ? 99 : k; };
    return L.sort((a, b) => idx(a) - idx(b));
  }
  const jIco = (ab, ko) => `<img class="qji" src="./assets/jobs/r/${esc(ab)}.png" alt="" width="30" height="30" onerror="this.outerHTML='<i class=&quot;qjx&quot;>${esc(String(ko || ab).slice(0, 1))}</i>'">`;

  /* ---------- 얻는 곳 글 ---------- */
  const costTxt = L => (L || []).map(c => c.id === 1 ? `${fmt(c.n)}길` : `${c.ko} ${fmt(c.n)}개`).join(' + ');
  function srcTxt(x) {
    const cond = [x.uq ? `퀘스트 「${x.uq}」 완료 후 열려요` : '', x.iq ? `퀘스트 「${x.iq}」 필요` : '', x.ach ? `업적 「${x.ach}」 필요` : ''].filter(Boolean);
    const shop = x.shop ? `「${x.shop}」` : '';
    switch (x.k) {
      case 'quest': return { t: 'quest', h: `「${x.q}」` };
      case 'free': return { t: 'free', h: shop || '무료', s: cond.join(' · ') };
      case 'gil': return { t: 'gil', h: `${fmt(x.g)}길`, s: shop };
      case 'shop': {
        const rest = (x.cost || []).filter(c => c.id !== x.up);
        if (x.up) return { t: 'up', h: `앞 단계 부위${rest.length ? ' + ' + costTxt(rest) : ''}`, s: [shop, ...cond].filter(Boolean).join(' · ') };
        return { t: 'shop', h: costTxt(x.cost) || '교환', s: [shop, ...cond].filter(Boolean).join(' · ') };
      }
    }
    return null;
  }
  const TAG = { quest: '퀘스트', free: '무료', gil: '길 상점', up: '강화', shop: '교환' };
  const lineH = o => `<div class="qjs"><span class="qjp qt-${o.t}">${TAG[o.t]}</span><span class="qjw"><span class="qjh">${esc(o.h)}</span>${o.s ? `<small>${esc(o.s)}</small>` : ''}</span></div>`;
  const srcLines = p => (p.src || []).map(srcTxt).filter(Boolean);

  /* ---------- 카드 ---------- */
  function photo(s, t) {
    if (s.ph) return `<div class="qjph"${/^#[0-9a-f]{6}$/i.test(s.ph[2] || '') ? ` style="background:${s.ph[2]}"` : ''}><img src="./assets/jobgear/${esc(s.key)}.webp" width="${s.ph[0]}" height="${s.ph[1]}" alt="${esc(s.ttl)} 세트 착용 모습" loading="lazy" decoding="async"></div>`;
    const by = {}; for (const p of t.pcs) by[p.slot] = p;
    return `<div class="qjph qjic" aria-label="${esc(s.ttl)} 세트 부위 아이콘">${['head', 'body', 'hands', 'legs', 'feet'].map(k => by[k] ? `<img class="qjs-${k}" src="${ICO(by[k].icon)}" alt="" loading="lazy">` : '').join('')}</div>`;
  }
  /* ---------- 염색 · 보강 ----------
   * 염색 칸 수(dy)와 재료 · 개수는 자료(jobgear.json)에서 · 사람 이름과 자리는 게임 데이터(ENpcResident · Level) 값
   * 효월 · 황금은 보강이 없고 역할 퀘스트를 끝내면 염색이 풀림 */
  const NPCS = { qst: ['알리스', '모르도나', '21.8, 8.7'], arr: ['카카란', '모르도나', '22.3, 5.6'], hw: ['세이카', '이딜샤이어', '6.7, 7.4'], hw2: ['욜렌', '이슈가르드 하층', '13.1, 11.8'], sb: ['게롤트', '에우레카: 아네모스 지대', '18.0, 32.3'], shb: ['카인타나', '모르도나', '22.8, 6.7'] };
  const who = k => { const [n, z, xy] = NPCS[k]; return `<b class="nm">${n}</b> <span class="qjat nm">${z} (${xy})</span>`; };
  const RQ = { t: '방어', h: '회복', m: '근거리 물리 공격', r: '원거리 물리 공격', c: '원거리 마법 공격' };
  const dyes = t => { const L = t.pcs.map(p => p.dy || 0); return [Math.min(...L), Math.max(...L)]; };
  const dyeTxt = t => { const [a, b] = dyes(t); return !b ? '염색 안 됨' : a === b ? `염색 ${b}칸` : `염색 ${a}–${b}칸`; };
  const mats = (t, f) => { const o = {}; for (const p of t.pcs) for (const x of p.src || []) if (x.k === 'shop' && f(x)) for (const c of x.cost || []) if (c.id !== x.up) o[c.ko] = (o[c.ko] || 0) + c.n; return Object.entries(o); };
  function dyeHow(s, ek, ab) {
    const T = s.tiers, ok = T.find(t => dyes(t)[1] > 0), role = ROLE[ab] || 'm', li = a => `<ol class="qjol">${a.map((x, i) => `<li><i>${i + 1}</i><span>${x}</span></li>`).join('')}</ol>`;
    const box = (h, b) => `<div class="qjup"><div class="qjuh">${h}</div>${b}</div>`, p = x => `<p>${x}</p>`;
    if (!ok) return box('이 옷은 염색할 수 없어요', p('보강하는 방법도 따로 없어요.'));
    if (role === 'l') return box('받자마자 바로 염색돼요', p('리미티드 잡 옷은 보강 없이 그대로 염색할 수 있어요.'));
    if (ek === 'ew' || ek === 'dt') return box('역할 퀘스트를 끝내면 염색돼요', p(`<b>${RQ[role]} 역할 퀘스트 ${ek === 'ew' ? '효월편' : '황금편'}</b>을 끝까지 하면 염색이 풀려요. 따로 보강할 필요는 없어요.`));
    const nm = `「${esc(ok.lb)}」`;
    if (ek === 'arr') { const m = mats(ok, x => x.up)[0] || ['보강재', 7];
      return box('보강하면 염색돼요', li([`${who('qst')}에게 「무지갯빛 전투 의복」 퀘스트를 해요. 「화려한 염색의 세계」를 먼저 해야 받을 수 있어요.`,
        `<b>${esc(m[0])} ${m[1]}개</b>를 준비해요. 머리 · 손 · 발은 1개씩, 몸통 · 다리는 2개씩이에요. 장터에서 사거나 연금술사가 만들어요.`,
        `${who('arr')}에게 입던 옷과 보강재를 주면 보강된 옷으로 바꿔 줘요. 능력치는 그대로예요.`])); }
    if (ek === 'hw') { const g = mats(T[1] || ok, x => x.up)[0];
      return box(`${nm}${josa(ok.lb)} 바로 염색돼요`, p(`직업 퀘스트 궤짝에서 받거나, ${who('hw2')}에게 센추리오 휘장으로 바꿔요.`) + (T.length > 1 && g ? p(`예전에 받은 「${esc(T[0].lb)}」${josa(T[0].lb)} ${who('hw')}에게 부위마다 ${fmt(g[1] / 5)}길을 주면 보강돼요.`) : '')); }
    if (ek === 'sb') return box(`끝까지 강화한 ${nm}만 염색돼요`, p(`${who('sb')}에게 앞 단계 옷과 크리스탈을 줘요. 아래는 다섯 부위를 모두 할 때예요.`)
      + li(T.slice(1).map(t => { const m = mats(t, x => x.up)[0] || ['', 0]; return `<span class="nm">${esc(t.lb)}</span> <b class="nm">${esc(m[0])} ${fmt(m[1])}개</b>`; })).replace('qjol', 'qjol qj2')
      + p('난속성 크리스탈은 아네모스 지대 마물에게서, 아네모스 크리스탈은 그곳 돌발 임무에서 나와요.'));
    const m = mats(ok, () => true)[0] || ['대장군의 조각상', 0];
    return box(`${nm}${josa(ok.lb)} 염색돼요`, p(`「${esc(T[0].lb)}」${josa(T[0].lb)} 보강할 수 없어서, 모양이 같은 옷을 새로 받아야 해요.`)
      + li([`<b>극 보즈야 추억전</b>에서 ${esc(m[0])}을 모아요. 다섯 부위에 <b class="nm">${fmt(m[1])}개</b>예요.`, `${who('shb')}에게 가서 바꿔요.`]));
  }
  const josa = w => { const c = String(w).replace(/[^가-힣]/g, '').slice(-1).charCodeAt(0) - 44032; return c % 28 ? '은' : '는'; };

  // 처음 보이는 단계: 얻는 곳이 적힌 첫 단계 (없으면 첫 단계)
  const firstTier = T => Math.max(0, T.findIndex(t => (t.box && t.box.length) || t.pcs.some(p => p.src && p.src.length)));
  function card(s, ex, ek) {
    const T = s.tiers, ti = Math.min(T.length - 1, TS[s.key] != null ? TS[s.key] : firstTier(T)), t = T[ti];
    const ils = [...new Set(T.map(x => x.il))], lv = Math.max(...T.map(x => x.lv));
    const ilTxt = ils.length > 1 ? `IL ${Math.min(...ils)}–${Math.max(...ils)}` : `IL ${ils[0]}`;
    const chips = T.length > 1 ? `<div class="qjt" role="group" aria-label="단계">${T.map((x, i) => `<button type="button" class="qjc${i === ti ? ' on' : ''}" data-tk="${esc(s.key)}" data-ti="${i}" aria-pressed="${i === ti}"><span class="nm">${esc(x.lb)}</span><b>${x.il}</b></button>`).join('')}</div>` : '';
    // 다섯 부위 얻는 곳이 모두 같으면 위에 한 번만
    const L = t.pcs.map(srcLines), sig = L.map(a => JSON.stringify(a)), same = sig.every(x => x === sig[0]);
    const box = (t.box || []).map(b => `<div class="qjs"><span class="qjp qt-quest">퀘스트</span><span class="qjw"><span class="qjh">「${esc(b.q)}」 보상</span><b class="nm qjbx">${esc(b.box)}</b>${b.bd ? `<small>${esc(b.bd)}</small>` : ''}</span></div>`).join('');
    const common = same && L[0].length ? L[0].map(lineH).join('') : '';
    const none = !box && L.every(a => !a.length) ? '<p class="qjn">게임 데이터에 적힌 얻는 곳이 없어요</p>' : '';
    const mix = new Set(t.pcs.map(p => p.lv + '/' + p.il)).size > 1; // 부위마다 레벨이 다르면(신생 첫 세트) 줄마다 적음
    const rows = t.pcs.map((p, i) => `<li class="qjr"><img class="qjm" src="${ICO(p.icon)}" alt="" width="34" height="34" loading="lazy"><div class="qjrb"><div class="qjrn"><span class="qjsl">${SLOT[p.slot] || ''}</span><span class="nm qjnm" title="${esc(p.ko)}">${esc(p.ko)}</span>${mix ? `<span class="qjlv nm">Lv ${p.lv} · IL ${p.il}</span>` : ''}</div>${!same && L[i].length ? `<div class="qjrs">${L[i].map(lineH).join('')}</div>` : ''}</div></li>`).join('');
    return `<article class="qjcard">${photo(s, t)}<div class="qjb"><div class="qjtt"><h4 class="nm">${esc(s.ttl)}${t.pcs.length > 1 ? ' 세트' : ''}</h4>${ex ? `<span class="qjpl qjex">${esc(ex)}</span>` : ''}<span class="qjpl">Lv ${lv}</span><span class="qjpl qjil">${ilTxt}</span><span class="qjpl ${dyes(t)[1] ? 'qjdy' : 'qjdn'}">${dyeTxt(t)}</span></div>${chips}
</div><div class="qjsum">${box}${common}${none}</div>${dyeHow(s, ek, S.job)}<ul class="qjl" aria-label="${esc(t.lb)} 부위">${rows}</ul></article>`;
  }

  function draw() {
    if (!root) return;
    if (!D) { root.innerHTML = '<div class="card"><div class="src none">잡룩 자료 받는 중…</div></div>'; return; }
    const JL = jobs(); let J = JL.find(j => j.ab === S.job) || JL[0]; S.job = J.ab;
    const has = k => !!(J.exp[k] && J.exp[k].length);
    if (S.exp !== 'all' && !has(S.exp)) S.exp = 'all';
    let prev = '';
    const pick = `<div class="qjj" role="group" aria-label="직업">${JL.map(j => { const r = ROLE[j.ab] || 'm', gap = prev && prev !== r ? ' qjgp' : ''; prev = r;
      return `<button type="button" class="qjb1 qr-${r}${gap}${j.ab === J.ab ? ' on' : ''}" data-gj="${esc(j.ab)}" aria-pressed="${j.ab === J.ab}" aria-label="${esc(j.ko)} (${ROLE_KO[r]})" title="${esc(j.ko)}">${jIco(j.ab, j.ko)}</button>`; }).join('')}</div>`;
    const ex = `<div class="qje" role="group" aria-label="확장팩"><button type="button" class="qjf${S.exp === 'all' ? ' on' : ''}" data-ge="all" aria-pressed="${S.exp === 'all'}">전체</button>${D.exp.map(e => `<button type="button" class="qjf${S.exp === e.k ? ' on' : ''}" data-ge="${e.k}" aria-pressed="${S.exp === e.k}"${has(e.k) ? '' : ' disabled'}>${esc(e.ko)}</button>`).join('')}</div>`;
    // 한 판에 모두 (확장팩 순서 · 카드마다 확장팩 알약)
    const secs = `<div class="qjg">${D.exp.filter(e => has(e.k) && (S.exp === 'all' || S.exp === e.k)).map(e => J.exp[e.k].map(s => card(s, e.ko, e.k)).join('')).join('')}</div>`;
    const n = D.exp.reduce((a, e) => a + (J.exp[e.k] || []).length, 0);
    root.innerHTML = `<div class="card qjtop">${pick}${ex}</div><div class="qjhd"><h2><span class="nm">${esc(J.ko)}</span> 잡룩</h2><span class="qjmeta nm">겉모습 ${n}벌</span></div>${secs}
      <p class="qjnote">직업 전용 방어구(아티팩트)를 겉모습별로 모았어요. 겉모습이 같고 강화만 다른 단계는 한 카드 안에서 골라 볼 수 있어요. 얻는 곳과 염색 칸은 게임 데이터에 적힌 것만 보여 드려요.</p>`;
  }

  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !root || !root.contains(b)) return;
    if (b.dataset.gj) { if (S.job === b.dataset.gj) return; S.job = b.dataset.gj; save(); draw(); const f = root.querySelector(`[data-gj="${S.job}"]`); if (f && e.detail === 0) f.focus({ preventScroll: true }); return; }
    if (b.dataset.ge) { if (S.exp === b.dataset.ge) return; S.exp = b.dataset.ge; save(); draw(); const f = root.querySelector(`[data-ge="${S.exp}"]`); if (f && e.detail === 0) f.focus({ preventScroll: true }); return; }
    if (b.dataset.tk) { // 단계 고르기: 그 카드만 다시 그림
      const k = b.dataset.tk, i = +b.dataset.ti, J = D && D.jobs.find(j => j.ab === S.job); if (!J) return;
      let s = null, ex = '', ek = ''; for (const e2 in J.exp) { const f2 = J.exp[e2].find(x => x.key === k); if (f2) { s = f2; ex = (D.exp.find(x => x.k === e2) || {}).ko || ''; ek = e2; } }
      if (!s) return; TS[k] = i;
      const old = b.closest('.qjcard'), tmp = document.createElement('div'); tmp.innerHTML = card(s, ex, ek); const nw = tmp.firstElementChild;
      old.replaceWith(nw); const f = nw.querySelector(`[data-ti="${i}"]`); if (f && e.detail === 0) f.focus({ preventScroll: true });
    }
  }

  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const CSS = `
.qjg .nm{white-space:nowrap;word-break:keep-all}
.qjg .qjtop{display:flex;flex-direction:column;gap:12px;margin-bottom:16px}
.qjg .qjj{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.qjg .qjb1{all:unset;cursor:pointer;box-sizing:border-box;width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--in);border:1px solid var(--ln);transition:transform .2s,box-shadow .2s,background .2s;flex:none}
.qjg .qjb1.qjgp{margin-left:10px}
.qjg .qjb1:hover{transform:translateY(-2px)}
.qjg .qjb1.on{background:#1d1a2b;border-color:#1d1a2b;box-shadow:0 0 0 3px color-mix(in srgb,var(--ac) 45%,transparent)}
.qjg .qjb1:focus-visible,.qjg .qjf:focus-visible,.qjg .qjc:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.qjg .qji{width:30px;height:30px;object-fit:contain;display:block}
.qjg .qjx{width:28px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font:800 12px/1 ${F};font-style:normal;color:#fff;background:#6b6781}
.qjg .qje{display:flex;flex-wrap:wrap;gap:6px}
.qjg .qjf{all:unset;cursor:pointer;box-sizing:border-box;height:31px;line-height:31px;display:inline-flex;align-items:center;justify-content:center;padding:1px 13px 0;border-radius:999px;background:var(--in);border:1px solid var(--ln);font:700 13px ${F};line-height:31px;white-space:nowrap;word-break:keep-all;color:var(--tx)}
.qjg .qjf:hover:not(:disabled){border-color:#c9c4da}.qjg .qjf.on{background:#1d1a2b;color:#fff;border-color:#1d1a2b}.qjg .qjf:disabled{opacity:.35;cursor:default}
.qjg .qjhd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:2px 2px 12px}
.qjg .qjhd h2{margin:0;font-size:22px;line-height:30px}.qjg .qjmeta{color:var(--sub);font-size:13px;font-weight:700}
.qjg .qjpl{height:22px;line-height:22px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0 9px;border-radius:999px;font-family:${F};font-size:11.5px;font-weight:800;white-space:nowrap;background:#efedf3;color:#6b6781;flex:none}
.qjg .qjpl.qjil{background:#f3efe2;color:#7a5a00}.qjg .qjpl.qjex{background:#e7edff;color:#3b5bdb}
.qjg .qjg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr));gap:14px;align-items:start}
.qjg .qjcard{display:grid;grid-template-columns:232px minmax(0,1fr);grid-template-rows:auto auto auto 1fr;column-gap:18px;row-gap:10px;background:var(--card);backdrop-filter:blur(14px);border:1px solid var(--in);border-radius:22px;box-shadow:0 10px 30px rgba(40,30,80,.07);padding:14px;min-width:0}
.qjg .qjph{grid-row:1/5;position:relative;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#7d7d80;align-self:start}
.qjg .qjsum{grid-column:2;grid-row:2}.qjg .qjl{grid-column:2;grid-row:4;align-self:start}
.qjg .qjup{grid-column:2;grid-row:3;padding:10px 12px;border-radius:12px;background:#f4eefe;font-size:12.5px;line-height:20px;word-break:keep-all;color:var(--tx)}
.qjg .qjuh{font-size:13.5px;line-height:20px;font-weight:800;color:#6d3fd0}
.qjg .qjup p{margin:5px 0 0}.qjg .qjup b{font-weight:800}.qjg .qjat{font-weight:700;color:#6d3fd0}
.qjg .qjol{list-style:none;margin:7px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}.qjg .qjol li{display:flex;gap:8px;align-items:flex-start}.qjg .qjol li>span{min-width:0}
.qjg .qjol i{flex:none;box-sizing:border-box;padding-top:1px;margin-top:0;width:20px;height:20px;border-radius:50%;background:#6d3fd0;color:#fff;font:800 11px/20px ${F};text-align:center}
.qjg .qj2 li>span{display:flex;flex:1;justify-content:space-between;gap:4px 10px;flex-wrap:wrap}
.qjg .qjpl.qjdy{background:#efe6ff;color:#6d3fd0}
.qjg .qjbx{font-weight:750;color:var(--tx)}
.qjg .qjph img{width:100%;height:100%;object-fit:contain;object-position:50% 50%;display:block}
.qjg .qjph.qjic{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,auto);align-content:center;justify-items:center;gap:10px;padding:14px;box-sizing:border-box;background:radial-gradient(circle at 50% 35%,#fff,#e6e9f3)}
.qjg .qjph.qjic img{width:48px;height:48px;border-radius:12px;object-fit:contain;box-shadow:0 2px 8px rgba(40,30,80,.18)}
.qjg .qjph.qjic .qjs-head{grid-column:1/3}.qjg .qjph.qjic .qjs-feet{grid-column:1/3}
.qjg .qjb{min-width:0;display:flex;flex-direction:column;gap:10px}
.qjg .qjtt{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.qjg .qjtt h4{margin:0 4px 0 0;font-size:17px;line-height:24px;font-weight:800}
.qjg .qjt{display:flex;flex-wrap:wrap;gap:5px}
.qjg .qjc{all:unset;cursor:pointer;box-sizing:border-box;height:26px;line-height:26px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:1px 10px 0;border-radius:999px;background:#f1eff6;color:var(--sub);font:700 12px ${F};line-height:26px;white-space:nowrap;word-break:keep-all;transition:background .2s,color .2s}
.qjg .qjc b{font-weight:800;opacity:.7;font-size:11px}
.qjg .qjc:hover{background:#e4e0ee}.qjg .qjc.on{background:#1d1a2b;color:#fff}.qjg .qjc.on b{opacity:.75}
.qjg .qjsum:empty{display:none}
.qjg .qjsum{display:flex;flex-direction:column;gap:6px;padding:9px 11px;border-radius:12px;background:var(--in);border:1px solid var(--ln)}
.qjg .qjs{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;line-height:19px}
.qjg .qjp{height:22px;line-height:22px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1.5px 8px 0;border-radius:999px;font-family:${F};font-size:11px;font-weight:800;white-space:nowrap;flex:none;margin-top:-1.5px}
.qjg .qt-quest{background:#efe6ff;color:#6d3fd0}.qjg .qt-free{background:#e6f6ea;color:#2b7a3b}.qjg .qt-gil{background:#fff4d6;color:#9a6c00}.qjg .qt-up{background:#e7edff;color:#3b5bdb}.qjg .qt-shop{background:#ffe9dc;color:#b4501d}
.qjg .qjw{display:flex;flex-direction:column;min-width:0;word-break:keep-all}
.qjg .qjh{color:var(--tx);font-weight:650}.qjg .qjw small{color:var(--sub);font-size:11.5px;line-height:17px}
.qjg .qjn{margin:0;color:var(--sub);font-size:12.5px;line-height:19px}
.qjg .qjl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.qjg .qjr{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--ln)}.qjg .qjr:first-child{border-top:0}
.qjg .qjm{width:34px;height:34px;border-radius:9px;flex:none;background:#2b2e3b}
.qjg .qjrb{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px;padding-top:1px}
.qjg .qjrn{display:flex;align-items:center;gap:7px;min-width:0;min-height:30px}
.qjg .qjsl{flex:none;width:30px;color:var(--sub);font-size:11.5px;font-weight:800;white-space:nowrap}
.qjg .qjlv{margin-left:auto;flex:none;color:var(--sub);font-size:11px;font-weight:700}
.qjg .qjnm{font-size:13.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;min-width:0}
.qjg .qjrs{display:flex;flex-direction:column;gap:4px;padding-left:37px}
.qjg .qjnote{margin:14px 2px 0;color:var(--sub);font-size:12.5px;line-height:20px;word-break:keep-all}
@media(max-width:520px){.qjg .qjcard{grid-template-columns:138px minmax(0,1fr);column-gap:12px;row-gap:8px;padding:11px;border-radius:18px}.qjg .qjph{grid-row:1}.qjg .qjsum,.qjg .qjl,.qjg .qjup{grid-column:1/3}.qjg .qjsum{grid-row:2}.qjg .qjup{grid-row:3}.qjg .qjl{grid-row:4}.qjg .qjb1.qjgp{margin-left:0}.qjg .qjj{gap:6px 7px}.qjg .qjph{border-radius:12px}.qjg .qjph.qjic{gap:6px;padding:8px}.qjg .qjph.qjic img{width:36px;height:36px}
.qjg .qjb1{width:40px;height:40px}.qjg .qji{width:27px;height:27px}.qjg .qjrs{padding-left:0}.qjg .qjsl{width:26px}.qjg .qjm{width:30px;height:30px}.qjg .qjs{gap:6px}}
@media(prefers-reduced-motion:reduce){.qjg .qjb1,.qjg .qjc{transition:none}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .qjg .qjb1.on,:root:not([data-theme="light"]) .qjg .qjf.on,:root:not([data-theme="light"]) .qjg .qjc.on{background:#eceaf3;color:#1d1a2b;border-color:#eceaf3}
:root:not([data-theme="light"]) .qjg .qjc,:root:not([data-theme="light"]) .qjg .qjpl{background:#34313f;color:var(--sub)}:root:not([data-theme="light"]) .qjg .qjpl.qjil{background:#3a3120;color:#f0d79a}:root:not([data-theme="light"]) .qjg .qjpl.qjex{background:#26304f;color:#9db4ff}
:root:not([data-theme="light"]) .qjg .qjph.qjic{background:radial-gradient(circle at 50% 35%,#4a4f63,#2b2e3b)}
:root:not([data-theme="light"]) .qjg .qjup{background:#2b2440}:root:not([data-theme="light"]) .qjg .qjuh,:root:not([data-theme="light"]) .qjg .qjat{color:#c6b0ff}:root:not([data-theme="light"]) .qjg .qjpl.qjdy{background:#33284d;color:#c6b0ff}
:root:not([data-theme="light"]) .qjg .qt-quest{background:#33284d;color:#c6b0ff}:root:not([data-theme="light"]) .qjg .qt-free{background:#1f3a29;color:#7fd296}:root:not([data-theme="light"]) .qjg .qt-gil{background:#3a3120;color:#f0d79a}:root:not([data-theme="light"]) .qjg .qt-up{background:#26304f;color:#9db4ff}:root:not([data-theme="light"]) .qjg .qt-shop{background:#3d2c1c;color:#f3b77a}}
`;
  function mount(el, c) {
    host = el; ctx = c || {}; S = load();
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    el.innerHTML = '<div class="qjg"></div>'; root = el.firstChild;
    root.addEventListener('click', onClick);
    draw();
    data().then(() => { draw(); openAt(); }).catch(e => { if (root) root.innerHTML = `<div class="card"><div class="src none">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'quest' || o.tab !== 'jobgear' || !D || !root) return; window.JamOpenAt = null;
    const j = o.job && D.jobs.find(x => x.ab === o.job || x.ko === o.job); if (j) { S.job = j.ab; S.exp = 'all'; save(); draw(); }
  }
  addEventListener('jam:openat', openAt);
  function unmount() { if (root) root.removeEventListener('click', onClick); host = root = null; }
  window.JamJobGear = { mount, unmount };
})();
