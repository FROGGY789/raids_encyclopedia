/* 피드백 공유 내보내기 — 파티용(한 릴) · 개인용(한 사람)
 * review-fight.js 의 「🔗 공유하기」 → window.JamShare.open(S, fbApi, 'party' | 'me')
 * 데이터는 파티 피드백(review-fb.js)이 이미 모은 릴 요약(JamFB) 그대로 — 새로 계산하는 건 문장 · 표 정리뿐.
 * 화면: 전체 화면 위에 공유 페이지(iframe) → 🔗 링크 복사 · ⬇ HTML 저장(한 파일) · 🖨 PDF로 저장(인쇄)
 * 링크: index.html#fb=<트라이>~<월>[~<이름>] — 열어도 공격대 비밀번호를 넣어야 보임
 */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const r1 = v => Math.round(v * 10) / 10;
  const GC = { S: '#7b4fd6', A: '#2e9e55', B: '#3f7fd6', C: '#e58a00', D: '#d6113f' };
  const gradeOf = t => t >= 90 ? 'S' : t >= 80 ? 'A' : t >= 65 ? 'B' : t >= 50 ? 'C' : 'D';
  const RC = { T: '#3f7fd6', H: '#2e9e55', D: '#d6113f' };
  const mmss = ms => { const s = Math.max(0, Math.round((ms || 0) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const mins = ms => { const m = Math.round((ms || 0) / 60000); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; };
  // 받침 있으면 a, 없으면 b (「」·괄호 뒤는 그 앞 글자 기준)
  const jo = (w, a, b) => { const t = String(w || '').replace(/[」』)\]\s]+$/, ''), c = t.charCodeAt(t.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
  // 「~하기」로 끝나는 짧은 지시문 → 「~해요」
  const END = [['하기', '해요'], ['가기', '가요'], ['오기', '와요'], ['잡기', '잡아요'], ['쓰기', '써요'], ['두기', '둬요'], ['누르기', '눌러요'], ['맞추기', '맞춰요'], ['넣기', '넣어요'], ['서기', '서요'], ['빠지기', '빠져요'], ['모이기', '모여요'], ['받기', '받아요'], ['보기', '봐요'], ['읽기', '읽어요'], ['옮기기', '옮겨요'], ['채우기', '채워요'], ['지키기', '지켜요'], ['외치기', '외쳐요'], ['기다리기', '기다려요'], ['켜기', '켜요'], ['있기', '있어요'], ['않기', '않아요'], ['먹기', '먹어요'], ['피하기', '피해요'], ['나오기', '나와요'], ['붙기', '붙어요'], ['돌기', '돌아요'], ['끊기', '끊어요'], ['이어 가기', '이어 가요'], ['외우기', '외워요'], ['몰기', '몰아요'], ['미루기', '미뤄요'], ['맞기', '맞아요'], ['자리로', '자리로 가요'], ['먼저', '먼저 해요'], ['약속', '약속해요'], ['요청', '요청해요'], ['확인', '확인해요']];
  const polite = t => { t = String(t || '').replace(/^[^\p{L}\p{N}「(]+/u, '').trim().replace(/[.。]+$/, ''); if (!t) return ''; { const P = t.split(/\s→\s/); let i = 0; P.forEach((p, k) => { if (k && /[음큼함됨짐]$/.test(P[k - 1].trim())) i = k; }); t = P.slice(i).join(' → '); } { const k = t.lastIndexOf(', '); if (k > 0 && /[음큼함됨짐]$/.test(t.slice(0, k))) t = t.slice(k + 2); } if (/(요|다)$/.test(t)) return t + '.'; const e = END.find(([a]) => t.endsWith(a)); return e ? t.slice(0, -e[0].length) + e[1] + '.' : t; };
  const zoneShort = z => String(z || '').replace(/\s*(토벌전|섬멸전|파괴작전|수렵전|공략전)$/, '');
  const ymdOf = t => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const dayOf = t => t ? new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }) : '';
  // 듣기 거북한 상(사망·첫 사망·들쭉날쭉)은 공유 페이지에서 뺌
  const AW_SKIP = /오프닝 테이프|몸 사리지|롤러코스터|파티의 거울/;
  const ICBG = ['#fff6dc', '#e6f6ec', '#ece6fb', '#fde8ec', '#e3effd', '#fff0e3'];

  /* ---------- 모델: 화면에 그릴 값만 (가짜 데이터로도 바로 그릴 수 있게) ---------- */
  // 계정 모드 점수 가리기 (auth.js): 공대원이 만든 공유 페이지엔 내 점수만
  const seeSc = name => !(window.JamAuth && window.JamAuth.active) || window.JamAuth.seeScore(name);
  const praiseOf = m => (window.JamFB && window.JamFB.praiseOf ? window.JamFB.praiseOf(m) : m.praise) || [];
  function stickerOf(A, m) {
    const FB = window.JamFB, aw = ((FB && FB.awardsOf ? FB.awardsOf(A).get(m.name) : null) || []).filter(a => !AW_SKIP.test(a.t));
    const p0 = praiseOf(m)[0], cut = t => String(t || '').split(' — ')[0].replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '').trim();
    if (aw.length) return { ic: aw[0].ic, t: aw[0].t, nm: m.name, d: aw[0].v + (p0 ? ' · ' + cut(p0.t) : '') };
    return { ic: m.stamp ? m.stamp[1] : '🌟', t: m.stamp ? m.stamp[0] : '참 잘했어요', nm: m.name, d: p0 ? cut(p0.t) : `${m.tr}트 함께${seeSc(m.name) ? ` · 평균 ${Math.round(m.avg)}점` : ''}` };
  }
  function noteOf(x, N, zone) {
    const FB = window.JamFB, nm = x.nl ? (FB && FB.kn ? FB.kn(x.nl) : x.nl) : ((String(x.t).match(/「([^」]+)」/) || [])[1] || ''), q = `「${nm}」`;
    let h = '', w = '', u = '회';
    switch (x.kd) {
      case 'pain': h = `${nm} — ${x.dth ? '사망까지 이어짐' : x.far + x.pack >= 2 && x.far > x.pack ? '혼자 떨어진 자리에서 맞음' : x.far + x.pack >= 2 && x.pack > x.far ? '모여 있다가 같이 맞음' : '피격이 반복됨'}`;
        w = `${N}트 중 ${x.trN}트에서 맞았어요${x.dth ? `. 그중 ${x.dth}번은 사망으로 이어졌어요` : ''}.${x.wp ? ` 전멸이 여기서 시작된 판이 ${x.wp}번이에요.` : ''}`; break;
      case 'raid': h = `${nm} — 경감 없이 받음`; w = `전체 공격 ${q}${jo(nm, '을', '를')} ${x.all}번 받았는데, 그중 ${x.cnt}번은 파티 경감 없이 받았어요.${x.dth ? ` 이때 ${x.dth}명이 쓰러졌어요.` : ''}`; break;
      case 'heavy': h = `${nm} — 경감이 한곳에 몰림`; w = `나올 때마다 경감이 평균 ${r1(x.avg)}개 겹쳐 켜졌어요. 겹칠수록 효과가 줄어서 다른 공격 때 모자라요.`; break;
      case 'tb': h = `${nm} — 탱버를 생존기 없이 받음`; w = `큰 탱버를 생존기·경감 없이 받은 게 ${x.cnt}번이에요.${x.dth ? ` 그중 ${x.dth}번은 사망으로 이어졌어요.` : ''}`; break;
      case 'spl': h = `${nm} — 대상자 곁에서 같이 맞음`; w = `한 사람에게 찍히는 공격에 곁에 있던 사람이 휘말린 게 ${x.cnt}번이에요.${x.dth ? ` 휘말려 쓰러진 사람이 ${x.dth}명이에요.` : ''}`; break;
      case 'heal': h = '회복이 늦어 쓰러짐'; w = `HP가 덜 찬 채로 다음 공격을 맞아 쓰러진 게 ${x.cnt}번이에요.`; break;
      case 'burst': h = '시너지 타이밍이 어긋남'; w = `버스트 ${x.all}번 중 ${x.cnt}번은 시너지가 4초 넘게 어긋나거나 빠졌어요.`; break;
      case 'chain': h = '한 명이 쓰러지면 연달아 무너짐'; w = `첫 사망 뒤 몇 초 만에 4명 넘게 쓰러진 판이 ${x.cnt}판이에요.`; u = '판'; break;
      case 'to': h = '시간 안에 마치지 못함'; w = `절반 넘게 살아 있는데 끝난 판이 ${x.cnt}판이에요. 딜 체크일 가능성이 커요.`; u = '판'; break;
      default: return null;
    }
    const card = x.nl && FB && FB.shareFix ? FB.shareFix(zone, x.nl) : '';
    return { cnt: `${x.cnt}${u}`, h, w, fix: card ? polite(card) : (typeof KFIX[x.kd] === 'function' ? KFIX[x.kd](x) : KFIX[x.kd]) || polite((x.fix || [])[0]), card: !!card };
  }
  const KFIX = { heal: '전체 공격 직후에는 범위 회복을 먼저 쓰고, 다음 큰 공격 전에 HP를 90% 넘게 채워 둬요.', burst: '버스트 직전에 「시너지 3·2·1」 콜로 다 같이 타이밍을 맞춰요.',
    chain: '첫 사망이 나오면 누가 부활하고 누가 쉐어에 대신 들어갈지 미리 정해 둬요.', to: '시너지를 맞추고 기믹 중에도 GCD를 이어 가서 딜을 채워요.',
    heavy: '이 공격엔 경감을 2~3개만 쓰고, 나머지는 다음 전체 공격용으로 아껴 둬요.',
    pain: x => x.far + x.pack >= 2 && x.far / (x.far + x.pack) >= .6 ? '필드 마커를 기준으로 설 자리와 걸음 수를 다시 맞추고 시작해요.' : x.far + x.pack >= 2 && x.pack / (x.far + x.pack) >= .6 ? '흩어질 자리를 미리 정해 두고, 콜이 나오면 바로 자기 자리로 가요.' : '공략 카드의 처리 순서를 함께 읽고 다음 트라이에 들어가요.',
    raid: '쿨표에 이 공격을 넣고 「탱커 리프라이절 + 캐스터 애디 + 파티 경감 1개」처럼 2~3개를 미리 정해 둬요.', tb: '탱버마다 탱커 생존기 하나와 힐러 단일 외생기 하나를 짝지어 쿨표에 넣어요.', spl: '대상자는 징이 뜨면 정해 둔 바깥 자리로 혼자 빠지고, 나머지는 대상자 쪽을 피해요.' };
  function partyModel(S, A, zone) {
    const R = A.R, D = A.D, N = A.N, first = D[0] || {}, zn = zoneShort(zone || R.zone);
    const dur = D.reduce((a, d) => a + (d.dur || 0), 0), best = A.kills ? 0 : A.best, fp = first.kill ? 0 : first.pct != null ? first.pct : 100;
    const firstKill = D.find(d => d.kill), up = !A.kills && N >= 2 ? fp - best : 0;
    const chips = [`⏱ 총 ${mins(dur)}`, A.kills ? `🏆 클리어 ${A.kills}번` : `🏆 최고 진도 보스 HP ${r1(best)}%`];
    if (A.kills && firstKill && N >= 2) chips.push(`🎉 ${firstKill.n}트에 첫 클리어`); else if (up >= 1) chips.push(`📈 1트 대비 +${r1(up)}%p`);
    // 3줄 요약
    const L = [];
    if (A.kills) L.push(`${N}트 중 <em>${A.kills}번 클리어</em>했어요.${firstKill && N >= 2 ? ` 첫 클리어는 <em>${firstKill.n}트</em>였어요.` : ''}`);
    else L.push(`최고 진도는 <em>보스 HP ${r1(best)}%</em>까지예요.${up >= 1 ? ` 1트보다 <em>${r1(up)}%p</em> 더 깎았어요.` : ''}`);
    const n0 = (A.notes || []).find(x => x.kd && x.nl);
    if (n0) { const FB = window.JamFB, nm = FB && FB.kn ? FB.kn(n0.nl) : n0.nl; L.push(`가장 자주 막힌 곳은 <em>「${esc(nm)}」</em>${jo(nm, '이에요', '예요')}.${n0.wp ? ` 전멸이 여기서 시작된 판이 ${n0.wp}번이라, 여기만 넘기면 진도가 크게 나아가요.` : ` 이 릴에서 ${n0.cnt}번 반복됐어요.`}`); }
    else L.push('파티 전체가 <em>반복해서 놓친 기믹은 없었어요</em>. 다음은 딜과 버스트를 다듬을 차례예요.');
    if (N >= 4) {
      const h = Math.ceil(N / 2), H1 = D.slice(0, h), H2 = D.slice(h), hit = d => (d.pain || []).reduce((a, p) => a + p.hits, 0), dth = d => (d.deaths || []).length;
      const a1 = av(H1.map(hit)), a2 = av(H2.map(hit)), d1 = av(H1.map(dth)), d2 = av(H2.map(dth));
      const s1 = av(H1.map(d => av(d.players.map(p => p.score)) || 0)), s2 = av(H2.map(d => av(d.players.map(p => p.score)) || 0));
      if (a1 >= 2 && a2 <= a1 * .8) L.push(`후반 트라이로 갈수록 <em>피할 기믹 피격이 ${Math.round((1 - a2 / a1) * 100)}% 줄었어요</em>.`);
      else if (d1 >= 1 && d2 <= d1 * .8) L.push(`후반 트라이로 갈수록 <em>사망이 트라이당 ${r1(d1)}번 → ${r1(d2)}번</em>으로 줄었어요.`);
      else if (s2 - s1 >= 2) L.push(`파티 평균 점수가 전반 ${Math.round(s1)}점에서 <em>후반 ${Math.round(s2)}점</em>으로 올랐어요.`);
      else L.push(`파티 평균 점수는 <em>${Math.round(av(D.map(d => av(d.players.map(p => p.score)) || 0)))}점</em>으로 전반과 후반이 비슷했어요. 오답노트의 첫 항목부터 함께 맞춰 봐요.`);
    } else L.push(`파티 평균 점수는 <em>${Math.round(av(D.map(d => av(d.players.map(p => p.score)) || 0)) || 0)}점</em>이에요. 트라이가 4번 이상 쌓이면 전반과 후반을 비교해 드려요.`);
    // 점수표
    const cnt = { T: 0, H: 0, D: 0 };
    const rows = (A.mem || []).filter(m => seeSc(m.name)).map(m => { const r = m.rows || []; cnt[m.role] = (cnt[m.role] || 0) + 1;
      return { role: (m.role || 'D') + cnt[m.role], rc: RC[m.role] || RC.D, nm: m.name, job: m.job || '', avg: Math.round(m.avg), ex: Math.round(av(r.map(x => x.ex).filter(v => v != null)) || 0), mc: Math.round(av(r.map(x => x.mc).filter(v => v != null)) || 0), best: m.bestR ? m.bestR.score : Math.round(m.avg) }; });
    return { kind: 'party', zn, day: dayOf(R.list && R.list[0] && R.list[0].start), ymd: ymdOf(R.list && R.list[0] && R.list[0].start), rn: R.one ? 0 : R.n, reel: R.one ? '' : `${R.n}릴`, N,
      chips, prog: A.kills ? 100 : Math.max(2, 100 - best), progR: A.kills ? '클리어' : `보스 HP ${r1(best)}% 남음`,
      sum: L.slice(0, 3), st: (A.mem || []).map(m => stickerOf(A, m)),
      notes: (A.notes || []).map(x => noteOf(x, N, zone)).filter(Boolean).slice(0, 4), rows };
  }
  const HW_GEN = { live: '쓰러진 공격 직전에 경감과 회복을 먼저 챙겨요.', mech: '공략 카드의 처리 순서를 한 번 더 확인하고 들어가요.', mit: '쿨표에 이 공격을 넣고 쓸 경감을 미리 정해 둬요.', rot: '기믹 사이에도 손을 멈추지 않고 이어 가요.' };
  function meModel(S, A, zone, who) {
    const R = A.R, zn = zoneShort(zone || R.zone), FB = window.JamFB;
    if (!seeSc(who)) return null; // 다른 사람 개인 점수 페이지는 안 만듦
    const pts = A.D.map(d => { const p = (d.players || []).find(q => q.name === who); return p ? Object.assign({ n: d.n, kill: !!d.kill, pct: d.pct }, p) : null; }).filter(Boolean);
    if (!pts.length) return null;
    const m = (A.mem || []).find(q => q.name === who), last = pts[pts.length - 1], sc = pts.map(p => p.score), bestP = pts.slice().sort((a, b) => b.score - a.score)[0];
    const avg = Math.round(av(sc)), ex = Math.round(av(pts.map(p => p.ex).filter(v => v != null)) || 0), mc = Math.round(av(pts.map(p => p.mc).filter(v => v != null)) || 0);
    const alive = pts.filter(p => !p.deaths).length, dTot = pts.reduce((a, p) => a + (p.deaths || 0), 0), mist = av(pts.map(p => p.mist || 0));
    // 숙제: 릴 동안 여러 번 나온 것부터 (같으면 최근 것)
    const H = new Map(); pts.forEach((p, i) => ((p.tu && p.tu.top) || []).forEach(h => { const g = H.get(h.key) || H.set(h.key, { key: h.key, cat: h.cat, c: 0 }).get(h.key); g.c++; g.i = i; g.title = h.title; g.how = h.how || g.how; }));
    const hw = [...H.values()].sort((a, b) => b.c - a.c || b.i - a.i).slice(0, 3).map(h => {
      const ab = /^(hit|death):/.test(h.key) ? h.key.slice(h.key.indexOf(':') + 1) : '', card = ab && FB && FB.shareFix ? FB.shareFix(zone, ab) : '';
      return { t: String(h.title || '').replace(/^▶\s*/, '').replace(/^\d+:\d{2}\s+/, ''), c: h.c, of: pts.length, fix: card ? polite(card) : polite(h.how) || HW_GEN[h.cat] || HW_GEN.mech };
    });
    const st = []; if (m) { const aw = ((FB && FB.awardsOf ? FB.awardsOf(A).get(who) : null) || []).filter(a => !AW_SKIP.test(a.t)); aw.forEach(a => st.push({ ic: a.ic, t: a.t, nm: who, d: a.v }));
      if (!st.length) st.push(stickerOf(A, m)); praiseOf(m).slice(st.length ? 0 : 1, 3).forEach(c => { const d = String(c.t).split(' — ')[0].replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '').trim(); if (!st.some(s => s.d.includes(d))) st.push({ ic: c.ic, t: '잘한 점', nm: who, d }); }); }
    const chips = [`📊 릴 평균 ${avg}점 (${gradeOf(avg)})`, `🏅 최고 ${bestP.score}점 · ${bestP.n}트`];
    if (pts.length >= 2) chips.push(`${last.score >= pts[0].score ? '📈' : '📉'} 1트 ${pts[0].score}점 → ${last.n}트 ${last.score}점`);
    return { kind: 'me', zn, who, job: last.job || '', day: dayOf(R.list && R.list[0] && R.list[0].start), ymd: ymdOf(R.list && R.list[0] && R.list[0].start), rn: R.one ? 0 : R.n, reel: R.one ? '' : `${R.n}릴`, N: pts.length,
      chips, line: pts.map(p => ({ n: p.n, v: p.score, kill: p.kill })), avg, ex, mc, alive, dTot, mist, hw, st: st.slice(0, 4) };
  }

  /* ---------- 그리기 ---------- */
  const CSS = `:root{--ink:#221d3d;--sub:#6f6886;--line:#ebe7f3;--pur:#7b4fd6;--S:#7b4fd6;--A:#2e9e55;--B:#3f7fd6;--C:#e58a00;--D:#d6113f}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:#f4f2f9;font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{max-width:860px;margin:0 auto;padding:12px 16px 60px}
.tag{display:inline-flex;align-items:center;justify-content:center;height:26px;padding:.5px 12px 0;border-radius:13px;background:#ffffff26;color:#fff;font-size:12.5px;font-weight:700;line-height:26px}
.hero{background:linear-gradient(135deg,#2a2150,#4b3b8f);color:#fff;border-radius:22px;padding:26px 28px;position:relative;overflow:hidden}
.hero h1{margin:10px 0 4px;font-size:26px;letter-spacing:-.02em}.hero p{margin:0;opacity:.8;font-size:14px}
.hero .meta{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}.hero .meta span{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:1.5px 12px 0;border-radius:14px;background:#ffffff1f;font-size:13px;font-weight:600;line-height:28px}
.hero .prog{margin-top:18px}.hero .bar{height:10px;border-radius:5px;background:#ffffff26;overflow:hidden}.hero .bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd65a,#ff9a3d)}
.hero .pl{display:flex;justify-content:space-between;font-size:12.5px;opacity:.85;margin-top:6px}
.card{background:#fff;border-radius:20px;padding:22px 24px;margin-top:16px;box-shadow:0 1px 0 #e9e4f3}
.card h2{margin:0 0 4px;font-size:18px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.card h2 small{font-size:12.5px;color:var(--sub);font-weight:500}
.sum ol{margin:12px 0 0;padding:0;list-style:none;display:grid;gap:10px}
.sum li{display:flex;gap:12px;align-items:flex-start;font-size:14.5px;line-height:1.55}
.sum li b.n{flex:none;width:26px;height:26px;border-radius:50%;background:#ece6fb;color:var(--pur);display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:26px}
.sum em{font-style:normal;color:var(--pur);font-weight:700}
.stk{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:14px}
.st{border:1px solid var(--line);border-radius:16px;padding:14px 16px;display:flex;gap:12px;align-items:center}
.st .ic{flex:none;width:46px;height:46px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;font-size:24px;line-height:1}
.st .t{font-size:12px;color:var(--sub);font-weight:600}.st .nm{font-size:15.5px;font-weight:800;margin-top:1px}.st .d{font-size:12.5px;color:var(--sub);margin-top:2px;line-height:1.45}
.note{margin-top:12px;display:grid;gap:10px}
.nt{display:flex;gap:14px;align-items:flex-start;padding:14px 16px;border-radius:16px;background:#fbfafd;border:1px solid var(--line)}
.nt .cnt{flex:none;min-width:52px;height:29px;padding:1.5px 10px 0;border-radius:15px;background:#fde8ec;color:var(--D);font-weight:800;font-size:13px;line-height:29px;display:inline-flex;align-items:center;justify-content:center}
.nt .h{font-weight:800;font-size:15px}.nt .w{font-size:13.5px;color:var(--sub);margin-top:3px;line-height:1.55}.nt .fix{margin-top:6px;font-size:13.5px;line-height:1.55}.nt .fix b{color:var(--A)}
.grid{width:100%;border-collapse:collapse;margin-top:12px;font-size:14px}
.grid th{font-size:12px;color:var(--sub);font-weight:600;text-align:center;padding:8px 6px;border-bottom:1px solid var(--line)}.grid th:first-child,.grid td:first-child{text-align:left}
.grid td{padding:10px 6px;border-bottom:1px solid #f3f0f8;text-align:center;font-variant-numeric:tabular-nums}
.sb{display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:26px;border-radius:13px;font-weight:800;font-size:13px;line-height:26px;color:#fff}
.role{display:inline-flex;align-items:center;justify-content:center;width:30px;height:22px;border-radius:7px;font-size:11.5px;font-weight:800;line-height:22px;color:#fff;margin-right:8px;vertical-align:middle;padding-top:1.5px;padding-bottom:0}
.empty{margin:12px 0 0;color:var(--sub);font-size:14px}
.foot{margin-top:18px;text-align:center;color:var(--sub);font-size:12px}
.bar2{position:sticky;top:0;z-index:2;display:flex;justify-content:flex-end;gap:8px;padding:10px 16px;background:#f4f2f9cc;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 16px;border-radius:18px;border:1px solid #ffffffa0;background:#ffffffb3;box-shadow:0 2px 10px #2a215014;font:inherit;font-size:13.5px;font-weight:700;line-height:36px;color:var(--ink);cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);transition:transform .15s,box-shadow .15s}
.btn:hover{transform:translateY(-1px);box-shadow:0 6px 16px #2a215022}.btn.p{background:var(--ink);color:#fff;border-color:var(--ink)}.btn.x{width:36px;padding:0;margin-right:auto}.btn.x svg{width:14px;height:14px;display:block}
.toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);opacity:0;background:#221d3d;color:#fff;font-size:13.5px;font-weight:600;padding:10px 16px;border-radius:12px;transition:.25s;pointer-events:none;max-width:calc(100% - 32px);text-align:center}.toast.on{opacity:1;transform:translate(-50%,0)}
.rlg svg{width:100%;height:auto;display:block;overflow:visible;margin-top:8px}.rlg .gl{stroke:#e6e2ef;stroke-width:1}.rlg svg text{font-family:inherit;font-variant-numeric:tabular-nums}.rlg .gt,.rlg .xt{font-size:11.5px;font-weight:600;fill:#9a93aa}.rlg .ln{fill:none;stroke-width:2.5;stroke-linejoin:round}.rlg .bt{font-size:11px;font-weight:800;opacity:.75}
.rlg .d{fill:#fff;stroke:var(--c);stroke-width:2.5}.rlg .d.k{fill:#ffd65a;stroke:#e0a100}.rlg .vt{font-size:12px;font-weight:700;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}.rlg .vt.best{font-size:13.5px;font-weight:800}
.rep{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:14px}
.rg{border:1px solid var(--line);border-radius:16px;padding:16px;display:flex;align-items:center;gap:14px}
.rg svg{flex:none;width:76px;height:76px}.rg .rv{font-size:20px;font-weight:800;fill:var(--ink)}.rg b{display:block;font-size:15px}.rg small{display:block;color:var(--sub);font-size:12.5px;margin-top:3px;line-height:1.45}
.pg .big{font-size:26px;font-weight:800;line-height:1.1}.pg .big span{font-size:14px;color:var(--sub);font-weight:600}
.hw .nt .cnt{background:#ece6fb;color:var(--pur)}
@media(max-width:600px){.stk,.rep{grid-template-columns:1fr}.hero{padding:22px 20px}.hero h1{font-size:21px}.card{padding:18px 16px}.bar2{padding:8px 10px;gap:6px}.btn{padding:0 12px;font-size:12.5px}.grid{font-size:13px}.grid th,.grid td{padding:8px 3px}.role{margin-right:5px}.nt{gap:10px;padding:12px}}
@media print{.bar2,.toast{display:none!important}body{background:#fff}.wrap{padding:0;max-width:none}.card{box-shadow:none;border:1px solid var(--line)}.hero,.card,.st,.nt,.rg,.grid tr,.sum li{break-inside:avoid;page-break-inside:avoid}.card h2{break-after:avoid;page-break-after:avoid}@page{margin:12mm}}`;

  const stickHtml = L => L.length ? `<div class="stk">${L.map((s, i) => `<div class="st"><span class="ic" style="background:${ICBG[i % ICBG.length]}">${esc(s.ic)}</span><div><div class="t">${esc(s.t)}</div><div class="nm">${esc(s.nm)}</div><div class="d">${esc(s.d)}</div></div></div>`).join('')}</div>` : '<p class="empty">여러 트라이에 함께한 기록이 아직 부족해요.</p>';
  const noteHtml = (L, cls) => `<div class="note${cls ? ' ' + cls : ''}">${L.map(n => `<div class="nt"><span class="cnt">${esc(n.cnt)}</span><div><div class="h">${esc(n.h)}</div>${n.w ? `<div class="w">${esc(n.w)}</div>` : ''}${n.fix ? `<div class="fix"><b>이렇게 해요</b> · ${esc(n.fix)}</div>` : ''}</div></div>`).join('')}</div>`;
  function heroHtml(M, tag, title, sub) {
    return `<div class="hero"><span class="tag">${esc(tag)}</span><h1>${esc(title)}</h1><p>${esc(sub)}</p>
<div class="meta">${M.chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>${M.prog != null ? `<div class="prog"><div class="bar"><i style="width:${M.prog}%"></i></div><div class="pl"><span>진도</span><span>${esc(M.progR)}</span></div></div>` : ''}</div>`;
  }
  function lineSvg(L) {
    const vs = L.map(p => p.v), lo = Math.max(0, Math.min(50, Math.floor((Math.min(...vs) - 5) / 10) * 10));
    const W = 760, H = 168, X0 = 34, X1 = W - 30, XA = X0 + 26, XB = X1 - 16, Y = v => 26 + (100 - v) / (100 - lo) * (H - 54), x = i => L.length === 1 ? (XA + XB) / 2 : XA + (XB - XA) * i / (L.length - 1);
    const band = [['S', 90, 100], ['A', 80, 90], ['B', 65, 80], ['C', 50, 65], ['D', 0, 50]].filter(b => b[2] > lo).map(([g, a, b]) => { const y0 = Y(b), y1 = Y(Math.max(a, lo)); return `<rect x="${X0}" y="${y0}" width="${X1 - X0}" height="${y1 - y0}" fill="${GC[g]}" opacity=".07"/><text x="${X1 + 8}" y="${(y0 + y1) / 2 + 4}" class="bt" fill="${GC[g]}">${g}</text>`; }).join('');
    const stops = [[100, 'S'], [90, 'S'], [89.9, 'A'], [80, 'A'], [79.9, 'B'], [65, 'B'], [64.9, 'C'], [50, 'C'], [49.9, 'D'], [0, 'D']].filter(q => q[0] >= lo || q[0] === 0).map(([v, g]) => `<stop offset="${Math.max(0, Math.min(1, (Y(Math.max(v, lo)) - Y(100)) / (Y(lo) - Y(100))))}" stop-color="${GC[g]}"/>`).join('');
    const grid = Array.from({ length: (100 - lo) / 10 + 1 }, (_, k) => lo + k * 10).filter((g, k, a) => a.length <= 6 || k % 2 === 0 || g === 100).map(g => `<line x1="${X0}" x2="${X1}" y1="${Y(g)}" y2="${Y(g)}" class="gl"/><text x="${X0 - 8}" y="${Y(g) + 4}" text-anchor="end" class="gt">${g}</text>`).join('');
    const best = Math.max(...vs), step = L.length > 16 ? Math.ceil(L.length / 12) : 1;
    const dots = L.map((p, i) => `<circle cx="${x(i)}" cy="${Y(p.v)}" r="5.5" class="d${p.kill ? ' k' : ''}" style="--c:${GC[gradeOf(p.v)]}"/>${L.length <= 20 || p.v === best || i % step === 0 ? `<text x="${x(i)}" y="${Y(p.v) - 11}" text-anchor="middle" class="vt${p.v === best ? ' best' : ''}" fill="${GC[gradeOf(p.v)]}">${p.v}</text>` : ''}${i % step === 0 || i === L.length - 1 ? `<text x="${x(i)}" y="${H - 2}" text-anchor="middle" class="xt">${p.n}트</text>` : ''}`).join('');
    return `<svg viewBox="0 0 ${W} ${H + 6}" role="img" aria-label="트라이별 점수"><defs><linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${Y(100)}" y2="${Y(lo)}">${stops}</linearGradient></defs>${band}${grid}<polyline points="${L.map((p, i) => x(i) + ',' + Y(p.v)).join(' ')}" class="ln" stroke="url(#lg)"/>${dots}</svg>`;
  }
  const ring = (v, c) => { const r = 32, C = 2 * Math.PI * r, f = Math.max(0, Math.min(100, v)) / 100; return `<svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="${r}" fill="none" stroke="#efecf6" stroke-width="8"/><circle cx="38" cy="38" r="${r}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 38 38)"/><text x="38" y="38" text-anchor="middle" dominant-baseline="central" class="rv">${v}</text></svg>`; };
  function bodyHtml(M) {
    if (M.kind === 'party') {
      return heroHtml(M, '파티 피드백', M.zn, [M.day, M.reel, `${M.N}트라이`].filter(Boolean).join(' · '))
        + `<div class="card sum"><h2>오늘의 3줄 요약</h2><ol>${M.sum.map((t, i) => `<li><b class="n">${i + 1}</b><span>${t}</span></li>`).join('')}</ol></div>`
        + `<div class="card"><h2>🌟 칭찬스티커 <small>이번 릴에서 잘한 점</small></h2>${stickHtml(M.st)}</div>`
        + `<div class="card"><h2>📝 오답노트 <small>파티가 여러 번 놓친 기믹 · 이름 없이</small></h2>${M.notes.length ? noteHtml(M.notes) : '<p class="empty">이 릴에서는 파티 전체가 반복해서 놓친 기믹이 없어요.</p>'}</div>`
        + `<div class="card"><h2>파티원 점수 <small>릴 평균 · 실행 / 기믹</small></h2>${M.rows.length ? `<table class="grid"><tr><th>파티원</th><th>릴 평균</th><th>실행</th><th>기믹</th><th>최고</th></tr>${M.rows.map(r => `<tr><td><span class="role" style="background:${r.rc}">${esc(r.role)}</span>${esc(r.nm)}</td><td><span class="sb" style="background:var(--${gradeOf(r.avg)})">${r.avg}</span></td><td>${r.ex}</td><td>${r.mc}</td><td>${r.best}</td></tr>`).join('')}</table>` : '<p class="empty">여러 트라이에 함께한 기록이 아직 부족해요.</p>'}</div>`;
    }
    return heroHtml(M, '개인 피드백', `${M.who}${M.job ? ' · ' + M.job : ''}`, [M.zn, M.day, M.reel, `${M.N}트라이`].filter(Boolean).join(' · '))
      + (M.line.length >= 2 ? `<div class="card rlg"><h2>이 릴 점수 흐름 <small>트라이마다 · 색은 등급(S·A·B·C·D) · 노란 점은 클리어</small></h2>${lineSvg(M.line)}</div>` : '')
      + `<div class="card"><h2>성적표 <small>릴 평균 · 점수 = 실행 60% + 기믹 40%</small></h2><div class="rep">
<div class="rg">${ring(M.ex, '#4b3bd6')}<div><b>실행</b><small>딜사이클 · 쿨 관리 · 시너지처럼 손으로 하는 부분</small></div></div>
<div class="rg">${ring(M.mc, '#e0782f')}<div><b>기믹</b><small>피할 공격을 피하고 맡은 기믹을 처리한 정도</small></div></div>
<div class="rg pg"><div><div class="big">${M.alive}<span> / ${M.N}트 생존</span></div><small>사망 ${M.dTot}번 · 피할 기믹 피격 트라이당 ${r1(M.mist)}번</small></div></div></div></div>`
      + `<div class="card"><h2>📝 숙제 TOP 3 <small>이 릴에서 자주 나온 순서</small></h2>${M.hw.length ? noteHtml(M.hw.map(h => ({ cnt: `${h.c} / ${h.of}트`, h: h.t, w: '', fix: h.fix })), 'hw') : '<p class="empty">이 릴에서는 따로 고칠 숙제가 없어요.</p>'}</div>`
      + (M.st.length ? `<div class="card"><h2>🌟 칭찬스티커 <small>이번 릴에서 잘한 점</small></h2>${stickHtml(M.st)}</div>` : '');
  }
  // 완성 페이지 한 장 (저장 파일도 같은 것 · 바깥 스크립트 없음)
  function pageHtml(M, o) {
    o = o || {};
    const title = M.kind === 'party' ? `파티 피드백 · ${M.zn}` : `개인 피드백 · ${M.who}`;
    const btns = `${o.close ? '<button type="button" class="btn x" data-a="close" title="닫기 (Esc)" data-jsm="닫기" aria-label="닫기"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2L12 12M12 2L2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' : ''}${o.link ? '<button type="button" class="btn" data-a="copy" title="이 피드백으로 바로 가는 링크를 복사해요 · 여는 사람도 공격대 비밀번호가 필요해요" data-jsm="링크 복사">🔗 링크 복사</button>' : ''}${o.save ? '<button type="button" class="btn" data-a="save" title="이 페이지를 HTML 파일 하나로 저장해요" data-jsm="HTML 저장">⬇ HTML 저장</button>' : ''}<button type="button" class="btn p" data-a="print" title="인쇄 창에서 「PDF로 저장」을 고르면 PDF가 돼요" data-jsm="PDF로 저장">🖨 PDF로 저장</button>`;
    const js = `(function(){var L=${JSON.stringify(o.link || '').replace(/</g, '\\u003c')};function t(m){var e=document.querySelector('.toast');e.textContent=m;e.classList.add('on');clearTimeout(t.k);t.k=setTimeout(function(){e.classList.remove('on')},2600)}
function cp(s){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(s);return new Promise(function(ok,no){var a=document.createElement('textarea');a.value=s;document.body.appendChild(a);a.select();try{document.execCommand('copy')?ok():no()}catch(e){no(e)}a.remove()})}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;var k=b.getAttribute('data-a');var P=null;try{P=parent!==window&&parent.JamShare?parent.JamShare:null}catch(x){}
if(k==='print'){window.print();return}if(k==='copy'){cp(L).then(function(){t('링크를 복사했어요 · 여는 사람도 공격대 비밀번호가 필요해요')},function(){t('복사하지 못했어요 · 주소: '+L)});return}if(P)P._act(k)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){try{if(parent!==window&&parent.JamShare)parent.JamShare._act('close')}catch(x){}}})})();`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.css">
<style>${CSS}</style></head><body><div class="bar2">${btns}</div><div class="wrap">${bodyHtml(M)}
<div class="foot">레이드 백과 · 공격대 피드백 · 이 페이지는 공유용으로 만든 요약이에요${o.made ? ' · ' + esc(o.made) : ''}</div></div><div class="toast" role="status"></div><script>${js}<\/script></body></html>`;
  }

  /* ---------- 열기 ---------- */
  let ov = null, cur = null;
  function linkOf(S, F, who) {
    const P = S.opt && S.opt.pick, L = ((P && P.R) || []).flatMap(g => g.list || []).concat((F && F.R && F.R.list) || []);
    const it = L.find(x => String(x.id) === String(S.code) && x.m) || L.find(x => String(x.id) === String(S.code)) || {};
    const id = it.id || S.code; if (!id) return '';
    return location.origin + location.pathname + '#fb=' + [id, it.m || ''].concat(who ? [who] : []).map(v => encodeURIComponent(String(v))).join('~');
  }
  function close() { if (!ov) return; document.removeEventListener('keydown', onKey, true); const o = ov; ov = null; cur = null; o.classList.remove('on'); setTimeout(() => o.remove(), 250); }
  const onKey = e => { if (e.key === 'Escape' && ov) { e.preventDefault(); e.stopPropagation(); close(); } };
  function shell(msg) {
    if (!document.getElementById('jshare-css')) { const st = document.createElement('style'); st.id = 'jshare-css';
      st.textContent = '.jshare{position:fixed;inset:0;z-index:2147482000;background:#f4f2f9;opacity:0;transition:opacity .25s}.jshare.on{opacity:1}.jshare iframe{border:0;width:100%;height:100%;display:block}.jshare .ld{position:absolute;inset:0;display:grid;place-items:center;font:600 15px "Pretendard Variable",Pretendard,system-ui,sans-serif;color:#6f6886}';
      document.head.appendChild(st); }
    if (ov) ov.remove();
    ov = document.createElement('div'); ov.className = 'jshare'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '피드백 공유');
    ov.innerHTML = `<div class="ld">${esc(msg)}</div>`;
    (document.querySelector('dialog[open]') || document.body).appendChild(ov); requestAnimationFrame(() => ov && ov.classList.add('on'));
    document.addEventListener('keydown', onKey, true);
  }
  function show(M, link) {
    if (!ov) return; cur = { M, link };
    const f = document.createElement('iframe'); f.title = '피드백 공유 페이지'; f.allow = 'clipboard-write';
    f.srcdoc = pageHtml(M, { close: 1, link, save: 1 });
    ov.innerHTML = ''; ov.appendChild(f);
    f.addEventListener('load', () => { try { f.contentWindow.focus(); } catch (e) {} });
  }
  function save() {
    if (!cur) return; const M = cur.M;
    const html = pageHtml(M, { link: cur.link, made: new Date().toLocaleDateString('ko-KR') + ' 저장' });
    // 파일 이름은 영문·숫자만 (한글 이름은 브라우저에 따라 「download」로 바뀌어 확장자가 빠지는 일이 있음)
    const nm = ['feedback', M.kind === 'party' ? 'party' : 'personal', M.ymd, M.rn ? 'reel' + M.rn : ''].filter(Boolean).join('-');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })); a.download = nm + '.html';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  async function open(S, api, kind) {
    const FB = window.JamFB; if (!FB || !FB._load) return;
    const who = kind === 'me' ? ((S.players || []).find(p => p.id === S.target) || {}).name : null;
    shell(kind === 'me' ? `${who || ''} 님의 릴 기록을 모으는 중이에요…` : '이 릴의 트라이를 모으는 중이에요…');
    let F; try { F = await FB._load(S, api); } catch (e) { F = null; }
    if (!ov) return;
    const A = F && F.A, zone = api && api.zoneOf ? api.zoneOf(S) : '';
    const M = A && A.N ? (kind === 'me' ? meModel(S, A, zone, who) : partyModel(S, A, zone)) : null;
    if (!M) { ov.innerHTML = `<div class="ld"><div style="text-align:center">트라이 기록을 읽지 못해서 공유 페이지를 만들 수 없어요.<br><button type="button" style="margin-top:14px;height:36px;padding:0 16px;border-radius:18px;border:1px solid #ddd;background:#fff;font:inherit;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;line-height:1">닫기</button></div></div>`; ov.querySelector('button').addEventListener('click', close); return; }
    show(M, linkOf(S, F, who));
  }

  /* ---------- 받은 링크로 들어왔을 때: 비밀번호가 풀리면 그 릴 피드백(또는 그 사람 코칭)으로 ---------- */
  function route() {
    const m = String(location.hash || '').match(/^#fb=([^~]+)~([^~]*)(?:~(.+))?$/); if (!m) return;
    const id = decodeURIComponent(m[1]), mo = decodeURIComponent(m[2]), who = m[3] ? decodeURIComponent(m[3]) : null;
    let n = 0;
    const ready = () => !document.querySelector('.jgate') && ((window.JamAdmin && window.JamAdmin.on) || (window.JamVisitor && window.JamVisitor.has && window.JamVisitor.has()) || (window.JamAuth && window.JamAuth.active && window.JamAuth.ready && window.JamAuth.can('review.squad') !== 'h'));
    const tick = async () => {
      if (!ready()) { if (++n < 600) setTimeout(tick, 500); return; } // 비밀번호를 넣을 때까지 기다림 (넣으면 새로고침돼서 다시 여기로)
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
      try { if (window.JamHub && window.JamHub.go) window.JamHub.go('review'); else if (window.JamReview) window.JamReview.open('logs'); } catch (e) {}
      let k = 0; while (!document.querySelector('.rv-bd') && k++ < 40) await new Promise(r => setTimeout(r, 250));
      const bd = document.querySelector('.rv-bd'), L = window.JamLive; if (!bd || !L || !L.openIn) return;
      if (L.openTry) L.openTry(bd, id, mo || null, who, who ? 'coach' : 'fb'); else L.openIn(bd, id, mo || null, who, who ? 'coach' : 'fb');
    };
    setTimeout(tick, 800);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', route); else route();

  window.JamShare = { open, close, _act: k => { if (k === 'close') close(); else if (k === 'save') save(); }, _page: pageHtml, _model: { party: partyModel, me: meModel } };
})();
