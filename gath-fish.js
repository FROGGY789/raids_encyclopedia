/* gath-fish.js — 🎣 채집 도우미 낚시 (4단계: 어부 목록 줄 · 🎣 낚시 도감 · 물고기 상세 조각)
 *
 * gath.js 가 처음 필요할 때만 받음 (같은 ?v=). 데이터는 data/gather/fish.json (README 참고).
 * 다음 기회(시간 · 날씨 · 바로 전 날씨)는 gath-alarm.js 의 날씨 공식(JamGathAlarm.fishWins)으로 계산.
 * 잡은 물고기 체크는 localStorage 'jamkeon.gath.caught' (JamGathAlarm.caught) — 로그인하면 계정에도 저장(gath-alarm.js · 권한 gath.sync).
 * 목록 · 즐겨찾기 · 알람에서 물고기 id = 1000000 + 품목 id (채집터 id 와 겹치지 않게).
 */
(function () {
  'use strict';
  if (window.JamGathFish) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const img = (ic, cls) => `<img class="ic${cls ? ' ' + cls : ''}" src="${ICO(ic)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
  const EXP = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const FID = 1000000;
  const EM = 175000 / 60;
  const two = n => String(n).padStart(2, '0');
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  // 게임 안 이름 (한국 서버 Action / Status 시트): 강력한 낚아채기 · 섬세한 낚아채기 · 생미끼 낚시 · 어부의 직감
  const TUG = { 1: ['!', '약한 입질'], 2: ['!!', '강한 입질'], 3: ['!!!', '매우 강한 입질'] };
  const HS = { 1: '강력한 낚아채기', 2: '섬세한 낚아채기' };
  const LURE = { 1: '거대한 루어', 2: '소박한 루어' };
  // 제작 직업 (ClassJob id 8~15, 한국 서버 이름)
  const CRAFT = { 8: '목수', 9: '대장장이', 10: '갑주제작사', 11: '보석공', 12: '가죽공', 13: '재봉사', 14: '연금술사', 15: '요리사' };
  const GA = () => window.JamGathAlarm;

  /* ---------- 데이터 ---------- */
  let D = null, dP = null, E = [], ALL = [], BY = new Map(), FB = new Map(), IJ = null; // IJ = 어부의 직감 요령 (data/gather/fishintu.json)
  const ZN = z => (D && D.zones[z]) || {};
  const IT = id => (D && D.items[id]) || (IJ && IJ.items && IJ.items[id] && [IJ.items[id][0], null, IJ.items[id][1]]) || [null, null, 0];
  const itKo = id => { const f = FB.get(+id); if (f) return f.ko || f.en; const x = IT(id); return x[0] || x[1] || ''; };
  const itIc = id => { const f = FB.get(+id); return f ? f.ic : IT(id)[2]; };
  const W = id => (D && D.w[id]) || [null, '', 0];
  const wKo = id => W(id)[0] || W(id)[1];
  function load() {
    return dP || (dP = Promise.all([fetch('./data/gather/fish.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
      fetch('./data/gather/ocean.json?v=' + VER).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('./data/gather/fishintu.json?v=' + VER).then(r => r.ok ? r.json() : null).catch(() => null)]).then(([j, o, ij]) => { D = j; OD = o; IJ = ij; prep(); return j; }).catch(e => { dP = null; throw e; }));
  }
  // 미끼별 입질 비율 (낚시꾼들이 남긴 기록) — 상세 창을 처음 열 때만 받음
  let BT = null, btP = null;
  function loadBT() {
    return btP || (btP = fetch('./data/gather/fishbait.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => { BT = j.s || {}; return BT; }).catch(e => { btP = null; BT = {}; return BT; }));
  }
  function fillStrat(root) {
    (root || document).querySelectorAll('[data-fst]').forEach(el => { const [fid, sid] = el.dataset.fst.split(':'); const f = FB.get(+fid); const sx = f && f.s.find(x => x.s === +sid); if (sx) el.outerHTML = stratHtml(f, sx); });
  }
  // 🎯 이렇게 노리세요: 입질 시간·강도 + 같은 미끼 경쟁종으로 전략 만들기 (데이터에 있는 것만)
  const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
  const joRo = w => { const c = String(w).charCodeAt(String(w).length - 1), j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
  function stratHtml(f, s) {
    if (!s.bt && !s.tg) return '';
    const ch = (s.b || []).slice().sort((a, b) => a.length - b.length)[0] || [];
    const bait = ch.length ? ch[ch.length - 1] : null;
    const [a, b] = s.bt || [null, null];
    const tg = s.tg;
    const T = n => `<i class="fz-tq t${n}">${TUG[n][0]}</i>`;
    const fn = esc(f.ko || f.en);
    const row = BT && bait != null && BT[s.s] && BT[s.s][bait];
    const tot = row ? row[0] : 0, ok = row && tot >= 30;
    const comp = ok ? row[1].map(([id, pc]) => { const g = FB.get(id); const sx = g && g.s.find(x => x.s === s.s); return g && sx ? { id, g, pc, tg: sx.tg, bt: sx.bt } : null; }).filter(Boolean) : [];
    const mine = comp.find(c => c.id === f.id);
    const others = comp.filter(c => c.id !== f.id);
    const st = [];
    if (s.pr) st.push(`${s.pr.map(([id, n]) => `<span class="fz-sc">${img(itIc(id), 's')}${esc(itKo(id))}</span> <b>${n}마리</b>`).join(' · ')} 먼저 낚기 → <b>직감</b>이 뜨면 시작`);
    if (ch.length) st.push(ch.length > 1 ? `${ch.map((id, i) => `<span class="fz-sc">${img(itIc(id), 's')}${esc(itKo(id))}</span>`).join('<span class="fz-ar">→</span>')} <span class="fz-mu">마지막 물고기로 생미끼</span>` : `<span class="fz-sc">${img(itIc(ch[0]), 's')}${esc(itKo(ch[0]))}</span> 끼우고 던지기`);
    // 생미끼 물고기 낚는 요령: 체인 중간 물고기마다 (이 낚시터 · 앞 미끼 기준)
    for (let i = 1; i < ch.length; i++) {
      const mid = ch[i], prev = ch[i - 1], g = FB.get(+mid), sx = g && g.s.find(x => x.s === s.s);
      if (!g || !sx) continue;
      const mn = esc(g.ko || g.en), mr = BT && BT[s.s] && BT[s.s][prev], mok = mr && mr[0] >= 30;
      const mc = mok ? mr[1].map(([id, pc]) => { const h = FB.get(id); const hx = h && h.s.find(x => x.s === s.s); return h && hx ? { id, h, pc, tg: hx.tg, bt: hx.bt } : null; }).filter(Boolean) : [];
      const me = mc.find(c => c.id === +mid);
      const ri = [];
      if (sx.tg && sx.bt) ri.push(`${T(sx.tg)} <b>${sx.bt[0]}~${sx.bt[1]}초</b>에 낚아채기`);
      else if (sx.tg) ri.push(`${T(sx.tg)}일 때 낚아채기`);

      let tip = '';
      if (sx.tg && mok) {
        const ot = [...new Set(mc.filter(c => c.id !== +mid && c.tg && c.tg !== sx.tg).map(c => c.tg))];
        if (ot.length) tip += ` · ${ot.map(T).join('')}는 무시`;
        if (sx.bt) {
          const sm = mc.filter(c => c.id !== +mid && c.tg === sx.tg && c.bt && Math.min(sx.bt[1], c.bt[1]) > Math.max(sx.bt[0], c.bt[0]));
          if (!sm.length) tip += ` · 이 입질은 ${jo(mn, '이', '가')} 거의 확실`;
          else { const le = Math.max(...sm.map(c => c.bt[1])); const fs = Math.min(...sm.map(c => c.bt[0])); tip += (le < sx.bt[1] ? ` · <b>${le}초 넘어</b> 오면 거의 ${mn}` : '') + (fs > sx.bt[0] ? ` · <b>${fs}초 전</b>에 오면 거의 ${mn}` : '') + ` · 같은 입질 ${esc(sm.slice(0, 2).map(c => `${c.h.ko || c.h.en} ${c.bt[0]}~${c.bt[1]}초`).join(', '))}`; }
        }
      }
      st.push(`<b>생미끼 낚기</b><span class="fz-sc">${img(g.ic, 's')}${mn}</span> ${ri.join(' ')}${me ? ` <span class="fz-mu">— ${esc(itKo(prev))} 입질의 ${Math.round(me.pc)}%</span>` : ''}${tip ? `<span class="fz-mu">${tip}</span>` : ''}`);
    }
    if (tg && ok) {
      const ot = [...new Set(others.filter(c => c.tg && c.tg !== tg).map(c => c.tg))];
      ot.forEach(t => { const nm = others.filter(c => c.tg === t).map(c => c.g.ko || c.g.en); st.push(`${T(t)}는 <b>무시</b> <span class="fz-mu">— 이 미끼에 ${T(t)}는 ${esc(nm.slice(0, 3).join('·'))}${nm.length > 3 ? ' 등' : nm.length === 1 ? '뿐' : ''}</span>`); });
    } else if (tg) st.push(`${T(tg)}일 때만 낚아채기 <span class="fz-mu">— 다른 입질은 이 물고기가 아니에요</span>`);
    if (a != null) st.push(`<b>${a}초 전</b>에 오는 입질은 <b>무시</b> <span class="fz-mu">— ${jo(fn, '은', '는')} ${a}초 전에 안 물어요</span>`);
    if (b != null) st.push(`<b>${b}초</b>가 지나면 <b>거두고 다시 던지기</b>`);
    const same = others.filter(c => c.tg === tg && c.bt);
    if (ok && a != null) {
      const ov = same.map(c => ({ c, o: Math.max(0, Math.min(b, c.bt[1]) - Math.max(a, c.bt[0])) })).filter(x => x.o > 0);
      const lastEnd = ov.length ? Math.max(...ov.map(x => x.c.bt[1])) : null;
      if (!ov.length) st.push(`이 미끼로 ${T(tg)}가 ${a}~${b}초에 오면 <b>바로 낚아채기</b> <span class="fz-mu">— 같은 입질로 겹치는 물고기가 없어요</span>`);
      else {
        if (lastEnd < b) st.push(`<b>${lastEnd}초 넘어</b> 오는 ${T(tg)}는 거의 확실 <span class="fz-mu">— 이 구간엔 ${fn}만 남아요</span>`);
        const top = ov.map(x => ({ ...x, sc: x.c.pc * x.o / Math.max(1, x.c.bt[1] - x.c.bt[0]) })).sort((p, q) => q.sc - p.sc)[0];
        st.push(`<span class="fz-sc">${img(top.c.g.ic, 's')}${esc(top.c.g.ko || top.c.g.en)}</span>${/[가-힣]$/.test(top.c.g.ko || '') && ((top.c.g.ko.charCodeAt(top.c.g.ko.length - 1) - 0xac00) % 28) ? '을' : '를'} 낚으면 <span class="fz-sl">교방</span> <span class="fz-mu">— ${a}~${b}초에 제일 많이 겹치는 경쟁종</span>`);
      }
    }
    const pre = s.pr ? '직감 띄우고 → ' : ch.length > 1 ? '생미끼로 ' : '';
    const hero = a != null ? `${pre}<span class="fz-sec">${a}~${b}초</span> 사이의 ${tg ? T(tg) : '입질'}만 챈다` : `${pre}${T(tg)}만 챈다`;
    // 같은 미끼로 함께 무는 물고기 그래프 (목표 물고기 · 미끼 · 단계 제목)
    const mkTL = (tid, bt0, tq, A, B, head) => {
      const rw = BT && bt0 != null && BT[s.s] && BT[s.s][bt0];
      if (A == null) return '';
      if (!rw || rw[0] < 30) return bt0 != null && BT ? `<div class="fz-src">${head ? head + ' · ' : ''}이 미끼로 낚은 기록이 적어서 경쟁종 표는 생략했어요.</div>` : '';
      const cm = rw[1].map(([id, pc]) => { const g = FB.get(id); const sx = g && g.s.find(x => x.s === s.s); return g && sx ? { id, g, pc, tg: sx.tg, bt: sx.bt } : null; }).filter(Boolean);
      const tn = esc(itKo(tid)), mn = cm.find(c => c.id === +tid);
      const list = cm.filter(c => c.bt).sort((p, q) => (p.id === +tid) - (q.id === +tid) || q.pc - p.pc);
      const MX = Math.max(30, ...list.map(c => c.bt[1])) + 2, X = t => (t / MX * 100).toFixed(2);
      const ticks = []; for (let t = 0; t <= MX; t += 5) ticks.push(`<span style="left:${X(t)}%">${t}</span>`);
      const tf = FB.get(+tid);
      return `<div class="fz-tlh"><b>${head || '같은 미끼로 함께 무는 물고기'}</b><small>입질 시간 · 이 미끼 비율</small></div>
        <div class="fz-tlw"><div class="fz-zl"><span style="left:${X(A / 2)}%">무시</span><span class="c" style="left:${X((A + B) / 2)}%">챈다</span><span class="g" style="left:${X((B + MX) / 2)}%">거두기</span></div>
        <div class="fz-tlb"><div class="fz-zn"><i class="z0" style="left:0;width:${X(A)}%"></i><i class="z1" style="left:${X(A)}%;width:${(X(B) - X(A)).toFixed(2)}%"></i><i class="z2" style="left:${X(B)}%;right:0"></i></div>
        ${list.map(c => `<div class="fz-tr${c.id === +tid ? ' me' : ''}${c.tg !== tq ? ' off' : ''}"><div class="nm">${img(c.g.ic, 's')}<em class="tqc">${c.tg ? T(c.tg) : ''}</em><span>${esc(c.g.ko || c.g.en)}</span></div><div class="br"><b style="left:${X(c.bt[0])}%;width:${(X(c.bt[1]) - X(c.bt[0])).toFixed(2)}%">${c.id === +tid ? `<em${+X(c.bt[1]) > 70 ? ' class="l"' : ''}>${c.bt[0]}~${c.bt[1]}초</em>` : ''}</b></div><div class="pc"><span style="width:${Math.min(100, c.pc * 2.5)}%"></span><small>${c.pc}%</small></div></div>`).join('')}</div>
        <div class="fz-ax">${ticks.join('')}</div></div>
        <div class="fz-src">낚시꾼들이 남긴 기록 기준 · 이 낚시터에서 ${esc(joRo(itKo(bt0)))} ${rw[0].toLocaleString('ko-KR')}번${mn ? '' : ` · 기록에 ${jo(tn, '이', '가')} 없어요`} · 비율은 시간·날씨 상관없이 전체 평균${tf && tf.s.some(limS) ? `이라, ${tn} 시간대에는 실제로 더 자주 물어요` : '이에요'}.</div>`;
    };
    let tl = '';
    let shown = 0;
    for (let i = 1; i < ch.length; i++) {
      const g = FB.get(+ch[i]), sx = g && g.s.find(x => x.s === s.s);
      // 그래프가 쓸모 있을 때만: 같은 입질 경쟁종이 시간으로 갈라질 때 (일부만 겹침)
      const rw = g && sx && sx.bt && sx.tg && BT && BT[s.s] && BT[s.s][ch[i - 1]];
      const need = rw && rw[0] >= 30 && rw[1].some(([id, pc]) => { if (id === +ch[i] || pc < 5) return false; const h = FB.get(id), hx = h && h.s.find(x => x.s === s.s); if (!hx || hx.tg !== sx.tg || !hx.bt) return false; const lo = Math.max(sx.bt[0], hx.bt[0]), hi = Math.min(sx.bt[1], hx.bt[1]); return hi > lo && (hx.bt[0] > sx.bt[0] || hx.bt[1] < sx.bt[1]) && (L => { const fr = L - (hi - lo); return fr >= 3 && fr / L >= 0.3; })(sx.bt[1] - sx.bt[0]); });
      if (need) shown++;
      if (need) tl += mkTL(ch[i], ch[i - 1], sx.tg, sx.bt[0], sx.bt[1], `${i}단계 · ${esc(joRo(itKo(ch[i - 1])))} 생미끼 ${esc(itKo(ch[i]))} 낚기`);
    }
    tl += mkTL(f.id, bait, tg, a, b, shown ? `${ch.length}단계 · ${esc(joRo(itKo(bait)))} ${fn} 낚기` : '');
    return `<section class="fz-st" aria-label="이렇게 노리세요"><h3>🎯 이렇게 노리세요</h3><div class="fz-hero"><small>한 줄 요약</small><div>${hero}</div></div><ol class="fz-sts">${st.map(x => `<li><span>${x}</span></li>`).join('')}</ol>${tl}</section>`;
  }
  const limS = s => !!(s.t || (s.w && s.w.length) || (s.pw && s.pw.length));

  /* ---------- ⚡ 직감 요령 (data/gather/fishintu.json · tools/fish-intuition-build.js) ---------- */
  // 직감 시간: 현실 초 → 「5분 50초」 / 에오르제아 시간(현실 175초 = ET 1시간)
  const durTxt = sec => { const m = Math.floor(sec / 60), r = sec % 60; return (m ? m + '분' : '') + (r ? (m ? ' ' : '') + r + '초' : ''); };
  const etTxt = sec => { const em = sec * 60 / 175, r = Math.round(em), h = Math.floor(r / 60), mm = r % 60; return (Math.abs(em - r) > 0.05 ? '약 ' : '') + (h ? h + '시간' : '') + (mm ? (h ? ' ' : '') + mm + '분' : ''); };
  const ijOf = f => IJ && IJ.f && IJ.f[f.id] || null;
  const subset = (a, b) => !!(a && a.length && b && b.length && a.every(x => b.includes(x)));
  // 도착 계산은 「직감 낚시」 탭과 같은 것(gath-intu.js)을 씀 — 직감 물고기 상세를 처음 열 때만 받음
  let igP = null, igBad = false;
  function loadIG() {
    return igP || (igP = Promise.all([window.JamGathIntu || new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-intu.js?v=' + VER; s.onload = ok; s.onerror = () => no(new Error('직감 낚시 코드를 못 받았어요')); document.head.appendChild(s); }), GA() || (window.JamHub && window.JamHub.gathAlarm ? window.JamHub.gathAlarm() : null)])
      .then(() => window.JamGathIntu.load()).then(() => { igBad = false; }, () => { igBad = true; igP = null; }));
  }
  const fillIG = () => document.querySelectorAll('[data-fij]').forEach(el => { const [id, sp] = el.dataset.fij.split(':'), e = BY.get(+id); if (e) el.outerHTML = intuHtml(atSpot(e, sp)); });
  function intuHtml(e) {
    const f = e.f, ij = ijOf(f); if (!ij) return '';
    const IG = window.JamGathIntu, rd = !!(IG && IG.ready() && IG.has(f.id));
    if (!rd && !igBad) { loadIG().then(fillIG); return `<section class="fz-ij" data-fij="${e.id}:${e.sp_id}" aria-label="직감 요령"><h3>⚡ 직감 요령</h3><div class="fz-ihs">도착 시각을 계산하는 중…</div></section>`; }
    const ev = +e.sp_id === +ij.s ? e : atSpot(e, ij.s), s = ev.s, now = Date.now();
    const fn = f.ko || f.en, TG = n => `<span class="fz-ip t${n}" data-jtip="${TUG[n][1]}">${TUG[n][0]}</span>`;
    const P = ij.pr.slice().sort((x, y) => (ij.pr.some(q => q !== y && (q.b || []).includes(y.id)) ? 1 : 0) - (ij.pr.some(q => q !== x && (q.b || []).includes(x.id)) ? 1 : 0)), est = ij.est, cond = P.filter(p => p.t || p.w || p.pw);
    const o = rd ? IG.opp(f.id, now) : null, T = t => IG.dhm(t, now), lim = !!(o && !o.any), mk = id => lim && o.marks.find(m => m.id === id) || null;
    // 먼저 잡을 물고기가 모두 창이 열린 뒤에야 물면 미리 채울 수 없음
    const inWin = lim && P.every(p => { const m = mk(p.id); return m && m.a >= o.S; }), winMin = lim ? Math.round((o.E - o.S) / 60e3) : null;
    // 한 줄 요약
    let small, big, pill = '', subl = '';
    if (!o) { small = '도착 시각'; big = `<b>${rd ? '90일 안에 창이 없어요' : '도착 계산을 못 불러왔어요'}</b>`; }
    else if (o.any) { small = '창이 따로 없어요 · 언제든 채우면 돼요'; big = est ? `<b>직감까지 입질만 약 <em>${est.lead}분</em></b>` : '<b>채우는 시간은 확인 안 됨</b>'; }
    else {
      const st = IG.stOf(o, now);
      small = `다음 창 ${T(o.S)} ~ ${hm(o.E)} · 약 ${winMin}분`;
      big = `<b>늦어도 <em>${T(o.arrive)}</em>까지 도착</b>`;
      if (st === 'open') pill = `<span class="fz-iq g">지금 열려 있어요 · ${hm(o.E)}까지</span>`;
      else if (st === 'go') pill = '<span class="fz-iq">지금 출발</span>';
      else if (o.safe && o.safe > now) pill = `<span class="fz-iq">넉넉히 ${T(o.safe)}</span>`;
      subl = [o.tight ? '먼저 잡을 물고기를 채우기에 빠듯해요.' : o.unk ? '채우는 시간 기록이 모자라요. 더 일찍 가면 좋아요.' : '', '이동 시간은 들어 있지 않아요.'].filter(Boolean).join(' ');
      subl = `<div class="fz-ihs">${subl}</div>`;
    }
    // 단계: 먼저 잡을 물고기
    const bChip = (id, i) => `<span class="fz-b">${img(itIc(id), 's')}<span>${esc(itKo(id))}</span></span>`;
    const steps = P.map((p, i) => {
      const ch = p.b || [];
      const row = [ch.length ? ch.map(bChip).join('<span class="fz-ar">→</span>') + (ch.length > 1 ? '<span class="fz-ip n">생미끼</span>' : '') : '<span class="fz-na">미끼 정보 없음</span>'];
      if (p.how === 'r') row.push('<span class="fz-ip n" data-jtip="낚시꾼들이 남긴 기록에서 이 물고기가 가장 잘 낚인 미끼예요">기록 기준</span>');
      if (p.tg) row.push(TG(p.tg));
      if (p.hs) row.push(`<span class="fz-ip v">${HS[p.hs]}</span>`);
      if (p.bt) row.push(`<span class="fz-ibt">${p.bt[0]}~${p.bt[1]}초</span>`);
      if (p.lu) row.push(`<span class="fz-ip y">${LURE[p.lu]}</span>`);
      if (p.coll) row.push('<span class="fz-ip g">소장품</span>');
      const cd = p.t || p.w || p.pw ? `<div class="fz-icd">${esc(condShort(p))}에만 낚여요${mk(p.id) ? ` · <b>${T(mk(p.id).a)} ~ ${hm(mk(p.id).b)}</b>` : ''}</div>` : '';
      return `<li><span class="fz-ino">${i + 1}</span><div><div class="fz-itt">${img(itIc(p.id), 's')}<b>${esc(itKo(p.id))}</b><em>${p.n}마리</em></div><div class="fz-irw">${row.join('')}</div>${cd}</div></li>`;
    });
    const tch = ij.bait ? [ij.bait] : bestChain(s) || [];
    const lastB = P.length && P[P.length - 1].b ? P[P.length - 1].b : null;
    let zl;
    if (ij.mo) zl = `마지막 ${esc(jo(itKo(ij.mo), '은', '는'))} 바로 생미끼로 써서 ${esc(jo(fn, '을', '를'))} 노려요`;
    else if (tch.length && !(lastB && lastB.join() === tch.join())) zl = `직감이 뜨면 ${tch.length > 1 ? tch.map(id => esc(itKo(id))).join(' → ') + ' 생미끼로' : esc(joRo(itKo(tch[0])))} ${esc(jo(fn, '을', '를'))} 노려요`;
    else if (tch.length) zl = `미끼를 그대로 두고 ${esc(jo(fn, '을', '를'))} 노려요`;
    else zl = `직감이 뜨면 ${esc(jo(fn, '을', '를'))} 노려요`;
    steps.push(`<li class="zap"><span class="fz-ino">⚡</span><div><div class="fz-itt"><b>어부의 직감 ${durTxt(ij.d)}</b><small>에오르제아 ${etTxt(ij.d)}</small></div>${ij.alt ? `<div class="fz-icd">자료에 따라 ${durTxt(ij.alt)}로 적힌 곳도 있어요 · 짧은 쪽 기준</div>` : ''}<div class="fz-isb">${zl}</div></div></li>`);
    // 요령 · 유지 · 주의
    const how = [], keep = [], warn = [];
    if (ij.tool) how.push(`${esc(jo(itKo(ij.tool), '이', '가'))} 있어야 낚을 수 있어요.`);
    (ij.tips || []).forEach(([k, t]) => (k === 'keep' ? keep : k === 'warn' ? warn : how).push(esc(t)));
    const tot = P.reduce((t, p) => t + p.n, 0);
    const tm = lim && o.trig ? mk(o.trig) : null, tn = o && o.trig ? itKo(o.trig) : '', dt = durTxt(ij.d);
    if (tm && !o.hold && tm.b <= o.S) keep.push(`${esc(jo(tn, '은', '는'))} 창이 열리기 직전까지만 물어요. 직감 ${dt}이 창까지 이어지게, 마지막 1마리는 그 시간 끝쪽에 낚으세요.`);
    else if (lim && !inWin && !o.hold && !(tm && P.find(p => p.id === o.trig).coll)) keep.push(tot > 1 ? `잡은 마릿수는 같은 낚시터에 있으면 그대로 남아요. 직감은 ${dt}뿐이니 마지막 1마리는 창이 열린 뒤에 낚으세요 — 창이 열리기 전에 마지막 물고기가 물면 낚아채지 않고 흘려보내면 돼요.` : `1마리만 낚으면 바로 직감이 켜져요. 직감은 ${dt}뿐이니 창이 열린 뒤에 낚으세요.`);
    const co = P.filter(p => p.coll && !(ij.tips || []).some(([k]) => k === 'keep'));
    if (co.length) keep.push(`${co.slice(0, -1).map(p => esc(itKo(p.id)) + ' · ').join('')}${esc(jo(itKo(co[co.length - 1].id), '은', '는'))} 소장품이에요. 「소장품 채집」을 켜고 낚은 뒤 소장품 창을 닫지 않고 두면, 창을 닫을 때 직감 진행이 올라가요.`);
    keep.push('직감 중에 먼저 잡을 물고기를 또 낚으면 직감 시간이 처음으로 돌아갈 때가 있어요 (어부 레벨 50 특성 · 확률).');
    keep.push('직감이 끝나는 순간에 이미 던져 둔 줄은 터주가 물 수 있어요. 이때 루어를 쓰면 그 기회가 사라져요.');
    warn.push('다른 낚시터에 던지거나, 지역을 떠나거나, 임무에 들어가거나, 에테라이트에서 인스턴스를 직접 바꾸면 쌓은 마릿수가 사라져요. 잠깐 그만두기 · 로그아웃 · 직업 바꾸기는 괜찮아요.');
    warn.push('직감이 켜져 있는 동안에는 다음 직감을 쌓을 수 없어요.');
    if (cond.length) warn.push(`${cond.slice(0, -1).map(p => esc(itKo(p.id)) + ' · ').join('')}${esc(jo(itKo(cond[cond.length - 1].id), '은', '는'))} 정해진 시간·날씨에만 낚여요(위 단계에 적어 둠). 그때 미리 잡아 두면 마릿수는 남아요.`);
    if (inWin && !o.tight && est && est.w80 / 60 > winMin * 0.6) warn.push(`다음 창은 약 ${winMin}분이라 조건을 다 채우기 빠듯할 수 있어요.`);
    if (est && est.lead >= 30) warn.push('한 낚시터에서 50분 넘게 낚으면 물고기가 경계해서 자리를 옮겨야 해요. 그만두고 몇 걸음 떨어졌다가 다시 던지면 풀리고, 직감은 남지만 「교환 방생」 효과는 사라져요.');
    const lst = (t, a, ic) => a.length ? `<div class="fz-isc"><b>${t}</b><ul>${a.map(x => `<li><i aria-hidden="true">${ic}</i><span>${x}</span></li>`).join('')}</ul></div>` : '';
    const src = [];
    if (est) src.push(`도착 어림은 미끼 기록 비율로 던지기를 흉내 내어 입질을 기다린 시간만 더한 값이에요(10번 중 8번은 이 안에 · 던지기 약 ${est.c50}~${est.c80}번). 낚아 올리는 동작 시간은 근거 자료가 없어 빠져 있어서 실제로는 더 걸려요.${P.some(p => p.lu) ? ' 루어를 쓰는 시간도 빠져 있어요.' : ''}${cond.length ? ' 조건 있는 물고기도 시간·날씨 상관없는 평균 비율로 셌어요.' : ''}`);
    else src.push('먼저 잡을 물고기의 미끼 기록이 모자라서 채우는 시간 어림은 넣지 않았어요.');
    src.push(ij.k >= 2 ? '직감 시간은 공개 자료 두 곳이 같은 값이에요.' : '직감 시간은 공개 자료 한 곳 기준이에요.');
    return `<section class="fz-ij" aria-label="직감 요령"><h3>⚡ 직감 요령<button type="button" class="fz-igo" data-gaintu="${f.id}">직감 낚시 화면으로</button></h3>
      <div class="fz-ihr"><div><small>${small}</small>${big}</div>${pill}</div>${subl}
      <ol class="fz-isp">${steps.join('')}</ol>
      ${lst('요령', how, '🎣')}${lst('직감 유지', keep, '🔁')}${lst('주의', warn, '⚠️')}
      <div class="fz-src">${src.join(' ')}</div></section>`;
  }
  function prep() {
    // 「22:30」처럼 글자로 들어온 시간 → 22.5 (안 바꾸면 NaN시로 보이고 시간 계산도 틀림)
    D.fish.forEach(f => (f.s || []).forEach(x => { if (x.t) x.t = x.t.map(v => typeof v === 'string' ? (([h, m]) => +h + (+m || 0) / 60)(v.split(':')) : v); }));
    FB = new Map(D.fish.map(f => [f.id, f]));
    ALL = D.fish.map(f => {
      const s = f.s.find(limS) || f.s.find(x => x.b) || f.s[0], sp = D.spots[s.s] || {}, z = ZN(sp.z);
      const e = { id: FID + f.id, fish: 1, f, s, sp, sp_id: s.s, job: 'fsh', kind: 'fish', exp: f.exp, lv: f.lv, z: sp.z, x: sp.x, y: sp.y, lim: f.s.some(limS),
        name: { ko: sp.ko, en: sp.en }, ae: z.ae && sp.ae != null ? z.ae[sp.ae] : null,
        _m: [{ ko: f.ko || f.en, en: f.en, icon: f.ic }] };
      e._s = [f.ko, f.en, z.ko, z.region && z.region.ko, ...f.s.map(x => (D.spots[x.s] || {}).ko), ...f.s.flatMap(x => (x.b || []).flat()).map(itKo)].filter(Boolean).join(' ').toLowerCase();
      e.gaSnap = () => snap(e);
      return e;
    });
    BY = new Map(ALL.map(e => [e.id, e]));
    E = ALL.filter(e => e.lim);
  }

  /* ---------- 시각 ---------- */
  const spec = e => { const z = ZN(e.sp.z), wr = z.wr != null && D.wr[z.wr]; return { t: e.s.t || null, w: e.s.w || null, pw: e.s.pw || null, wr: wr || [[0, 100]] }; };
  const known = e => !((e.s.w || e.s.pw) && !(ZN(e.sp.z).wr != null && D.wr[ZN(e.sp.z).wr]));
  function wins(e, now, k) { const g = GA(); if (!g || !known(e)) return []; return g.fishWins(spec(e), now, k); }
  // 다음 기회는 그 창이 끝날 때까지 바뀌지 않으므로 기억해 둠 (정렬 · 1초마다 고침이 날씨 계산을 되풀이하지 않게)
  const WC = new Map();
  function nextWin(e, now) {
    const k = e.id + ':' + (e.sp_id != null ? e.sp_id : e.s && e.s.s), c = WC.get(k);
    if (c && c.at <= now && (c.w ? now < c.w[1] : now - c.at < 600e3)) return c.w;
    const w = wins(e, now, 1)[0] || null; WC.set(k, { w, at: now }); return w;
  }
  function stOf(e, now) {
    const w = nextWin(e, now);
    if (!w) return { on: false, a: Infinity, b: Infinity, f: 0, none: true };
    if (w[0] <= now) return { on: true, a: w[0], b: w[1], f: (w[1] - now) / (w[1] - w[0]) };
    return { on: false, a: w[0], b: w[1], f: Math.max(0, Math.min(1, 1 - (w[0] - now) / (2 * 3600e3))) };
  }
  // 현재 지역 날씨
  function wxNow(e, now) { const g = GA(), z = ZN(e.sp.z); if (!g || z.wr == null || !D.wr[z.wr]) return null; const P = Math.floor(now / g.WP) * g.WP; return { cur: g.wxAt(D.wr[z.wr], P), prev: g.wxAt(D.wr[z.wr], P - g.WP), next: g.wxAt(D.wr[z.wr], P + g.WP), end: P + g.WP }; }

  /* ---------- 글 조각 ---------- */
  const fh = h => { const m = Math.round((h % 1) * 60); return Math.floor(h) + (m ? ':' + two(m) : '') + '시'; };
  const tTxt = t => `${fh(t[0])} ~ ${fh(t[1])}`;
  const wIc = (id, cls) => { const w = W(id); return w[2] ? `<img class="fz-wi${cls ? ' ' + cls : ''}" src="${ICO(w[2])}" alt="" loading="lazy" onerror="this.style.display='none'">` : ''; };
  const wList = ids => ids.map(id => `<span class="fz-w">${wIc(id)}${esc(wKo(id))}</span>`).join('<span class="fz-or">또는</span>');
  // 짧은 조건 글 (목록 줄 · 알람)
  function condShort(s) {
    const p = [];
    if (s.pw && s.pw.length) p.push(s.pw.map(wKo).join('/') + ' 다음 ' + (s.w && s.w.length ? s.w.map(wKo).join('/') : '아무 날씨'));
    else if (s.w && s.w.length) p.push(s.w.map(wKo).join('/'));
    if (s.t) p.push('에오르제아 ' + tTxt(s.t));
    return p.join(' · ') || '언제나';
  }
  function condHtml(s) {
    const p = [];
    if (s.pw && s.pw.length) p.push(`<span class="fz-wc">${s.pw.map(id => `<span class="fz-w">${wIc(id)}${esc(wKo(id))}</span>`).join('')}<span class="fz-ar">→</span>${s.w && s.w.length ? s.w.map(id => `<span class="fz-w">${wIc(id)}${esc(wKo(id))}</span>`).join('') : '<span class="fz-w">아무 날씨</span>'}</span>`);
    else if (s.w && s.w.length) p.push(`<span class="fz-wc">${s.w.map(id => `<span class="fz-w">${wIc(id)}${esc(wKo(id))}</span>`).join('')}</span>`);
    if (s.t) p.push(`<span class="fz-w">에오르제아 ${tTxt(s.t)}</span>`);
    return p.join('') || '<span class="fz-w">언제나</span>';
  }
  const hsPill = s => s.hs ? `<span class="fz-hs" data-jtip="${HS[s.hs]}">${HS[s.hs].slice(0, 2)}</span>` : '';
  const tugHtml = s => s.tg ? `<span class="fz-tg t${s.tg}" data-jtip="${TUG[s.tg][1]}">${TUG[s.tg][0]}</span>` : '';
  // 미끼 사슬: 첫 미끼 → 낚은 물고기 → … → 목표
  function chainHtml(ch, target, small) {
    const cls = small === 'l' ? 'l' : small ? 's' : 'm';
    return ch.map((id, i) => `<span class="fz-b">${img(itIc(id), cls)}<span>${esc(itKo(id))}</span></span>`).join('<span class="fz-ar">→</span>') + (target ? `<span class="fz-ar">→</span><span class="fz-b">${img(target.ic, cls)}<span>${esc(target.ko || target.en)}</span></span>` : '');
  }
  const bestChain = s => (s.b || []).slice().sort((a, b) => a.length - b.length)[0] || null;

  /* ---------- 목록 줄 조각 (gath.js 의 지금 · 곧 / 전체 목록이 씀) ---------- */
  const bigP = (f, tip) => f.kg ? `<span class="pl king"${tip ? ' data-jtip="확장팩마다 6마리뿐인 가장 어려운 터주예요"' : ''}>터주왕</span>` : f.big ? `<span class="pl big"${tip ? ' data-jtip="낚시 수첩에서 따로 모으는 큰 물고기예요"' : ''}>터주</span>` : '';
  const pill = e => bigP(e.f, 1) || '<span class="pl fsh">어부</span>';
  const t2 = e => `어부 · Lv ${e.lv} · ${EXP[e.exp] || ''} · ${esc(condShort(e.s))}`;
  function t3(e) { const ch = bestChain(e.s); return ch ? `<span class="fz-line">${chainHtml(ch, null, true)}${tugHtml(e.s)}${hsPill(e.s)}</span>` : ''; }
  // 전체 목록의 하루 띠: 에오르제아 시간 창 (날씨만 조건이면 하루 전체 + 날씨 아이콘)
  function bandHtml(e) {
    const t = e.s.t, segs = [];
    if (t) { const a = t[0] * 60, b = t[1] * 60; if (b > a) segs.push([a, b]); else { segs.push([a, 1440]); segs.push([0, b]); } } else segs.push([0, 1440]);
    const tip = condShort(e.s);
    return `<div class="band fsh${t ? '' : ' wo'}" data-jtip="${esc(tip)}">${segs.map(([a, b]) => `<i style="left:${(a / 14.4).toFixed(2)}%;width:${((b - a) / 14.4).toFixed(2)}%"></i>`).join('')}${(e.s.w || []).length ? `<span class="fz-bw">${e.s.w.slice(0, 3).map(id => wIc(id)).join('')}</span>` : ''}<s class="nw"></s></div>`;
  }

  /* ---------- 표 조각 (gath.js 의 표가 씀) ---------- */
  // 같은 물고기의 다른 낚시터 (낚시 도감 표: 그 낚시터 기준 시간 · 미끼)
  const SPV = new Map();
  function atSpot(e, sid) {
    if (!e || sid == null || +sid === +e.sp_id) return e;
    const k = e.id + ':' + sid; if (SPV.has(k)) return SPV.get(k);
    const s = e.f.s.find(x => x.s === +sid), sp = D.spots[sid]; if (!s || !sp) return e;
    const z = ZN(sp.z), v = Object.assign({}, e, { s, sp, sp_id: +sid, z: sp.z, x: sp.x, y: sp.y, name: { ko: sp.ko, en: sp.en }, ae: z.ae && sp.ae != null ? z.ae[sp.ae] : null });
    SPV.set(k, v); return v;
  }
  // 조건: 「ET 18~2시 · 맑음 → 비/폭우」
  function condTbl(s) {
    const p = [], ws = ids => ids.map(wKo).join('/');
    if (s.t) p.push(`ET ${fh(s.t[0]).replace('시', '')}~${fh(s.t[1])}`);
    if (s.pw && s.pw.length) p.push(`${ws(s.pw)} → ${s.w && s.w.length ? ws(s.w) : '아무 날씨'}`);
    else if (s.w && s.w.length) p.push(ws(s.w));
    return p.join(' · ') || '언제나';
  }
  // 업타임: 앞으로 현실 3일 동안 낚을 수 있는 시간의 비율 (날씨 포함 · 날씨 표가 없으면 시간만 → approx)
  const UPC = new Map();
  function upPct(e, now) {
    const k = e.id + ':' + (e.sp_id || e.s.s), c = UPC.get(k); if (c && now - c.at < 1800e3) return c;
    let r;
    if (!e.lim) r = { p: 100, approx: false };
    else if (!known(e)) { const t = e.s.t; r = { p: t ? ((t[1] - t[0] + 24) % 24 || 24) / 24 * 100 : 100, approx: true }; }
    else { const g = GA(); if (!g) return { p: null, approx: false }; const H = now + 3 * 864e5, L = g.fishWins(spec(e), now, 600, 3); let sum = 0; L.forEach(([a, b]) => { sum += Math.max(0, Math.min(b, H) - Math.max(a, now)); }); r = { p: sum / (H - now) * 100, approx: false }; }
    r.at = now; UPC.set(k, r); return r;
  }
  // 표 칸: 첫 미끼는 그림 + 이름, 생미끼로 쓰는 물고기는 그림만 (이름은 말풍선)
  const chainTbl = e => { const ch = bestChain(e.s); return ch ? `<span class="fz-line fz-tc" title="${esc(ch.map(itKo).join(' → '))}">${ch.map((id, i) => i ? `<span class="fz-ar">→</span><span class="fz-b" data-jtip="${esc(itKo(id))}">${img(itIc(id), 's')}</span>` : `<span class="fz-b">${img(itIc(id), 's')}<span>${esc(itKo(id))}</span></span>`).join('')}</span>` : '<span class="fz-na">미끼 정보 없음</span>'; };
  const baitKo = e => { const ch = bestChain(e.s); return ch ? itKo(ch[0]) : ''; };
  const tugPill = s => s.tg ? `<span class="fz-tg t${s.tg}" data-jtip="${TUG[s.tg][1]}">${TUG[s.tg][0]}</span>` : '';
  const hsTbl = s => `<span class="fz-hs${s.hs ? '' : ' n'}">${s.hs ? HS[s.hs].slice(0, 2) : '보통'}</span>`;

  /* ---------- 알람 스냅샷 (gath-alarm.js 가 fish.json 없이 계산하도록 날씨 표까지) ---------- */
  function snap(e) {
    const z = ZN(e.sp.z), sp = spec(e);
    return { f: { t: sp.t, w: sp.w, pw: sp.pw, wr: sp.wr }, nm: e.f.ko || e.f.en, ic: e.f.ic, z: (z.ko || '') + (e.sp.ko ? ' · ' + e.sp.ko : ''), x: e.x, y: e.y, k: e.f.kg ? 'king' : e.f.big ? 'big' : 'fish', cd: condShort(e.s) };
  }

  /* ---------- 잡음 표시 ---------- */
  const isC = id => { const g = GA(); return g ? g.caught(id) : 0; };
  const setC = (id, on) => { const g = GA(); if (g) g.caught(id, on); };
  const ckBtn = (f, big) => { const c = isC(f.id); return `<button type="button" class="fz-ck${c ? ' on' : ''}${big ? ' big' : ''}" data-fck="${f.id}" aria-pressed="${!!c}" aria-label="${esc(f.ko || f.en)} 잡았어요"${big ? '' : ` data-jtip="${c ? '잡은 표시 지우기' : '잡았으면 체크'}"`}>${CK}${big ? `<span>${c ? '잡았어요' : '잡았으면 체크'}</span>` : ''}</button>`; };
  const CK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5.5 12.5l4 4 9-9.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- 🚢 먼바다 물고기 (data/gather/ocean.json · 도감에만 · 지도 · 시간표 없음) ---------- */
  // 근해(i) = 칠흑 때 생김 · 원양(r) = 효월 때 생김 → 확장팩 칩은 이 기준. 배 위에서만 낚으므로 시간제 · 전체 목록에는 넣지 않음
  let OD = null, OCL = null;
  const OCX = { i: 3, r: 4 }, OCN = { i: '근해 항로', r: '원양 항로' };
  function ocList() {
    if (OCL || !OD || !OD.F || !OD.S) return OCL || [];
    const by = new Map();
    Object.entries(OD.S).forEach(([k, st]) => (st.n || []).concat(st.s || []).forEach(id => { const f = OD.F[id]; if (!f) return; let e = by.get(+id); if (!e) by.set(+id, e = { id: +id, ko: f.ko, ic: f.ic, big: f.bl ? 1 : 0, ln: st.ln, st: [], f }); if (!e.st.includes(k)) e.st.push(k); }));
    return (OCL = [...by.values()]);
  }
  const ocIn = (o, xs) => !xs.length || xs.includes(OCX[o.ln]);
  // 도감 표와 같은 줄 모양 (gath.js listHtml 의 .gi.row.fzr) · 배 위 물고기라 시간 · 알람 칸 대신 점수
  function ocRow(o, stKo, ln) {
    const f = o.f, B = OD.B && OD.B[f.b], c = isC(o.id);
    return `<div class="gi row fzr oc${c ? ' got' : ''}"><span class="gsl"></span><div class="iw">${img(o.ic)}<div class="nm"><div class="t1"><b>${esc(o.ko)}</b>${o.big ? '<span class="pl big">터주</span>' : ''}${f.sp ? '<span class="pl oc">환상 해류</span>' : ''}</div><div class="t2">어부 · ${EXP[OCX[ln]]} · ${OCN[ln]}</div><div class="t2 zl">${esc(stKo)} · 배 위에서</div></div></div>
      <div class="fzb"><span class="fz-line">${B ? `<span class="fz-b">${img(B[1], 's')}<span>${esc(B[0])}</span></span>` : '<span class="fz-na">미끼 정보 없음</span>'}${tugHtml({ tg: f.t })}</span></div>
      <div class="loc"><b>${esc(stKo)}</b><div class="t2">${OCN[ln]} · 배 위에서</div></div>
      <div class="st"><span class="sl">${f.pt ? f.pt + '점' : '—'}</span><span class="ss">먼바다 점수</span></div>
      <div class="acts"><button type="button" class="star ckb${c ? ' on' : ''}" data-fck="${o.id}" aria-pressed="${!!c}" aria-label="${esc(o.ko)} 잡았어요" data-jtip="${c ? '잡은 표시 지우기' : '잡았으면 눌러 주세요'}">${CK}</button></div></div>`;
  }
  /* ---------- 🎣 낚시 도감 ---------- */
  // L: { x: 확장팩, lim: 시간·날씨만, big: 터주만, sc: 잡은 것도 보기, q: 검색 }
  let lastZ = [];
  // 확장팩은 여러 개 고르기 (빈 배열 = 전체)
  const xsOf = L => Array.isArray(L.x) ? L.x : L.x == null || L.x < 0 ? [] : [+L.x];
  // 확장팩별 집계: 그 확장팩 낚시터에 나오는 물고기를 모두 셈 (목록과 같은 기준) · 여러 개면 한 번씩만
  const inX = (f, i) => f.s.some(c => { const sp = D.spots[c.s]; return sp && ZN(sp.z).exp === i; }) || (f.exp === i && !f.s.some(c => D.spots[c.s]));
  function progHtml(L) {
    const g = GA(), cm = g ? g.caughtMap() : {}, xs = xsOf(L), l = D.fish.filter(f => !xs.length || xs.some(i => inX(f, i)));
    const ol = ocList().filter(o => ocIn(o, xs)), la = l.concat(ol);
    const P = { t: xs.length ? xs.map(i => EXP[i]).join(' · ') : '전체', n: la.length, c: la.filter(f => cm[f.id]).length, b: la.filter(f => f.big).length, bc: la.filter(f => f.big && cm[f.id]).length };
    return `<div class="card fz-pg"><div class="fz-pr"><b>${P.t} 도감 <span data-pgn>${P.c} / ${P.n}</span></b><div class="fz-bar" role="progressbar" aria-label="${P.t} 도감 진행" aria-valuemin="0" aria-valuemax="${P.n}" aria-valuenow="${P.c}"><i style="width:${P.n ? (P.c / P.n * 100).toFixed(1) : 0}%"></i></div><span class="fz-bg">터주 ${P.bc} / ${P.b}</span>${g && g.syncHtml ? g.syncHtml() : ''}</div></div>`;
  }
  function logHtml(L, h) {
    lastZ = [];
    if (!D) return '';
    const g = GA(), cm = g ? g.caughtMap() : {};
    const chip = (k, v, t, on) => `<button type="button" class="ch${on ? ' on' : ''}" data-lf="${k}" data-v="${v}" aria-pressed="${!!on}">${t}</button>`;
    const q = (L.q || '').trim().toLowerCase();
    const xs = xsOf(L);
    let html = `<div class="card flt fz-flt">${h.pre || ''}
        <div class="fg"><span>확장팩</span><div class="chs" role="group" aria-label="확장팩 · 여러 개 고를 수 있어요">${chip('x', -1, '전체', !xs.length)}${EXP.map((t, i) => chip('x', i, t, xs.includes(i))).join('')}</div></div>
        <div class="fg"><span>보기</span><div class="chs" role="group">${chip('lim', 1, '시간 · 날씨 제한만', L.lim)}${chip('big', 1, '터주만', L.big)}</div></div>
        <button type="button" class="fz-sw" data-lf="sc" role="switch" aria-checked="${!!L.sc}"${L.co ? ' hidden' : ''}><i class="gsw${L.sc ? ' on' : ''}" aria-hidden="true"><i></i></i><span>잡은 것도 보기</span></button>
        <button type="button" class="fz-sw" data-lf="co" role="switch" aria-checked="${!!L.co}"><i class="gsw${L.co ? ' on' : ''}" aria-hidden="true"><i></i></i><span>잡은 것만 보기</span></button>
        <label class="q"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" data-lq placeholder="물고기 · 낚시터 · 미끼 이름으로 찾기" aria-label="물고기 · 낚시터 · 미끼 이름으로 찾기" value="${esc(L.q || '')}"></label></div>
      ${progHtml(L)}`;
    // 낚시터별로 (검색어가 있으면 모든 확장팩에서)
    const ok = f => (!L.lim || f.s.some(limS)) && (!L.big || f.big) && (L.co ? !!cm[f.id] : L.sc || !cm[f.id]);
    const groups = new Map(); // zone → spot → [fish]
    const spotIds = Object.keys(D.spots).map(Number).sort((a, b) => a - b);
    let shown = 0;
    for (const sid of spotIds) {
      const sp = D.spots[sid], z = ZN(sp.z);
      if (!q && xs.length && !xs.includes(z.exp)) continue;
      for (const fid of sp.f) {
        const f = FB.get(fid); if (!f || !ok(f)) continue;
        if (q) { const e = BY.get(FID + fid); if (!e || !(q.split(/\s+/).every(w => e._s.includes(w) || (sp.ko || '').toLowerCase().includes(w)) || (e._s + (sp.ko || '').toLowerCase()).replace(/\s+/g, '').includes(q.replace(/\s+/g, '')))) continue; }
        if (!groups.has(sp.z)) groups.set(sp.z, new Map());
        const gz = groups.get(sp.z); if (!gz.has(sid)) gz.set(sid, []);
        gz.get(sid).push(f); shown++;
      }
    }
    // 지역 바로 가기(gath.js)용: 지역 고르기 전 낚시터 지역 · 물고기 수 → L.zf 로 고른 지역만 남김
    lastZ = [...groups].map(([zid, gz]) => [zid, [...gz.values()].reduce((a, l) => a + l.length, 0)]);
    if (L.zf) for (const zid of [...groups.keys()]) if (!L.zf(zid)) { shown -= lastZ.find(x => x[0] === zid)[1]; groups.delete(zid); }
    // 먼바다: 항로마다 머리 하나 · 들르는 바다마다 구역 (지역만 보기를 골랐으면 빼고, 시간·날씨 제한만이면 빼기)
    const OG = [];
    if (!L.zf && !L.lim) for (const ln of ['i', 'r']) { if (!q && xs.length && !xs.includes(OCX[ln])) continue;
      const stops = Object.entries((OD && OD.S) || {}).filter(([, st]) => st.ln === ln).map(([k, st]) => [k, st, ocList().filter(o => o.st.includes(k) && (!L.big || o.big) && (L.co ? !!cm[o.id] : L.sc || !cm[o.id]) && (!q || (o.ko + st.ko).toLowerCase().replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))))]).filter(x => x[2].length);
      if (stops.length) { OG.push([ln, stops]); shown += stops.reduce((a, x) => a + x[2].length, 0); } }
    if (!shown && L.zf && lastZ.length) return html + `<div class="card emp"><b>이 지역엔 보여 줄 물고기가 없어요</b>왼쪽 지역에서 「전체 보기」를 눌러 주세요</div>`;
    if (!shown) return html + `<div class="card emp"><b>${q ? '찾는 물고기가 없어요' : L.co ? '잡았다고 표시한 물고기가 없어요' : L.sc ? '조건에 맞는 물고기가 없어요' : '이 확장팩은 다 잡았어요'}</b>${q ? '이름을 다시 확인해 주세요' : L.co ? '목록에서 ✓ 를 누르면 여기에 모여요' : L.sc ? '보기 조건을 바꿔 보세요' : '「잡은 것도 보기」를 켜면 다시 보여요'}</div>`;
    // 지역마다 카드 하나 · 낚시터는 카드 안의 구역 머리 (gath.js h.table)
    html += [...groups].map(([zid, gz]) => { const z = ZN(zid); return `<h2 data-zone="${zid}">${esc(z.ko || z.en)}${z.region ? ` <span class="fz-rg">${esc(z.region.ko || z.region.en)}</span>` : ''}${q ? ` <span class="pl">${EXP[z.exp] || ''}</span>` : ''}</h2>${h.table ? h.table([...gz].map(([sid, l]) => { const sp = D.spots[sid]; return { head: `<b>${esc(sp.ko || sp.en)}</b><span class="fz-xy">X ${sp.x.toFixed(1)} Y ${sp.y.toFixed(1)} · Lv ${sp.lv}</span>`, rows: l.map(f => atSpot(BY.get(FID + f.id), sid)).filter(Boolean) }; })) : `<div class="card fz-zn">${[...gz].map(([sid, l]) => {
      const sp = D.spots[sid];
      return `<div class="zn">${esc(sp.ko || sp.en)} <span class="fz-xy">X ${sp.x.toFixed(1)} Y ${sp.y.toFixed(1)} · Lv ${sp.lv}</span></div><div class="fz-grid">${l.map(f => cardHtml(f, sid, cm, h)).join('')}</div>`;
    }).join('')}</div>`}`; }).join('');
    html += OG.map(([ln, stops]) => `<h2 data-zone="oc-${ln}">🚢 먼바다 낚시 · ${OCN[ln]} <span class="fz-rg">배 위에서만 · 시간표는 「먼바다 낚시」 탭</span>${q ? ` <span class="pl">${EXP[OCX[ln]]}</span>` : ''}</h2><div class="card lst k${OCX[ln]}">${stops.map(([k, st, l]) => `<div class="sph"><b>${esc(st.ko)}</b><span class="fz-xy">${OCN[ln]} · 배 위에서</span></div>${l.map(o => ocRow(o, st.ko, ln)).join('')}`).join('')}</div>`).join('');
    return html;
  }
  /* ---------- 📖 수첩 순서 (게임 낚시 수첩과 같은 순서 · 한 쪽 100칸) — data/gather/fishlog.json: r 낚시 · s 작살 = [품목 id] 또는 [id, 이름, 아이콘] ---------- */
  let BK = null, bkP = null, bkErr = null;
  const loadBook = () => bkP || (bkP = fetch('./data/gather/fishlog.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => { BK = j; bkErr = null; return j; }).catch(e => { bkP = null; bkErr = e; throw e; }));
  const BKN = 100;
  function bookHtml(L, h) {
    if (!BK) { loadBook().then(() => h.redraw && h.redraw(), () => h.redraw && h.redraw()); return (h.pre || '') + `<div class="card emp">${bkErr ? `<b>수첩 순서를 못 불러왔어요</b>${esc(bkErr.message)}` : '수첩 순서 받는 중…'}</div>`; }
    const g = GA(), cm = g ? g.caughtMap() : {}, k = L.bk === 's' ? 's' : 'r', A = BK[k] || [], np = Math.max(1, Math.ceil(A.length / BKN)), pg = Math.min(np, Math.max(1, +L.pg || 1));
    const it = x => { const f = x.length > 1 ? null : FB.get(x[0]); return { id: x[0], n: f ? (f.ko || f.en) : x[1], ic: f ? f.ic : x[2], f }; };
    const L0 = A.slice((pg - 1) * BKN, pg * BKN).map(it), done = A.filter(x => cm[x[0]]).length, pd = L0.filter(x => cm[x.id]).length;
    const pgs = Array.from({ length: np }, (_, i) => { const a = A.slice(i * BKN, (i + 1) * BKN), full = a.length && a.every(x => cm[x[0]]); return `<button type="button" class="fb-p${i + 1 === pg ? ' on' : ''}${full ? ' full' : ''}" data-bkp="${i + 1}" aria-pressed="${i + 1 === pg}" aria-label="${i + 1}쪽${full ? ' · 다 잡음' : ''}">${i + 1}</button>`; }).join('');
    return `${h.pre || ''}<div class="card fb-wrap">
      <div class="fb-top"><div class="fb-k" role="group" aria-label="수첩 종류"><button type="button" class="ch${k === 'r' ? ' on' : ''}" data-bkk="r" aria-pressed="${k === 'r'}">🎣 낚시</button><button type="button" class="ch${k === 's' ? ' on' : ''}" data-bkk="s" aria-pressed="${k === 's'}">🔱 작살</button></div>
        <b class="fb-n">${done} / ${A.length}<small> · 이 쪽 ${pd} / ${L0.length}</small></b></div>
      <div class="fb-pn"><button type="button" class="fb-ar" data-bkp="${pg - 1}"${pg <= 1 ? ' disabled' : ''} aria-label="앞 쪽">‹</button><div class="fb-ps">${pgs}</div><button type="button" class="fb-ar" data-bkp="${pg + 1}"${pg >= np ? ' disabled' : ''} aria-label="다음 쪽">›</button></div>
      <div class="fb-g">${L0.map(x => { const c = !!cm[x.id]; return `<button type="button" class="fb-c${c ? ' on' : ''}" data-fck="${x.id}" aria-pressed="${c}" aria-label="${esc(x.n)}${c ? ' · 잡음' : ''}" data-jtip="${esc(x.n)}">${x.ic ? img(x.ic) : '<i class="fb-q">?</i>'}${c ? '<i class="fb-ok" aria-hidden="true">✓</i>' : ''}</button>`; }).join('')}</div>
      <p class="fb-h">게임 낚시 수첩과 같은 순서 · 칸을 누르면 잡음 표시가 켜지고 꺼져요 · 흐린 칸 = 아직 안 잡음</p></div>`;
  }
  function cardHtml(f, sid, cm, h) {
    const s = f.s.find(x => x.s === sid) || f.s[0], c = cm[f.id], e = BY.get(FID + f.id), ch = bestChain(s);
    const d = c ? new Date(c) : null;
    return `<div class="fz-c${c ? ' done' : ''}" role="button" tabindex="0" data-fopen="${f.id}" data-fs="${sid}">
      ${img(f.ic)}<div class="fz-ct"><div class="t1"><b>${esc(f.ko || f.en)}</b>${bigP(f)}</div>
      <div class="fz-cd">${c ? `잡음 · ${d.getMonth() + 1}월 ${d.getDate()}일` : `<span class="fz-lv">Lv ${f.lv}</span>${condHtml(s)}`}</div>
      ${c ? '' : `<div class="fz-line">${ch ? chainHtml(ch, null, true) : '<span class="fz-na">미끼 정보 없음</span>'}${tugHtml(s)}${hsPill(s)}</div>`}</div>
      <div class="fz-ac">${e && e.lim && !c && h.bell ? h.bell(e) : ''}${ckBtn(f)}</div></div>`;
  }

  /* ---------- 물고기 상세 (오른쪽 칸) ---------- */
  const btTxt = x => x && x.bt ? `${x.bt[0]}~${x.bt[1]}초` : '';
  function noteKo(nt) { const m = /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*seconds?$/i.exec(String(nt || '').trim()); return m ? `던지고 ${m[1]}~${m[2]}초 뒤에 물어요` : null; }
  // 미끼 구하는 곳: 상점(길 · 교환) → 「또는 제작」 / 제작만 → 「제작 · 직업 Lv」 + 장터 / 장터만 / 없음
  // 📍 상인 위치 지도 버튼 (지역 지도 · 좌표가 있을 때만) → gath.js 가 작은 지도 창을 띄움
  const PIN = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M12 2.5a7 7 0 0 1 7 7c0 4.9-5.6 10.9-6.3 11.6a1 1 0 0 1-1.4 0C10.6 20.4 5 14.4 5 9.5a7 7 0 0 1 7-7zm0 4.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"/></svg>';
  const pinBtn = (zid, x, y, nm) => { const z = ZN(zid); return z.map && x != null && y != null ? `<button type="button" class="fz-pin" data-vmap="${zid}" data-vpos="${x},${y}" data-vname="${esc(nm)}" aria-label="${esc(nm)} 위치 지도 보기" data-jtip="지도에서 보기">${PIN}</button>` : ''; };
  // 상인마다 한 줄: 이름(굵게) · 지역 X Y · 📍
  const vRow = (nm, zid, x, y) => { const z = ZN(zid); return `<li class="fz-v"><b>${esc(nm)}</b><span class="fz-sub">${esc(z.ko || z.en || '')} X ${(+x).toFixed(1)} Y ${(+y).toFixed(1)}</span>${pinBtn(zid, x, y, nm)}</li>`; };
  function shopHtml(bid) {
    const o = D.shops[bid] || {};
    const cr = o.c && CRAFT[o.c[0]] ? `제작 · ${CRAFT[o.c[0]]} Lv ${o.c[1]}` : '';
    const crL = cr ? `<div class="fz-crl"><span class="fz-cr">${o.v || o.x ? '또는 ' : ''}${cr}</span>${!o.v && !o.x && o.t ? '<span class="fz-sub">장터에서도 살 수 있어요</span>' : ''}</div>` : '';
    if (o.v) return `${o.g ? `<span class="fz-pr2">${o.g.toLocaleString('ko-KR')}길</span>` : ''}<ul class="fz-vl">${o.v.map(v => vRow(v[0] || v[1], v[2], v[3], v[4])).join('')}</ul>${crL}`;
    if (o.x) { const v = o.x.v; return `<span class="fz-pr2">${o.x.c ? `${esc(itKo(o.x.c))} ${o.x.n}개로 교환` : '교환'}</span>${v ? `<ul class="fz-vl">${vRow(v.n || v.e, v.z, v.x, v.y)}</ul>` : ''}${crL}`; }
    if (cr) return crL;
    if (o.t) return '<div class="fz-crl"><span class="fz-na">장터에서 살 수 있어요</span></div>';
    return '<div class="fz-crl"><span class="fz-na">구하는 곳 정보가 없어요</span></div>';
  }
  // (예전 「쓰면 좋은 기술」 칸은 뺐음: 일반 요령을 빼고 나면 입질 · 낚아채기 · 생미끼 · 루어 · 먼저 잡기 · 필요 줄과 같은 말만 남아서)
  function detailHtml(e, h) {
    const f = e.f, s = e.s, sp = e.sp, z = ZN(sp.z), c = isC(f.id);
    const ch = (s.b || []).slice().sort((a, b) => a.length - b.length);
    const nk = s.bt ? `던지고 ${btTxt(s)} 뒤에 물어요` : noteKo(s.nt);
    const wn = wxNow(e, Date.now());
    const xt = []; // 특수 조건 칸
    // 🎣 낚는 법 (미끼 · 입질 · 미끼 사는 곳) — 제일 위에 크게
    const how = [];
    // 미끼 → (입질 · 낚아채기) → 낚은 물고기 → … → 목표 : 단계마다 그 물고기의 같은 낚시터 정보 (없으면 표시 안 함)
    const tugB = x => x && x.tg ? `<span class="fz-tgb t${x.tg}" data-jtip="${TUG[x.tg][1]}"><b>${TUG[x.tg][0]}</b><span>${TUG[x.tg][1]}</span></span>` : '';
    const hsB = x => x && (x.tg || x.hs) ? `<span class="fz-hsb"><span>${x.hs ? HS[x.hs] : '보통 낚아채기'}</span></span>` : '';
    const stepHtml = c => `<ol class="fz-step">${c.concat(f.id).map((id, i) => {
      const isT = i === c.length, sx = isT ? s : i ? ((FB.get(id) || { s: [] }).s.find(x => x.s === s.s) || null) : null, ic = isT ? f.ic : itIc(id), nm = isT ? (f.ko || f.en) : itKo(id);
      return `<li class="${i ? (isT ? 'tgt' : 'mo') : 'bait'}">${img(ic, 'l')}<div><b>${esc(nm)}</b>${i ? `<div class="fz-bd">${tugB(sx)}${hsB(sx)}${sx && sx.bt ? `<span class="fz-btm" data-jtip="던지고 이만큼 뒤에 물어요"><i aria-hidden="true">⏱</i>${btTxt(sx)}</span>` : ''}${sx ? '' : '<small class="fz-sub">입질 정보 없음</small>'}</div>` : '<small class="fz-sub">미끼</small>'}</div></li>`;
    }).join('')}</ol>`;
    how.push(['미끼 · 입질', ch.length ? `<div class="fz-chs">${ch.slice(0, 3).map((x, i) => (i ? '<div class="fz-orl">또는</div>' : '') + stepHtml(x)).join('')}${ch.length > 3 ? `<small class="fz-sub">다른 미끼도 ${ch.length - 3}가지 더 써요</small>` : ''}${(s.b || []).some(x => x.length > 1) ? '<small class="fz-sub">앞에서 낚은 물고기를 미끼로 써요</small>' : ''}${nk ? `<small class="fz-sub">${nk}</small>` : ''}</div>`
      : `<span class="fz-na">미끼 정보 없음</span><div class="fz-bd" style="margin-top:6px">${tugB(s)}${hsB(s)}</div>${nk ? `<small class="fz-sub fz-nk">${nk}</small>` : ''}`]);
    if (ch.length) { const first = [...new Set(ch.map(x => x[0]))].filter(id => !FB.has(id)).slice(0, 2); if (first.length) how.push(['미끼 사는 곳', first.map(id => `<div class="fz-buy"><div class="fz-bt">${img(itIc(id), 'l')}<b>${esc(itKo(id))}</b></div><div class="fz-bs">${shopHtml(id)}</div></div>`).join('')]); }
    if (s.lu) xt.push(['🪝', '루어', `${LURE[s.lu]}를 써야 해요`]);
    if (s.gr) xt.push(['💪', '획득력', `${s.gr.toLocaleString('ko-KR')} 이상이어야 해요`]);
    if (f.fl) xt.push(['🎒', '필요', `<span class="fz-b">${img(itIc(f.fl), 's')}<span>${esc(itKo(f.fl))}</span></span>`]);
    if (s.pr) xt.push(['🐟', '먼저 잡기', s.pr.map(([id, n]) => `<span class="fz-b">${img(itIc(id), 's')}<span>${esc(itKo(id))} ${n}마리</span></span>`).join('') + '<small class="fz-sub" style="display:block">를 먼저 잡아야 해요 (어부의 직감)</small>']);
    if (f.s.length > 1) xt.push(['🗺', '다른 낚시터', f.s.filter(x => x.s !== s.s).map(x => { const p = D.spots[x.s] || {}, pz = ZN(p.z); return `${esc(pz.ko || pz.en)} · ${esc(p.ko || p.en)}`; }).join('<br>')]);
    const tile = (ic, t, v, w) => `<div class="fz-tile${w ? ' w' : ''}"><div class="fz-tl"><i aria-hidden="true">${ic}</i>${t}</div>${v}</div>`;
    const btBig = s.bt ? `<div class="fz-btv">${s.bt[0]} ~ ${s.bt[1]}<small>초 뒤</small></div><div class="fz-ts">낚시꾼들이 남긴 기록 기준 · 미끼나 버프에 따라 조금 달라져요</div>` : nk ? `<div class="fz-tv">${esc(nk)}</div>` : '';
    const info = `${e.lim ? `<div class="fz-now" data-fnow><span class="dt" aria-hidden="true"></span><div class="fz-nw"><b data-fnb></b><small data-fns></small><div class="fz-nb"><i data-fnbar></i></div></div></div><div class="fz-nx"><small>다음</small><span class="nx" data-nx></span></div>` : ''}
      <div class="fz-tiles">
        ${tile('📍', '어디서', `<div class="fz-tv">${esc(sp.ko || sp.en)}</div><div class="fz-ts">${esc(z.ko || z.en)}${z.region ? ' · ' + esc(z.region.ko || z.region.en) : ''}</div><button type="button" class="cp fz-cp" data-copy data-jtip="좌표 복사">X ${sp.x.toFixed(1)} · Y ${sp.y.toFixed(1)}</button><div class="fz-ts">${e.ae ? `가까운 에테라이트 · ${esc(e.ae.ko || e.ae.en)}` : '가까운 에테라이트 없음'}</div>`)}
        ${tile('🌙', '언제', `<div class="fz-cl fz-when">${condHtml(s)}</div>${wn && (s.w || s.pw) ? `<div class="fz-ts">지금 날씨</div><div class="fz-cl" data-wx>${wxNowHtml(wn)}</div><button type="button" class="wxgo" data-wxgo="fish:${f.id}:p${sp.z}">다음 날씨 보기</button>` : !(s.w || s.pw) ? '<div class="fz-ts">날씨 조건 없음</div>' : ''}`)}
        ${btBig ? tile('⏱', '입질 시간', btBig, true) : ''}
        ${xt.map(([ic, t, v]) => tile(ic, t, `<div class="fz-xv">${v}</div>`, true)).join('')}
      </div>
      <div class="fz-mini"><div><span>시세</span><b data-price="${f.id}" data-pname="${esc(f.ko || f.en)}"><span class="fz-na">불러오는 중…</span></b></div><div><span>확률</span><b class="fz-na">정보 없음</b></div></div>`;
    const same = (sp.f || []).filter(id => id !== f.id).map(id => FB.get(id)).filter(Boolean);
    return `<div class="dh">${img(f.ic)}<div class="nm"><div class="t1"><b>${esc(f.ko || f.en)}</b><span class="pl fsh">어부</span>${bigP(f)}${e.lim ? '<span class="pl legendary">시간 · 날씨</span>' : ''}</div><div class="t2">Lv ${f.lv} · ${EXP[f.exp] || ''}${f.p ? ' · 패치 ' + f.p : ''}</div></div></div>
      <section class="fz-how" aria-label="낚는 법"><h3>🎣 낚는 법</h3>${how.map(r => `<div class="fz-hr"><span class="fz-hl">${r[0]}</span><div class="fz-hv">${r[1]}</div></div>`).join('')}</section>
      ${intuHtml(e)}
      ${BT ? stratHtml(f, s) : (loadBT().then(() => fillStrat()), `<div data-fst="${f.id}:${s.s}"></div>`)}
      <div class="fz-side"><h3 class="fz-more">자세한 정보</h3>
      ${info}
      ${f.g ? `<p class="fz-guide">${esc(f.g)}</p>` : ''}
      ${same.length ? `<div class="fz-same"><b>같은 낚시터</b><div>${same.slice(0, 14).map(x => `<button type="button" class="fz-sm${isC(x.id) ? ' done' : ''}" data-fopen="${x.id}" data-fs="${s.s}" data-jtip="${esc(x.ko || x.en)}">${img(x.ic, 's')}</button>`).join('')}</div></div>` : ''}
      <div class="dact">${ckBtn(f, true)}${e.lim && h.fav ? h.fav(e) : ''}${e.lim && h.dbell ? h.dbell(e) : ''}</div>
      ${e.lim ? `<div class="gslot" data-gaslot="${e.id}">${GA() ? GA().slotHtml(e.id) : ''}</div>` : ''}</div>`;
  }
  function wxNowHtml(wn) { return `<span class="fz-w">${wIc(wn.cur)}${esc(wKo(wn.cur))}</span><span class="fz-sub">바로 전 ${esc(wKo(wn.prev))} · ${hm(wn.end)}부터 ${esc(wKo(wn.next))}</span>`; }

  /* ---------- 지도 표시용 원 반지름 (지도 그림의 %) ---------- */
  // FishingSpot.Radius 를 garlandtools 지도와 같은 비율로: 지도 칸 = R × 2π / 2048 / 배율 → 그림 % = R × 2π / 2048 / 41 × 100
  const radPct = e => e.sp.r ? e.sp.r * 2 * Math.PI / 2048 / 41 * 100 : 0;

  const css = `
.jgt .pl.fsh{background:#e2f0fc;color:#1f6fb8}.jgt .pl.big{background:#fde7ec;color:#c4123b}.jgt .gi.oc{cursor:default}.jgt .gi.oc .sl::before{display:none}.jgt .pl.oc{background:#e3eefc;color:#1d5fb8}.jgt .pl.king{background:linear-gradient(135deg,#4a2585,#8a2f8f);color:#ffe08a}
.jgt .band.fsh i{background:#3b8fe0}.jgt .band.fsh.wo i{background:repeating-linear-gradient(135deg,#3b8fe0 0 6px,#6aaef0 6px 12px)}
.jgt .fz-bw{position:absolute;right:3px;top:0;bottom:0;display:flex;align-items:center;gap:2px}.jgt .fz-bw .fz-wi{width:14px;height:14px;filter:drop-shadow(0 0 1px #fff)}
.jgt .fz-line{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;min-width:0;line-height:20px}
.jgt .t3 .fz-line{flex-wrap:nowrap;overflow:hidden}
.jgt .fz-b{display:inline-flex;align-items:center;gap:4px;min-width:0;white-space:nowrap}
.jgt .fz-b .ic.s{width:20px;height:20px}.jgt .fz-b .ic.m{width:28px;height:28px;border-radius:7px}
.jgt .fz-ar{color:#9a96aa;font-weight:700}
.jgt .fz-tg{display:inline-flex;align-items:center;justify-content:center;height:20px;min-width:24px;padding:1.5px 7px 0;line-height:1;border-radius:999px;font-size:12px;font-weight:900;letter-spacing:.5px;background:#e6f7ef;color:#138a5a}
.jgt .fz-tg.t2{background:#fff1d6;color:#a35f00}.jgt .fz-tg.t3{background:#fde7ec;color:#c4123b}
.jgt span.fz-tg.t2,.jgt span.fz-tg.t3{display:inline-flex;margin:0;line-height:1;overflow:visible;font-size:12px;gap:0;flex:none;white-space:nowrap;min-width:24px}
.jgt span.fz-tg{padding:0 7px}.jgt .fzb span.fz-tg{padding:0 8px}
.jgt .fz-hs{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:1px 8px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:700;background:#efeaff;color:#5b3fd0}.jgt .fz-hs.n{background:#ecebf2;color:var(--sub)}.jgt .fz-tc .fz-b:first-child{flex:0 1 auto;min-width:0}.jgt .fz-tc .fz-b:first-child>span{overflow:hidden;text-overflow:ellipsis}.jgt .fz-tc .fz-b,.jgt .fz-tc .fz-ar{flex:none}
.jgt .fz-w{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;font-weight:650}
.jgt .fz-wi{width:20px;height:20px;flex:none}
.jgt .fz-wc{display:inline-flex;flex-wrap:wrap;align-items:center;gap:2px 8px}
.jgt .fz-or{color:var(--sub);font-size:11.5px;margin:0 4px}
.jgt .fz-cl{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px 12px}
.jgt .fz-na{color:var(--sub);font-weight:500}
.jgt .fz-sub{color:var(--sub);font-weight:500;font-size:12px}
.jgt .fz-flt{align-items:center}
.jgt .fz-sw{all:unset;display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 4px;cursor:pointer;font-size:13px;font-weight:700;white-space:nowrap}
.jgt .fz-sw .gsw{display:inline-block}.jgt .acb{display:flex;justify-content:flex-end;margin:-4px 0 6px}.jgt .fz-sw:focus-visible{outline:2px solid var(--pri);outline-offset:2px;border-radius:999px}
.jgt .fz-sw span{padding-top:1px}
.jgt .fz-pg{padding:14px 16px;margin-bottom:6px}
.jgt .fb-wrap{max-width:680px;padding:16px;background:linear-gradient(160deg,#2f5a2c,#3e7a35 55%,#2b5127);border-color:#1f3d1c;color:#f3f7ee}
.jgt .fb-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.jgt .fb-k{display:flex;gap:6px}
.jgt .fb-k .ch{background:#ffffff1f;color:#eef6e6;border-color:#ffffff33}.jgt .fb-k .ch.on{background:#f3e3a8;color:#3a2f10;border-color:#e9cf74}
.jgt .fb-n{font-size:15px;font-weight:900}.jgt .fb-n small{font-size:12px;font-weight:700;opacity:.8}
.jgt .fb-pn{display:flex;align-items:center;gap:6px;margin-bottom:12px}
.jgt .fb-ps{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:1;min-width:0;padding:2px}.jgt .fb-ps::-webkit-scrollbar{display:none}
.jgt .fb-p,.jgt .fb-ar{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;padding:0 6px;border-radius:9px;font-size:13px;font-weight:900;line-height:1;cursor:pointer;color:#e7f1dd;background:#00000026;transition:background .15s,transform .15s}
.jgt .fb-p:hover,.jgt .fb-ar:hover{background:#ffffff26}.jgt .fb-p:active{transform:scale(.94)}
.jgt .fb-p.on{background:#f3e3a8;color:#3a2f10;box-shadow:0 0 0 2px #e9cf74 inset}
.jgt .fb-p.full::after{content:"";width:5px;height:5px;border-radius:50%;background:#7dff8a;margin-left:3px}
.jgt .fb-ar{font-size:18px;padding-bottom:2px}.jgt .fb-ar[disabled]{opacity:.35;cursor:default}
.jgt .fb-p:focus-visible,.jgt .fb-ar:focus-visible,.jgt .fb-c:focus-visible{outline:2px solid #f3e3a8;outline-offset:2px}
.jgt .fb-g{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px}
.jgt .fb-c{all:unset;box-sizing:border-box;position:relative;aspect-ratio:1;border-radius:10px;background:linear-gradient(#5d5b52,#3d3c36);border:2px solid #23221f;box-shadow:inset 0 1px 0 #ffffff26;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .12s,border-color .15s}
.jgt .fb-c:hover{transform:translateY(-1px);border-color:#f3e3a8}
.jgt .fb-c .ic{width:86%;height:86%;object-fit:contain;filter:grayscale(1) brightness(.75);opacity:.6;transition:filter .2s,opacity .2s}
.jgt .fb-c.on .ic{filter:none;opacity:1}
.jgt .fb-c.on{border-color:#2a2a24}
.jgt .fb-q{font-style:normal;font-size:18px;font-weight:900;color:#cfe8c8}
.jgt .fb-ok{position:absolute;right:-4px;top:-4px;display:flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#41d36b;color:#fff;font-size:10px;font-weight:900;font-style:normal;line-height:1;box-shadow:0 0 0 2px #23221f}
.jgt .fb-h{margin:12px 0 0;font-size:12px;opacity:.85}
@media(max-width:560px){.jgt .fb-g{gap:4px}.jgt .fb-c{border-radius:7px;border-width:1.5px}}
.jgt .fz-pr{display:flex;align-items:center;gap:14px}
.jgt .fz-pr>b{font-size:15px;font-weight:750;white-space:nowrap;font-variant-numeric:tabular-nums}
.jgt .fz-bar{flex:1;min-width:120px;height:10px;border-radius:99px;background:rgba(34,29,61,.08);overflow:hidden}
.jgt .fz-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#6aaef0,#2f7fe4);transition:width .5s}
.jgt .fz-bg{font-size:12.5px;font-weight:700;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jgt .fz-mini{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-top:12px}
.jgt .fz-mx{all:unset;box-sizing:border-box;display:grid;gap:4px;padding:8px 10px;border-radius:12px;background:#f6f4fb;cursor:pointer;border:1px solid transparent}
.jgt .fz-mx span{font-size:11.5px;font-weight:700;color:var(--sub);line-height:14px}.jgt .fz-mx b{font-size:14px;font-weight:750;line-height:18px;font-variant-numeric:tabular-nums}.jgt .fz-mx small{font-size:11px;color:var(--sub);font-weight:600}
.jgt .fz-mx i{display:block;height:4px;border-radius:9px;background:rgba(34,29,61,.08);overflow:hidden}.jgt .fz-mx s{display:block;height:100%;background:#2f7fe4}
.jgt .fz-mx.on{background:#fff;border-color:#cfe2f8;box-shadow:0 4px 12px -6px #2a2a6a55}.jgt .fz-mx:focus-visible{outline:2px solid var(--pri)}
.jgt .fz-rg{font-size:12.5px;font-weight:600;color:var(--sub)}
.jgt .fz-zn{padding:6px 14px 14px}
.jgt .fz-zn .zn{margin:12px 2px 8px}
.jgt .fz-xy{font-weight:600;color:#9a96aa;margin-left:4px;font-variant-numeric:tabular-nums}
.jgt .fz-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.jgt .fz-c{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 10px 10px 12px;border-radius:16px;background:#ffffffb8;border:1px solid var(--line);cursor:pointer;transition:background .15s,box-shadow .15s}
.jgt .fz-c:hover{background:#fff;box-shadow:0 6px 16px -10px #2a2a6a66}.jgt .fz-c:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgt .fz-c.done{opacity:.55}.jgt .fz-c.done .t1 b{text-decoration:line-through;text-decoration-thickness:1.5px}
.jgt .fz-ct{min-width:0;display:grid;gap:4px}
.jgt .fz-cd{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:12px;line-height:20px;color:#4b4760;min-width:0}
.jgt .fz-lv{font-weight:700;color:var(--sub)}
.jgt .fz-c .fz-line{font-size:12px;color:#4b4760}
.jgt .fz-ac{display:flex;align-items:center;gap:6px}
.jgt .fz-ck{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:7px;width:32px;height:32px;border-radius:10px;border:1.6px solid #cfcbe0;background:#fff;color:transparent;cursor:pointer;transition:background .15s,border-color .15s,color .15s,transform .15s}
.jgt .fz-ck:hover{border-color:#3fc28a;transform:translateY(-1px)}.jgt .fz-ck:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jgt .fz-ck.on{background:#16a36a;border-color:#16a36a;color:#fff}
.jgt .fz-ck svg{display:block;flex:none}
.jgt .fz-ck.big{width:auto;height:36px;padding:.5px 17px 0 15px;gap:6px;border-width:1px;border-color:var(--line);border-radius:999px;color:var(--ink);font-size:13px;font-weight:700;line-height:1}
.jgt .fz-ck.big svg{color:#9a96aa}.jgt .fz-ck.big.on{color:#fff}.jgt .fz-ck.big.on svg{color:#fff}
.jgt .fz-ck.big span{padding-top:1px}
.jgt .fz-chs{display:grid;gap:6px}.jgt .fz-line.big{font-size:13px}
.jgt .fz-b .ic.l{width:38px;height:38px;border-radius:9px}
/* 🎣 낚는 법 카드 (물고기 상세 위쪽) */
.jgt .fz-how{margin:16px 0 0;padding:14px 16px 12px;border-radius:18px;background:linear-gradient(180deg,#eef6ffd9,#f3efffcc);border:1px solid #fff;box-shadow:0 10px 26px -20px #2a4a8a,inset 0 1px 0 #fff}
.jgt .fz-how h3{margin:0 0 6px;font-size:14px;line-height:20px;font-weight:800;letter-spacing:-.01em;color:#1c4f9c}
.jgt .fz-hr{display:grid;grid-template-columns:86px minmax(0,1fr);gap:4px 12px;padding:10px 0;border-top:1px solid #dfe6f5}
.jgt .fz-hr:first-of-type{border-top:0;padding-top:4px}
.jgt .fz-hl{font-size:12.5px;line-height:20px;font-weight:750;color:#4b5a78;padding-top:9px}
.jgt .fz-hv{min-width:0}
.jgt .fz-how .fz-line.big{font-size:14px;gap:6px 8px}.jgt .fz-how .fz-b>span{font-weight:750}
.jgt .fz-how .fz-chs{gap:8px}.jgt .fz-how .fz-chs small{display:block;line-height:18px}
.jgt .fz-step{list-style:none;margin:0;padding:0;display:grid;gap:0}
.jgt .fz-step li{position:relative;display:flex;align-items:center;gap:10px;min-height:46px;padding:4px 0}
.jgt .fz-step li:not(:last-child)::after{content:"";position:absolute;left:18px;top:42px;bottom:-6px;width:2px;border-radius:2px;background:linear-gradient(#b9c6e4,#d6ccf5)}
.jgt .fz-step li>div{min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}
.jgt .fz-step b{font-size:14px;font-weight:750}
.jgt .fz-step li.tgt b{font-size:14.5px;font-weight:800}
.jgt .fz-step li.tgt .ic.l{box-shadow:0 0 0 2px #fff,0 0 0 4px #8bb8f0}
.jgt .fz-step .ic.l{width:38px;height:38px;border-radius:9px;z-index:1}
.jgt .fz-bd{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.jgt .fz-orl{margin:6px 0 4px 48px;font-size:11.5px;font-weight:700;color:var(--sub)}
.jgt .fz-step .fz-tgb{height:28px;padding:0 11px 0 4px;font-size:12.5px;gap:6px}.jgt .fz-step .fz-tgb b{height:22px;min-width:30px;font-size:15px;padding:0 8px}
.jgt .fz-step .fz-hsb{height:28px;padding:1.5px 11px 0;font-size:12px}
.jgt .fz-step .fz-btm{height:28px;padding:1.5px 11px 0;font-size:12px;gap:4px}
.jgt .fz-step .fz-btm i{font-size:12px}
.jgt span.fz-tgb{margin:0}
.jgt .fz-tgb{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 14px 0 5px;border-radius:999px;background:#e6f7ef;color:#138a5a;font-size:13.5px;font-weight:750;line-height:1}
.jgt .fz-tgb b{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:26px;padding:0 8px 2px;border-radius:999px;background:#16a36a;color:#fff;font-size:17px;font-weight:900;letter-spacing:1px}
.jgt .fz-tgb>span{padding-top:1px}
.jgt .fz-tgb.t2{background:#fff1d6;color:#a35f00}.jgt .fz-tgb.t2 b{background:#e39a12}
.jgt .fz-tgb.t3{background:#fde7ec;color:#c4123b}.jgt .fz-tgb.t3 b{background:#e5484d}
.jgt .fz-tgb.t0{padding:0 14px;background:#ecebf2;color:var(--sub)}
.jgt .fz-hsb{display:inline-flex;align-items:center;height:34px;padding:0 14px;border-radius:999px;background:#efeaff;color:#5b3fd0;font-size:13px;font-weight:750;line-height:1}
.fz-btm{display:inline-flex;align-items:center;gap:5px;height:34px;padding:0 13px;border-radius:999px;background:#fff3df;color:#9a5a00;font-size:13px;font-weight:750;line-height:1;font-variant-numeric:tabular-nums}.fz-btm i{font-style:normal;font-size:13px}
@supports (text-box:trim-both cap alphabetic){.fz-btm{text-box:trim-both cap alphabetic}}
.fz-btr{font-size:14px;color:#9a5a00}.jgt .fz-hsb>span{padding:0 0 1px}
.jgt .fz-nk{display:block;margin-top:6px;line-height:18px}
.jgt .fz-buy{display:grid;gap:6px;padding:2px 0 8px}.jgt .fz-buy+.fz-buy{border-top:1px dashed #dfe6f5;padding-top:10px}.jgt .fz-buy:last-child{padding-bottom:0}
.jgt .fz-bt{display:flex;align-items:center;gap:10px;min-width:0}.jgt .fz-bt b{font-size:14px;font-weight:750}.jgt .fz-bt .ic.l{width:38px;height:38px;border-radius:9px}
.jgt .fz-bs{display:grid;gap:4px;padding-left:48px}
.jgt .fz-pr2{justify-self:start;display:inline-flex;align-items:center;height:22px;padding:1px 9px 0;line-height:1;border-radius:999px;background:#fff1d6;color:#a35f00;font-size:12px;font-weight:800}
.jgt .fz-vl{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.jgt .fz-v{display:flex;align-items:center;flex-wrap:wrap;gap:2px 8px;min-height:30px;padding:3.75px 4px 2.25px 10px;border-radius:12px;background:#ffffffb0;font-size:13px;line-height:18px}
.jgt .fz-v b{font-weight:750}.jgt .fz-v .fz-sub{font-variant-numeric:tabular-nums}.jgt .fz-v .fz-pin{margin-left:auto}
.jgt .fz-crl{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:13px;line-height:20px}.jgt .fz-cr{font-weight:750;color:#5b3fd0}
.jgt .dbox>div>.fz-side>.fz-more:first-child{margin-top:0}
.jgt .dbox>div>.map+.fz-side{margin-top:16px}
.jgt .fz-more{margin:18px 0 0;font-size:12.5px;line-height:18px;font-weight:750;color:var(--sub)}
.jgt .kv.fz-kv{margin-top:8px;font-size:12.5px;gap:7px 12px}.jgt .kv.fz-kv dt{font-weight:500;color:#9a96aa}.jgt .kv.fz-kv dd{font-weight:550;color:#4b4760}
@media(max-width:560px){.jgt .fz-how{padding:12px 12px 10px}.jgt .fz-hr{grid-template-columns:minmax(0,1fr);gap:6px}.jgt .fz-hl{padding-top:0}.jgt .fz-bs{padding-left:0}.jgt .fz-v{padding-left:8px}}
.jgt .fz-pin{all:unset;box-sizing:border-box;flex:none;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#efeaff;color:#4b3bd6;cursor:pointer;transition:background .15s,transform .15s}
.jgt .fz-pin svg{display:block}.jgt .fz-pin:hover{background:#e4dcff;transform:translateY(-1px)}.jgt .fz-pin:focus-visible{outline:2px solid var(--pri);outline-offset:2px}.jgt .fz-now{display:flex;align-items:center;gap:14px;margin-top:10px;padding:14px 16px;border-radius:16px;background:linear-gradient(135deg,#e8f7ee,#f3fbf6);border:1px solid #cfeedd}
.jgt .fz-now .dt{flex:none;width:10px;height:10px;border-radius:50%;background:#1f9a5b;box-shadow:0 0 0 5px #1f9a5b22}
.jgt .fz-now.w{background:linear-gradient(135deg,#fdf6e6,#fffaf0);border-color:#f1e2bd}.jgt .fz-now.w .dt{background:#c98a12;box-shadow:0 0 0 5px #c98a1222}
.jgt .fz-nw{flex:1;min-width:0}.jgt .fz-nw b{display:block;font-size:17px;line-height:22px;font-weight:800;color:#1f9a5b}.jgt .fz-now.w .fz-nw b{color:#a86c00}
.jgt .fz-nw small{display:block;margin-top:2px;font-size:12.5px;line-height:18px;color:#4b7a60}.jgt .fz-now.w .fz-nw small{color:#8a6a2a}
.jgt .fz-nb{height:6px;margin-top:8px;border-radius:3px;background:#1f9a5b22;overflow:hidden}.jgt .fz-nb i{display:block;height:100%;border-radius:3px;background:#1f9a5b;transition:width .6s}
.jgt .fz-now.w .fz-nb{background:#c98a1222}.jgt .fz-now.w .fz-nb i{background:#c98a12}
.jgt .fz-nx{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:10px 2px 0}.jgt .fz-nx>small{font-size:12px;color:var(--sub);margin-right:2px}.jgt .fz-nx .nx{display:contents}
.jgt .fz-tiles{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:10px;margin-top:14px}
.jgt .fz-tile{min-width:0;padding:13px 14px;border:1px solid #ece9f5;border-radius:16px;background:#fcfbff}.jgt .fz-tile.w{grid-column:1/-1}
.jgt .fz-tl{display:flex;align-items:center;gap:6px;margin-bottom:8px;font-size:12px;line-height:16px;font-weight:700;color:var(--sub)}.jgt .fz-tl i{font-style:normal}
.jgt .fz-tv{font-size:15px;line-height:20px;font-weight:750;color:var(--ink)}
.jgt .fz-ts{margin-top:4px;font-size:12.5px;line-height:18px;color:var(--sub)}
.jgt .fz-cp{margin-top:8px}
.jgt .fz-when{font-size:14px;font-weight:700}
.jgt .fz-btv{font-size:22px;line-height:26px;font-weight:800;color:#b8620f;font-variant-numeric:tabular-nums}.jgt .fz-btv small{margin-left:3px;font-size:13px;font-weight:650}
.jgt .fz-xv{font-size:13px;line-height:20px;font-weight:600;color:#4b4760}
.jgt .fz-mini{display:flex;gap:10px;margin-top:10px}.jgt .fz-mini>div{flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10.5px 14px 9.5px;border-radius:14px;background:#f7f6fc;font-size:13px;line-height:18px}
.jgt .fz-mini span{color:var(--sub)}.jgt .fz-mini b{font-weight:700;text-align:right}
@media(max-width:480px){.jgt .fz-tiles{grid-template-columns:1fr}.jgt .fz-mini{flex-direction:column}}
.jgt .fz-guide{margin:14px 0 0;padding:10px 14px;border-radius:14px;background:#f6f4fb;font-size:12.5px;line-height:20px;color:#4b4760}
.jgt .fz-same{margin-top:14px}.jgt .fz-same>b{display:block;font-size:13px;margin-bottom:6px}.jgt .fz-same>div{display:flex;flex-wrap:wrap;gap:6px}
.jgt .fz-sm{all:unset;cursor:pointer;border-radius:8px;display:grid;place-items:center}.jgt .fz-sm .ic.s{width:30px;height:30px;border-radius:7px}.jgt .fz-sm.done{opacity:.45}.jgt .fz-sm:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
@media(max-width:900px){.jgt .fz-grid{grid-template-columns:minmax(0,1fr)}.jgt .fz-mini{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:560px){.jgt .fz-pr{flex-wrap:wrap;gap:8px 12px}.jgt .fz-bar{order:3;flex:1 1 100%}.jgt .fz-bg{margin-left:auto}.jgt .fz-c{padding:10px;gap:10px}.jgt .fz-zn{padding:4px 10px 10px}.jgt .fz-mini{gap:6px}.jgt .fz-mx{padding:7px 8px}}
.jgt .fz-st{margin:14px 0 0;padding:14px 16px 12px;border-radius:18px;background:#fff;border:1px solid #ebe8f5;box-shadow:0 10px 26px -22px #2a2a6a}
.jgt .fz-st h3{margin:0 0 10px;font-size:14px;line-height:20px;font-weight:800;color:#4b3fb0}
.jgt .fz-hero{background:linear-gradient(135deg,#f4f1ff,#eef6ff);border:1px solid #ddd6fb;border-radius:14px;padding:11px 14px 12px;margin-bottom:12px}
.jgt .fz-hero small{display:block;font-size:11.5px;line-height:16px;font-weight:700;color:#7b72c9;margin-bottom:3px}
.jgt .fz-hero>div{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:18px;line-height:26px;font-weight:800;letter-spacing:-.02em}
.jgt .fz-hero .fz-sec{color:#c2610c}.jgt .fz-hero .fz-tq{height:24px;min-width:30px;font-size:14px;position:relative;top:-.75px}
.jgt .fz-tq{display:inline-flex;align-items:center;justify-content:center;height:18px;min-width:20px;padding:0 5px 1px;border-radius:5px;font-style:normal;font-size:11px;line-height:1;font-weight:900;color:#fff;vertical-align:1px;box-sizing:border-box}
.jgt i.fz-tq:is(.t1,.t2,.t3){margin:0;line-height:1;overflow:visible;text-overflow:clip;white-space:nowrap;gap:0;flex-wrap:nowrap;color:#fff}.jgt .fz-tq.t1{background:#3aa76d}.jgt .fz-tq.t2{background:#e8a317}.jgt .fz-tq.t3{background:#d94b3d}
.jgt .fz-sts{list-style:none;margin:0;padding:0;display:grid;gap:6px;counter-reset:fs}
.jgt .fz-sts li{counter-increment:fs;display:grid;grid-template-columns:22px minmax(0,1fr);gap:8px;align-items:start;font-size:13px;line-height:22px}
.jgt .fz-sts li::before{content:counter(fs);display:flex;align-items:center;justify-content:center;width:22px;height:22px;padding-top:1px;box-sizing:border-box;border-radius:50%;background:#efeafe;color:#5b4fd0;font-size:11.5px;line-height:1;font-weight:800}
.jgt .fz-sts b{font-weight:800}
.jgt .fz-sts li>span .fz-tq{vertical-align:top;margin-top:2px}
.jgt .fz-xt .fz-b,.jgt .fz-b{gap:6px}
.jgt .fz-b+.fz-b{margin-left:14px}.jgt .fz-mu{color:#8a87a3}
.jgt .fz-sc{display:inline-flex;align-items:center;gap:4px;height:22px;padding:1px 8px 0 4px;border-radius:999px;background:#f3f1fa;font-size:12px;line-height:1;font-weight:700;vertical-align:top;box-sizing:border-box;white-space:nowrap}
.jgt .fz-sc .ic.s{width:16px;height:16px;border-radius:4px;margin-top:-1px}
.jgt .fz-sl{display:inline-flex;align-items:center;height:20px;padding:1.5px 8px 0;border-radius:999px;background:#fff1d6;color:#a35f00;font-size:12px;line-height:1;font-weight:800;vertical-align:1px;box-sizing:border-box}
.jgt .fz-tlh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:14px 0 6px}.jgt .fz-tlh b{font-size:13px}.jgt .fz-tlh small{font-size:11.5px;color:#8a87a3}
.jgt .fz-tlw{--nw:150px;--pw:60px}
.jgt .fz-zl,.jgt .fz-ax{position:relative;height:16px;margin:0 var(--pw) 2px var(--nw);font-size:10.5px;line-height:16px;font-weight:700;color:#9a97b3}
.jgt .fz-zl span,.jgt .fz-ax span{position:absolute;transform:translateX(-50%);white-space:nowrap}.jgt .fz-zl .c{color:#c2610c}.jgt .fz-zl .g{color:#2f9a5e}
.jgt .fz-ax{margin-top:2px;font-weight:600;font-size:10px}
.jgt .fz-tlb{position:relative}
.jgt .fz-zn{position:absolute;top:0;bottom:0;left:var(--nw);right:var(--pw);pointer-events:none}.jgt .fz-zn i{position:absolute;top:0;bottom:0}
.jgt .fz-zn .z0{background:repeating-linear-gradient(135deg,#f5f4fa 0 6px,#fbfbfd 6px 12px)}.jgt .fz-zn .z1{background:#fff7e3;border-left:2px dashed #e8a317;border-right:2px dashed #e8a317;box-sizing:border-box}.jgt .fz-zn .z2{background:#e9fbf0}
.jgt .fz-tr{position:relative;display:grid;grid-template-columns:var(--nw) minmax(0,1fr) var(--pw);align-items:center;height:28px}
.jgt .fz-tr .nm{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:600;min-width:0}
.jgt .fz-tr .nm .ic.s{width:20px;height:20px;border-radius:5px;flex:none}.jgt .fz-tr .nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jgt .fz-tr .nm .fz-tq{height:16px;min-width:18px;font-size:10px;padding:0 4px 1px;flex:none}.jgt .fz-tr .nm .tqc{flex:none;width:24px;display:inline-flex;justify-content:center;font-style:normal}.jgt .fz-tr .nm .tqc .fz-tq{min-width:22px}
.jgt .fz-tr .br{position:relative;height:28px}.jgt .fz-tr .br b{position:absolute;top:9px;height:10px;border-radius:5px;background:#d8d3ea}
.jgt .fz-tr.off{opacity:.45}.jgt .fz-tr.off .br b{background:#b8dcc8}
.jgt .fz-tr.me{background:linear-gradient(90deg,#fff4dc,#fff4dc00);border-radius:8px}.jgt .fz-tr.me .nm{font-weight:800}
.jgt .fz-tr.me .br b{top:6px;height:16px;border-radius:8px;background:linear-gradient(90deg,#f0a92a,#e07b12);box-shadow:0 2px 6px #e07b1255}
.jgt .fz-tr .br em{position:absolute;left:calc(100% + 6px);top:0;font-style:normal;font-size:11.5px;line-height:16px;font-weight:850;color:#c2610c;white-space:nowrap}.jgt .fz-tr .br em.l{left:auto;right:calc(100% + 6px)}
.jgt .fz-tr .pc{position:relative;height:16px;margin-left:6px;background:#f3f1fa;border-radius:4px;overflow:hidden}
.jgt .fz-tr .pc span{position:absolute;left:0;top:0;bottom:0;background:#cfc8f2}.jgt .fz-tr.me .pc span{background:#f0b44d}
.jgt .fz-tr .pc small{position:absolute;right:4px;top:0;font-size:10.5px;line-height:16px;font-weight:700}
.jgt .fz-src{margin-top:8px;font-size:11.5px;line-height:1.55;color:#8a87a3}
@media(max-width:560px){.jgt .fz-st{padding:12px 12px 10px}.jgt .fz-tlw{--nw:112px;--pw:42px}.jgt .fz-tr .nm span{font-size:11px}.jgt .fz-tr .pc small{font-size:9.5px}.jgt .fz-hero>div{font-size:16px}}
@media(prefers-color-scheme:dark){.jgt .fz-st{background:#1f1d28;border-color:#34313f}.jgt .fz-hero{background:#26223a;border-color:#3a3456}.jgt .fz-sc,.jgt .fz-tr .pc{background:#2c2938}.jgt .fz-zn .z0{background:#24222d}.jgt .fz-zn .z1{background:#33291a}.jgt .fz-zn .z2{background:#1b2c22}.jgt .fz-tr.me{background:linear-gradient(90deg,#3a2e17,#3a2e1700)}.jgt .fz-sts li::before{background:#2e2848;color:#b9b0ff}}
@media(prefers-reduced-motion:reduce){.jgt .fz-ck,.jgt .fz-c,.jgt .fz-bar i{transition:none}}
@media(prefers-color-scheme:dark){.jgt .fz-now{background:#16281c;border-color:#24442e}.jgt .fz-now.w{background:#2a2312;border-color:#4a3c1a}.jgt .fz-nw small{color:#9cc9ad}.jgt .fz-tile{background:#1f1d28;border-color:#34313f}.jgt .fz-mini>div{background:#262330}.jgt .fz-xv{color:#c9c5d8}.jgt .fz-btv{color:#f3c77a}.fz-btm{background:#3a2c14;color:#f3c77a}.fz-btr{color:#f3c77a}.jgt .fz-c{background:#1f1d28b8}.jgt .fz-c:hover{background:#262330}.jgt .fz-ck{background:#15141b;border-color:#4a4660}.jgt .fz-mx,.jgt .fz-guide{background:#262330}.jgt .fz-mx.on{background:#2e2b3a;border-color:#3a4f78}.jgt .fz-c .fz-line,.jgt .fz-cd,.jgt .fz-guide{color:#c9c5d8}.jgt .pl.fsh{background:#1d2d3f;color:#9cc8f5}.jgt .pl.big{background:#3a1d26;color:#ff9db1}.jgt .pl.oc{background:#18304f;color:#9cc5ff}.jgt .pl.king{background:linear-gradient(135deg,#5b2ea3,#a03aa6);color:#ffe08a}.jgt .fz-hs{background:#2e2950;color:#cfc6ff}.jgt .fz-cr{color:#b9adff}.jgt .fz-pin{background:#2e2950;color:#cfc6ff}.jgt .fz-how{background:linear-gradient(180deg,#1d2a3fd9,#262240cc);border-color:#2e2b3a}.jgt .fz-how h3{color:#9cc8f5}.jgt .fz-hr,.jgt .fz-buy+.fz-buy{border-color:#34313f}.jgt .fz-hl{color:#a09cb0}.jgt .fz-v{background:#15141bb0}.jgt .fz-kv dd{color:#c9c5d8}.jgt .fz-tgb{background:#173a2b;color:#6fdca6}.jgt .fz-tgb.t2{background:#3a2f1a;color:#f5c97a}.jgt .fz-tgb.t3{background:#3a1d26;color:#ff9db1}.jgt .fz-hsb{background:#2e2950;color:#cfc6ff}.jgt .fz-pr2{background:#3a2f1a;color:#f5c97a}}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 */
.jgt span.fz-tg.fz-tg,.jgt span.fz-hs.fz-hs{line-height:20px;padding-top:.5px;padding-bottom:0}.jgt .fzb span.fz-tg.fz-tg,.jgt .fzb span.fz-hs.fz-hs{line-height:22px;padding-top:1px;padding-bottom:0}
/* ⚡ 직감 요령 — 알약은 줄 높이 = 높이, 위 여백 0 (Pretendard 12~13px 에서 잉크로 잼: 위 1.5px 를 주면 1.5~2px 아래로 처져서 0 으로 둠 · 80/90/100/125% 모두 화면 점 1개 안) */
.jgt .fz-ij{margin:14px 0 0;padding:14px 16px 12px;border-radius:18px;background:#fff;border:1px solid #f1e4c8;box-shadow:0 10px 26px -22px #6a4a1a}
.jgt .fz-ij h3{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px;font-size:14px;line-height:20px;font-weight:800;color:#8a5200;white-space:nowrap}
.jgt .fz-igo{all:unset;box-sizing:border-box;height:30px;line-height:30px;padding:0 13px;border-radius:999px;background:#5b3fd0;color:#fff;font-size:12.5px;font-weight:750;white-space:nowrap;cursor:pointer}.jgt .fz-igo:hover{background:#4a31b4}.jgt .fz-igo:focus-visible{outline:2px solid #8b74f0;outline-offset:2px}
.jgt .fz-ihr{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;background:linear-gradient(135deg,#fff7e6,#fff1f5);border:1px solid #f6dfb2;border-radius:14px;padding:10px 14px 11px}
.jgt .fz-ihr>div{min-width:0;flex:1 1 200px}
.jgt .fz-ihr small{display:block;font-size:11.5px;line-height:16px;font-weight:750;color:#a3732a;margin-bottom:2px;word-break:keep-all}
.jgt .fz-ihr b{display:block;font-size:19px;line-height:27px;font-weight:900;letter-spacing:-.02em;word-break:keep-all}
.jgt .fz-ihr b em{font-style:normal;color:#c2610c}
.jgt .fz-ihs{margin:6px 2px 0;font-size:12.5px;line-height:18px;color:#7a6a4a;font-weight:650}
.jgt .fz-ij .fz-iq{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;line-height:26px;padding:0 12px;border-radius:999px;background:#ffe7b8;color:#8a5200;font-size:12.5px;font-weight:800;white-space:nowrap;word-break:keep-all;flex:none}
.jgt .fz-ij .fz-iq.g{background:#dcf5e8;color:#127a4e}
.jgt .fz-isp{list-style:none;margin:12px 0 0;padding:0;display:grid}
.jgt .fz-isp>li{position:relative;display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;padding:0 0 12px}
.jgt .fz-isp>li:not(:last-child)::before{content:"";position:absolute;left:13px;top:30px;bottom:2px;width:2px;border-radius:2px;background:linear-gradient(#f1d9a8,#d9cff8)}
.jgt .fz-ij .fz-ino{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;line-height:28px;padding:1px 0 0;border-radius:50%;background:#fff3dc;color:#a35f00;font-size:13px;font-weight:900;box-shadow:inset 0 0 0 1.5px #f1cf8c}
.jgt .fz-isp>li.zap .fz-ino{background:#5b3fd0;color:#fff;box-shadow:none;font-size:14px}
.jgt .fz-isp>li>div{min-width:0}
.jgt .fz-itt{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;min-height:28px}
.jgt .fz-itt b{font-size:13.5px;font-weight:800;white-space:nowrap;word-break:keep-all}
.jgt .fz-itt em{font-style:normal;font-weight:900;color:#c2610c;white-space:nowrap}
.jgt .fz-itt small{font-size:12px;color:var(--sub);white-space:nowrap}
.jgt .fz-irw{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:3px;font-size:12.5px}
.jgt .fz-irw .fz-b>span{font-weight:700}
.jgt .fz-ij .fz-ip{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1px 9px 0;border-radius:999px;font-size:12px;font-weight:750;white-space:nowrap;word-break:keep-all;flex:none;background:#f1f0f6;color:#6b6585}
.jgt .fz-ij .fz-ip.t1,.jgt .fz-ij .fz-ip.t2,.jgt .fz-ij .fz-ip.t3{min-width:26px;padding:0 7px;font-weight:900;letter-spacing:.5px}
.jgt .fz-ij .fz-ip.t1{background:#e6f7ef;color:#138a5a}.jgt .fz-ij .fz-ip.t2{background:#fff1d6;color:#a35f00}.jgt .fz-ij .fz-ip.t3{background:#fde7ec;color:#c4123b}
.jgt .fz-ij .fz-ip.v{background:#efeaff;color:#5b3fd0}.jgt .fz-ij .fz-ip.y{background:#fff1d6;color:#a35f00}.jgt .fz-ij .fz-ip.g{background:#e6f7ef;color:#138a5a}
.jgt .fz-ij .fz-ibt{font-size:12px;font-weight:700;color:#a35f00;white-space:nowrap}
.jgt .fz-icd{margin-top:4px;font-size:12px;line-height:18px;color:#b0521a;font-weight:650;word-break:keep-all}
.jgt .fz-isb{margin-top:2px;font-size:12.5px;line-height:19px;color:#5f5a78;word-break:keep-all}
.jgt .fz-isc{margin-top:8px;padding-top:9px;border-top:1px solid #f0edf6}
.jgt .fz-isc>b{display:block;font-size:12px;line-height:16px;color:#8b86a3;margin-bottom:5px}
.jgt .fz-isc ul{list-style:none;margin:0;padding:0;display:grid;gap:5px}
.jgt .fz-isc li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:6px;font-size:12.5px;line-height:19px;word-break:keep-all}
.jgt .fz-isc li i{font-style:normal;font-size:12px}
@media(max-width:560px){.jgt .fz-ij{padding:12px 12px 10px}.jgt .fz-ihr b{font-size:17px}}
@media(prefers-color-scheme:dark){.jgt .fz-ij{background:#1f1d28;border-color:#3a3020}.jgt .fz-ij h3{color:#f5c97a}.jgt .fz-ihr{background:linear-gradient(135deg,#2e2614,#2c1e26);border-color:#4a3c1a}.jgt .fz-ihr small{color:#e0b46a}.jgt .fz-ihr b em,.jgt .fz-itt em{color:#ffb36b}.jgt .fz-ihs,.jgt .fz-isb{color:#c9c5d8}.jgt .fz-ij .fz-iq{background:#4a3a18;color:#ffd58a}.jgt .fz-ij .fz-iq.g{background:#173a2b;color:#6fdca6}.jgt .fz-ij .fz-ino{background:#3a2f1a;color:#f5c97a;box-shadow:inset 0 0 0 1.5px #6a5428}.jgt .fz-ij .fz-ip{background:#2c2938;color:#c9c5d8}.jgt .fz-ij .fz-ip.t1,.jgt .fz-ij .fz-ip.g{background:#173a2b;color:#6fdca6}.jgt .fz-ij .fz-ip.t2,.jgt .fz-ij .fz-ip.y{background:#3a2f1a;color:#f5c97a}.jgt .fz-ij .fz-ip.t3{background:#3a1d26;color:#ff9db1}.jgt .fz-ij .fz-ip.v{background:#2e2950;color:#cfc6ff}.jgt .fz-ij .fz-ibt{color:#f5c97a}.jgt .fz-icd{color:#ffb38a}.jgt .fz-isc{border-color:#34313f}}
`;
  let stEl = null;
  function addCss() { if (stEl) return; stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); }
  addCss();

  window.JamGathFish = {
    FID, load, ready: () => !!D, data: () => D, entries: () => E, all: () => ALL, byId: id => BY.get(+id) || null,
    zone: ZN, logZones: () => lastZ, bookHtml, loadBook, atSpot, condTbl, upPct, chainTbl, baitKo, tugPill, hsTbl, stOf, wins, known, wxNow, wxNowHtml, condShort, t2, t3, pill, bandHtml, logHtml, progHtml, detailHtml, stratHtml, loadBT, radPct, isCaught: isC, setCaught: setC, snap
  };
})();
