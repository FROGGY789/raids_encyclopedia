/* book-macro.js — 🧾 매크로: 한 문장으로 만들고 100칸 책에 꽂기 (직업 → 매크로)
 *   직업별 = 전 직업을 한 화면에 (직업마다 한 줄 · 그림을 누르면 그 자리에서 펼쳐짐 · 글은 data/macro/jobs.json) · 책은 오른쪽 아래 단추
 *   나머지 묶음(제작 · 쓸데없는 · 마물런 · 마물 전파 · 전장) = 문장에서 밑줄 친 말을 눌러 바꾸면 매크로가 바로 나옴
 *   예전 직업별 틀(raise · ground · over …)은 화면에는 없지만, 책에 꽂아 둔 칸을 복사하고 다시 여는 데 쓰니 지우지 말 것 (ST.old)
 *   제작 = 내 능력치로 만들 수 있는 가장 좋은 차례를 계산 (macro-craft.js 를 따로 도는 일꾼으로 돌림 · 그 묶음을 열 때만 받음)
 *
 * 데이터: data/macro/base.json (기술 · 감정 표현 · 처음 열 때) · data/macro/jobs.json (직업별 매크로 · 처음 열 때 · tools/macro/check.py 로 검사) · data/macro/r-N.json (제작 종류별 레시피 · 고를 때만) · 그림 assets/macro/ — 모두 tools/macro/build.py 가 한섭 게임 데이터로 만듦
 *   ※ 감정 표현은 base.json 의 순서 번호로 저장되니 EM 목록은 뒤에만 더할 것
 *
 * ── 붙이는 법 ── window.JamBookMacro.mount(el, { toast }) · unmount()   (gear.js 가 처음 누를 때 받아 부름 · 권한 gear.macro)
 *   바로 가기: window.JamOpenAt = { k: 'gear', tab: 'macro', job: 'DRK' } + 'jam:openat' → 그 직업 줄로
 *
 * 저장: 로그인 + 권한 book.sync = 계정(/api/macro · 본인 것만) · 아니면 이 브라우저('jamkeon.macro')
 *   계정 것도 이 브라우저에 한 벌 둠('jamkeon.macro.u<번호>') → 못 보낸 것은 다음에 다시 보내고, 다른 기기 것과 다르면 빈 칸에 합침 (한쪽을 말없이 버리지 않음)
 *   'jamkeon.macro.ui' = 보던 묶음 · 내 제작 능력치
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const KEY = 'jamkeon.macro', UKEY = 'jamkeon.macro.ui';
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const getJ = f => fetch('./data/macro/' + f + '?v=' + VER).then(r => { if (!r.ok) throw new Error('자료를 못 받았어요 (' + r.status + ')'); return r.json(); });
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; };

  /* ---------- 저장 ---------- */
  const AU = () => window.JamAuth, uid = () => { const a = AU(), u = a && a.active && a.ready && a.user; return u && a.macroGet && a.can('book.sync') === 'w' ? String(u.id) : ''; };
  const BK = { b: [{}, {}], acc: false, full: false, id: '', t: 0, d: 0 }; let BT = 0, BP = null, BN = null, BA = 0;
  const okB = b => [0, 1].map(i => { const o = {}, s = b && b[i]; if (s && typeof s === 'object') for (const k of Object.keys(s)) if (/^\d{1,2}$/.test(k) && s[k] && typeof s[k] === 'object' && s[k].k) o[+k] = s[k]; return o; });
  const lk = () => BK.id ? KEY + '.u' + BK.id : KEY, cnt = b => b.reduce((n, x) => n + Object.keys(x).length, 0);
  const local = () => { BK.full = !wr(lk(), BK.id ? { v: 1, b: BK.b, t: BK.t, d: BK.d } : { v: 1, b: BK.b }); };
  // 없는 것만 더하기: 같은 칸이 비었으면 그 칸 · 아니면 빈 칸 → 못 넣은 것은 돌려줌
  function mix(into, from) { const left = [{}, {}]; let n = 0; [0, 1].forEach(k => { const a = into[k], has = new Set(Object.values(a).map(x => JSON.stringify(x))); Object.keys(from[k]).forEach(i => { const c = from[k][i], j = JSON.stringify(c); if (has.has(j)) return; let at = a[i] ? -1 : +i; if (at < 0) for (let q = 0; q < 100; q++) if (!a[q]) { at = q; break; } if (at < 0) { left[k][i] = c; return; } a[at] = c; has.add(j); n++; }); }); return { left, n }; }
  function BKsave() { if (BK.id) BK.d = 1; local(); if (BN) BN(); if (BK.id) { clearTimeout(BT); BT = setTimeout(push, 700); } }
  async function push() {
    if (!BK.id || !BK.d || !BK.acc) return; if (BP) { BA = 1; return; } const id = BK.id, sent = JSON.stringify(BK.b);
    try { BP = AU().macroSave({ b: BK.b, s: BK.t }); const r = await BP; if (BK.id !== id) return;
      if (r.x) { const mine = BK.b; BK.b = okB(r.b); mix(BK.b, mine); BK.t = r.t || 0; BK.d = 1; local(); if (BN) BN(); BA = 1; }
      else { BK.t = r.t || 0; if (JSON.stringify(BK.b) === sent) BK.d = 0; else BA = 1; local(); }
    } catch (e) { if (BK.id === id && (e.status === 404 || e.status === 403)) { BK.acc = false; if (BN) BN(); } }
    finally { BP = null; if (BA) { BA = 0; clearTimeout(BT); BT = setTimeout(push, 300); } }
  }
  function BKload(cb, say) {
    BN = cb; const id = uid(); BK.id = id; const l = rd(lk(), {}); BK.b = okB(l.b); BK.t = l.t || 0; BK.d = l.d ? 1 : 0; BK.acc = !!id; BK.full = false; if (!id) { cb(); return; } cb();
    AU().macroGet().then(r => {
      if (BK.id !== id) return; const far = okB(r.b), t = r.t || 0, now = BK.b;
      if (BK.d && BK.t !== t) { BK.b = far; mix(BK.b, now); } else if (!BK.d) BK.b = far; BK.t = t;
      const g = okB(rd(KEY, {}).b); if (cnt(g)) { const m = mix(BK.b, g); if (m.n) { BK.d = 1; if (say) say(`이 브라우저에 있던 매크로 ${m.n}개를 계정에 넣었습니다`); } local(); if (!BK.full) wr(KEY, { v: 1, b: m.left }); } else local();
      cb(); if (BK.d) push();
    }, e => { if (BK.id !== id) return; if (e.status === 404 || e.status === 403) { BK.id = ''; const g = okB(rd(KEY, {}).b), mine = BK.b; BK.acc = false; BK.b = g; if (cnt(mine)) mix(BK.b, mine); } cb(); });
  }

  /* ---------- 틀 (자료를 받은 뒤 한 번만) ---------- */
  function app(D) {
  const $ = (s, e) => (e || root || document).querySelector(s), $$ = (s, e) => [...(e || root || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = n => './assets/macro/' + n + '.webp', JI = c => './assets/jobs/' + c + '.png';
const SK = i => D.SK[i][0], SI = i => D.SK[i][1], num = n => Number(n).toLocaleString('ko-KR');
const JOB = c => { const j = D.JOBS.find(x => x[0] === c); return { c, n: j[1], role: j[2], raise: j[3], ground: j[4], over: j[5], guard: j[6], call: j[7] }; };
// 조사: 받침 있으면 앞, 없으면 뒤
const jo = (w, a, b) => { const m = String(w).replace(/[^가-힣0-9A-Za-z]+$/, ''), c = m.charCodeAt(m.length - 1); let f; if (c >= 0xac00 && c <= 0xd7a3) { f = (c - 0xac00) % 28; if (a === '으로' && f === 8) f = 0; } else f = /[013678lmnrLMNR]$/.test(m) ? 1 : 0; return f ? a : b; };

const GR = [['job', '직업별', '#4c4190', '#b3a2ff'], ['craft', '제작', '#9a6332', '#e6b07c'], ['fun', '쓸데없는', '#b9557a', '#f29bbb'], ['train', '마물런', '#2c7864', '#7fd6bd'], ['spread', '마물 전파', '#3568a8', '#8fbcf2'], ['pvp', '전장', '#8c3f45', '#f0999f']];
const CH = [['/파', '파티', '#7fd3ff'], ['/연', '연합 파티', '#ffb067'], ['/말', '주변(말하기)', '#f4f2ff'], ['/떠', '넓게(떠들기)', '#ffe97a'], ['/외', '지역 전체(외치기)', '#ffb39c'], ['/자', '자유부대', '#9fe8d0'], ['/링1', '링크셸 1', '#c9f08a'], ['/서초링1', '서버 초월 링크셸 1', '#c9f08a'], ['/서초링2', '서버 초월 링크셸 2', '#c9f08a'], ['/혼', '나에게만', '#c9c5dd']];
const chs = (...k) => k.map(x => CH.find(c => c[0] === x)).map(c => [c[0], c[1]]);
const TG = { '<t>': '지금 대상', '<tt>': '대상이 보는 적', '<me>': '내 발밑', '<mo>': '커서를 올린 사람', '<f>': '주시 대상', '<2>': '2번 파티원', '<3>': '3번 파티원', '지면조준끄기': '커서가 있는 자리' };
const tgs = (o, ...k) => k.map(x => [x, (o || {})[x] || TG[x]]);
const SV = ['카벙클', '초코보', '모그리', '톤베리', '펜리르'].map(x => [x, x]);
const SVI = { 카벙클: ['/아이콘 "공격1" 표식', 61201], 초코보: ['/아이콘 "공격2" 표식', 61202], 모그리: ['/아이콘 "공격3" 표식', 61203], 톤베리: ['/아이콘 "지면 표식 A" 지면표식', 61241], 펜리르: ['/아이콘 "지면 표식 B" 지면표식', 61242] };
const INST = [['', '인스턴스 없음'], ['인스1', '인스턴스 1'], ['인스2', '인스턴스 2'], ['인스3', '인스턴스 3']];
const SE = [['', '소리 없음'], ...Array.from({ length: 16 }, (_, i) => [String(i + 1), '소리 ' + (i + 1)])];
const se = n => n ? ` <se.${n}>` : '', q = s => `"${s}"`;
const sk = a => a.map(i => [i, SK(i), SI(i)]);
const EM = D.EM.map((e, i) => [i, e[0], e[3]]), EMI = n => D.EM.findIndex(e => e[0] === n);
const GOFF = '지면조준끄기';
// 글자 그림 밑그림 (11칸 × 7줄)
const ART = { heart: ['..##...##..', '.####.####.', '.#########.', '.#########.', '..#######..', '....###....', '.....#.....'], smile: ['...#####...', '..#.....#..', '.#..#.#..#.', '.#.......#.', '.#.#...#.#.', '..#.###.#..', '...#####...'], cat: ['..#.....#..', '..##...##..', '..#######..', '..#.###.#..', '..#######..', '..##.#.##..', '...#####...'], note: ['.....####..', '.....#..#..', '.....#..#..', '.....#..#..', '...###.###.', '..####.###.', '...##...#..'] };

/* ---- 매크로 틀 ----
 * k 열쇠 · g 묶음 · n 이름 · d 한 줄 설명 · on(job) 이 직업에 있는지 · f(v) 고를 것 · say(v) 문장 · mk(v) 결과 { t 제목, i 아이콘, h 머리 줄, b 내용 줄 } · tip 알아 둘 것 */
const F = (k, l, o, x) => ({ k, l, o, ...(x || {}) });
const K = [
  { k: 'raise', g: 'job', n: '부활 알리기', d: '누구를 일으키는지 파티에 알려 겹치지 않게 합니다.', on: j => j.raise,
    f: v => [F('sw', '신속한 마법', [['1', '먼저 쓰고'], ['', '쓰지 않고']]), F('ch', '알릴 곳', chs('/파', '/연', '/말')), F('tx', '할 말', null, { t: 'text', def: '<t> 님을 일으키겠습니다.' }), F('se', '소리', SE, { t: 'se', def: '2' })],
    say: v => ['저는 ', 'job', '입니다. 신속한 마법을 ', 'sw', ` ${SK(v.J.raise)}${jo(SK(v.J.raise), '을', '를')} 씁니다. 그리고 `, 'ch', '에 「', 'tx', '」라고 말합니다.'],
    mk: v => ({ t: SK(v.J.raise), i: SI(v.J.raise), h: [`/아이콘 ${q(SK(v.J.raise))}`, '/매크로오류 끄기'], b: [...(v.sw ? [`/시전 "신속한 마법" <wait.1>`] : []), `/시전 ${q(SK(v.J.raise))} <t>`, `${v.ch} ${v.tx}${se(v.se)}`] }), tip: '누를 때마다 말도 나갑니다. 한 번만 눌러 주세요.' },
  { k: 'ground', g: 'job', n: '바닥 기술 바로 쓰기', d: '바닥을 다시 누르지 않고 정한 자리에 바로 씁니다.', on: j => j.ground.length,
    f: v => [F('s', '기술', sk(v.J.ground), { t: 'skill' }), F('w', '자리', v.s == 3573 ? tgs(0, '<me>', GOFF) : v.s == 2262 ? tgs(0, '<t>', '<mo>', '<f>', GOFF) : tgs(0, '<me>', '<t>', '<tt>', '<f>', '<mo>', GOFF))],
    say: v => ['저는 ', 'job', '입니다. ', 's', jo(SK(v.s), '을', '를') + ' ', 'w', v.w === GOFF ? '에 바로 쓰겠습니다.' : v.w === '<me>' ? '에 바로 쓰겠습니다.' : ' 자리에 바로 쓰겠습니다.'],
    mk: v => ({ t: SK(v.s), i: SI(v.s), h: [`/아이콘 ${q(SK(v.s))}`, '/매크로오류 끄기'], b: [`/시전 ${q(SK(v.s))} ${v.w}`, ...(v.w === '<tt>' ? [`/시전 ${q(SK(v.s))} <t>`] : []), ...(!['<me>', GOFF].includes(v.w) && v.s != 2262 ? [`/시전 ${q(SK(v.s))} <me>`] : [])] }), tip: '커서 자리에 바로 쓰는 것은 캐릭터 설정의 「지면 조준 모드를 스킵하고 기술 실행」으로도 됩니다.' },
  { k: 'over', g: 'job', n: '커서 올린 사람에게', d: '대상을 바꾸지 않고, 커서를 올린 사람에게 씁니다.', on: j => j.over.length,
    f: v => [F('s', '기술', sk(v.J.over), { t: 'skill' }), F('n', '커서가 비면', [['<t>', '지금 대상에게'], ['<me>', '나에게'], ['', '쓰지 않기']])],
    say: v => ['저는 ', 'job', '입니다. 커서를 올린 사람에게 ', 's', jo(SK(v.s), '을', '를') + ' 씁니다. 커서가 비어 있으면 ', 'n', v.n ? ' 씁니다.' : '로 합니다.'],
    mk: v => ({ t: SK(v.s), i: SI(v.s), h: [`/아이콘 ${q(SK(v.s))}`, '/매크로오류 끄기'], b: ['<mo>', ...(v.n ? [v.n] : [])].map(x => `/시전 ${q(SK(v.s))} ${x}`) }), tip: '매크로는 미리 눌러 두기가 되지 않아 조금 늦게 나갑니다. 공격 기술은 넣지 않는 편이 좋습니다.' },
  { k: 'guard', g: 'job', n: '지켜 줄 사람 정하기', d: '대상을 적에게 둔 채로 정해 둔 사람을 지킵니다.', on: j => j.guard.length,
    f: v => [F('s', '기술', sk(v.J.guard), { t: 'skill' }), F('w', '지킬 사람', tgs({ '<tt>': '적이 보는 사람' }, '<tt>', '<f>', '<2>', '<mo>'))],
    say: v => ['저는 ', 'job', '입니다. ', 's', jo(SK(v.s), '을', '를') + ' ', 'w', '에게 쓰겠습니다.'],
    mk: v => ({ t: SK(v.s), i: SI(v.s), h: [`/아이콘 ${q(SK(v.s))}`, '/매크로오류 끄기'], b: [`/시전 ${q(SK(v.s))} ${v.w}`, ...(v.s == 25758 || v.s == 7393 ? [`/시전 ${q(SK(v.s))} <me>`] : [])] }), tip: '주시 대상은 「/주시대상 <t>」로 미리 정해 둡니다.' },
  { k: 'swap', g: 'job', n: '도발 · 기피 교대', d: '탱커끼리 교대할 때 씁니다.', on: j => j.role === '방어',
    f: v => [F('m', '내 역할', [['7533', '받는 쪽', SI(7533)], ['7537', '넘기는 쪽', SI(7537)]]), F('ch', '알릴 곳', chs('/파', '/혼')), F('tx', '할 말', null, { t: 'text', def: v.m === '7537' ? '적개심을 넘겼습니다.' : '제가 받겠습니다.' })],
    say: v => ['저는 ', 'job', '입니다. 교대할 때 ', 'm', '입니다. ', 'ch', '에 「', 'tx', '」라고 말합니다.'],
    mk: v => ({ t: v.m === '7537' ? '기피' : '도발', i: SI(v.m), h: [`/아이콘 ${q(SK(v.m))}`, '/매크로오류 끄기'], b: [`/시전 ${q(SK(v.m))} ${v.m === '7537' ? '<2>' : '<t>'}`, `${v.ch} ${v.tx}`] }), tip: '넘기는 쪽은 2번 파티원에게 씁니다. 파티 목록 차례를 확인해 주세요.' },
  { k: 'call', g: 'job', n: '기술 알리기', d: '쓰면서 알리거나, 남은 시간만 알립니다.', on: j => j.call.length,
    f: v => [F('s', '기술', sk(v.J.call), { t: 'skill' }), F('m', '알릴 것', [['use', '쓰면서 알리기'], ['left', '남은 시간만 알리기']]), F('ch', '알릴 곳', chs('/파', '/연', '/혼')), F('se', '소리', SE, { t: 'se' })],
    say: v => ['저는 ', 'job', '입니다. ', 's', jo(SK(v.s), '을', '를') + ' ', 'm', '로 하고, ', 'ch', '에 말합니다.'],
    mk: v => ({ t: SK(v.s) + (v.m === 'left' ? ' 시간' : ''), i: SI(v.s), h: [`/아이콘 ${q(SK(v.s))}`, ...(v.m === 'use' ? ['/매크로오류 끄기'] : [])], b: v.m === 'use' ? [`/시전 ${q(SK(v.s))}${[7549, 7560, 36957, 7436, 2887].includes(+v.s) ? ' <t>' : ''}`, `${v.ch} ${SK(v.s)}${jo(SK(v.s), '을', '를')} 썼습니다.${se(v.se)}`] : [`${v.ch} ${SK(v.s)} 남은 시간 <recast.${SK(v.s)}>${se(v.se)}`] }), tip: '파티 전체 알림은 꼭 필요한 것만 남겨 주세요.' },
  { k: 'assist', g: 'job', n: '같은 적 바라보기', d: '파티원이 보고 있는 적을 나도 대상으로 잡습니다.', on: () => 1,
    f: v => [F('w', '따라 볼 사람', tgs({ '<t>': '지금 고른 파티원' }, '<2>', '<3>', '<f>', '<t>'))],
    say: v => ['저는 ', 'job', '입니다. ', 'w', jo(TG[v.w], '이', '가') + ' 보고 있는 적을 저도 바라보겠습니다.'],
    mk: v => ({ t: '같은 적 보기', i: 61201, h: [`/아이콘 "공격1" 표식`], b: [`/지원대상 ${v.w}`, '/대상보기'] }), tip: '공격 기술까지 넣으면 직접 누를 때보다 늦습니다. 대상만 잡고 기술은 단축바에서 눌러 주세요.' },
  { k: 'start', g: 'job', n: '시작 알리기', d: '준비를 확인하고 초읽기를 켭니다.', on: () => 1,
    f: v => [F('n', '초읽기', [['10', '10초'], ['15', '15초'], ['20', '20초']], { def: '15' }), F('tx', '할 말', null, { t: 'text', def: '곧 시작하겠습니다. 잘 부탁드립니다.' }), F('fo', '적을 주시 대상으로', [['1', '함께 잡기'], ['', '잡지 않기']])],
    say: v => ['파티에 「', 'tx', '」라고 말한 뒤 ', 'n', ' 초읽기를 켭니다. 지금 고른 적은 주시 대상으로 ', 'fo', '로 합니다.'],
    mk: v => ({ t: '시작 알리기', i: 61241, h: [`/아이콘 "지면 표식 A" 지면표식`], b: [...(v.fo ? ['/주시대상 <t>'] : []), `/파 ${v.tx}`, `/초읽기 ${v.n}`] }) },
  { k: 'make', g: 'craft', n: '제작 매크로', d: '내 능력치로 만들 수 있는 가장 좋은 차례를 찾습니다.', on: () => 1, craft: 1, f: () => [], say: () => [], mk: () => ({ t: '', b: [] }), tip: '상태가 「보통」일 때를 기준으로 계산합니다. 음식 · 약을 쓰면 올라간 수치를 적어 주세요.' },
  { k: 'hello', g: 'fun', n: '인사 묶음', d: '감정 표현과 인사말을 한 번에 합니다.', on: () => 1,
    f: v => [F('w', '언제', [['hi', '만났을 때'], ['bye', '헤어질 때'], ['ty', '고마울 때'], ['gg', '축하할 때']]), F('e', '감정 표현', EM.slice(0, 15), { t: 'emote', def: { hi: EMI('손 흔들어 인사'), bye: EMI('작별 인사'), ty: EMI('공손하게 인사'), gg: EMI('박수') }[v.w || 'hi'], dep: 'w' }), F('ch', '말할 곳', chs('/파', '/말', '/자')), F('tx', '인사말', null, { t: 'text', dep: 'w', def: { hi: '안녕하세요. 잘 부탁드립니다.', bye: '수고하셨습니다. 즐거운 하루 보내세요.', ty: '도와주셔서 감사합니다.', gg: '축하드립니다!' }[v.w || 'hi'] })],
    say: v => ['w', ' ', 'e', jo(D.EM[v.e][0], '을', '를') + ' 하면서, ', 'ch', '에 「', 'tx', '」라고 인사합니다.'],
    mk: v => ({ t: { hi: '첫인사', bye: '끝인사', ty: '감사 인사', gg: '축하' }[v.w], i: D.EM[v.e][3], h: [`/아이콘 ${q(D.EM[v.e][0])} 감정표현`], b: [`${D.EM[v.e][1]} 동작`, `${v.ch} ${v.tx}`] }) },
  { k: 'dance', g: 'fun', n: '춤 이어 추기', d: '고른 춤을 차례로 이어 춥니다.', on: () => 1,
    f: v => [F('l', '춤', EM.filter(e => /춤|댄스|무용|스텝|비눗방울|꽃비|하트/.test(e[1])), { t: 'emotes', def: ['춤추기', '탭댄스', '궁중 무용', '풍요의 춤', '하트 포즈'].map(EMI) }), F('n', '한 곡에', [['5', '5초'], ['8', '8초'], ['12', '12초'], ['20', '20초']], { def: '8' })],
    say: v => ['l', jo(v.l.length ? D.EM[v.l[v.l.length - 1]][0] : '춤', '을', '를') + ' ', 'n', '씩 이어서 추겠습니다.'],
    mk: v => ({ t: '춤 이어 추기', i: D.EM[v.l[0] == null ? EMI('춤추기') : v.l[0]][3], h: [`/아이콘 ${q(D.EM[v.l[0] == null ? EMI('춤추기') : v.l[0]][0])} 감정표현`], b: v.l.map((i, n) => `${D.EM[i][1]} 동작${n < v.l.length - 1 ? ` <wait.${v.n}>` : ''}`) }), tip: '배우지 않은 감정 표현은 건너뜁니다.' },
  { k: 'draw', g: 'fun', n: '글자 그림', d: '칸을 눌러 그림을 그리면 대화창에 그대로 나옵니다.', on: () => 1,
    f: v => [F('a', '그림', null, { t: 'grid', def: ART.heart.join('') }), F('p', '글자', [['■□', '■ □'], ['●○', '● ○'], ['★☆', '★ ☆'], ['♥♡', '♥ ♡']]), F('ch', '보일 곳', chs('/파', '/자', '/혼'))],
    say: v => ['ch', '에 ', 'p', '로 이 그림을 보여 드리겠습니다. ', 'a'],
    mk: v => ({ t: '글자 그림', i: D.EM[EMI('하트 포즈')][3], h: [`/아이콘 "하트 포즈" 감정표현`], b: Array.from({ length: 7 }, (_, y) => v.ch + ' ' + [...v.a.slice(y * 11, y * 11 + 11)].map(c => c === '#' ? v.p[0] : v.p[1]).join('')) }), tip: '아는 사이의 파티나 자유부대에서, 한 번씩만 써 주세요.' },
  { k: 'photo', g: 'fun', n: '단체 사진 찍기', d: '셋을 세고 함께 자세를 잡습니다.', on: () => 1,
    f: v => [F('e', '내 자세', EM, { t: 'emote', def: EMI('하트 포즈') }), F('ch', '말할 곳', chs('/파', '/자', '/말')), F('tx', '첫 마디', null, { t: 'text', def: '사진 찍겠습니다. 자세를 잡아 주세요.' })],
    say: v => ['ch', '에 「', 'tx', '」라고 말하고, 셋을 센 뒤 ', 'e', jo(D.EM[v.e][0], '을', '를') + ' 하겠습니다.'],
    mk: v => ({ t: '단체 사진', i: D.EM[v.e][3], h: [`/아이콘 ${q(D.EM[v.e][0])} 감정표현`], b: [`${v.ch} ${v.tx} <wait.4>`, `${v.ch} 셋 <wait.1>`, `${v.ch} 둘 <wait.1>`, `${v.ch} 하나 <wait.1>`, `${D.EM[v.e][1]} 동작 <wait.3>`, `${v.ch} 찍었습니다. 감사합니다.`] }) },
  { k: 'dice', g: 'fun', n: '주사위로 정하기', d: '공평하게 주사위로 정합니다.', on: () => 1,
    f: v => [F('tx', '무엇을', null, { t: 'text', def: '다음에 갈 곳은 가장 높은 분이 고릅니다.' }), F('n', '큰 수', [['6', '6까지'], ['20', '20까지'], ['100', '100까지']], { def: '100' })],
    say: v => ['파티에 「', 'tx', '」라고 말하고, ', 'n', ' 나오는 주사위를 굴립니다.'],
    mk: v => ({ t: '주사위', i: D.EM[EMI('기쁨')][3], h: [`/아이콘 "기쁨" 감정표현`], b: [`/파 ${v.tx} <wait.1>`, `/대화주사위 파티 ${v.n}`] }) },
  { k: 'tgo', g: 'train', n: '모집 알리기', d: '출발 시각과 모이는 곳을 알립니다.', on: () => 1,
    f: v => [F('sv', '서버', SV), F('ex', '지역', [['황금', '황금'], ['효월', '효월'], ['칠흑', '칠흑'], ['홍련', '홍련'], ['창천', '창천']]), F('tm', '출발 시각', null, { t: 'time', def: '21:20' }), F('ch', '알릴 곳', chs('/외', '/떠', '/서초링1', '/링1', '/자'), { t: 'multi', def: ['/외', '/서초링1'] })],
    say: v => ['sv', ' 서버에서 ', 'ex', ' 마물런을 ', 'tm', '에 출발합니다. 이 소식을 ', 'ch', '에 알립니다.'],
    mk: v => ({ t: `${v.ex} 마물런 모집`, i: 61241, h: [`/아이콘 "지면 표식 A" 지면표식`], b: v.ch.map(c => `${c} [${v.sv}] ${v.ex} 마물런 ${v.tm} 출발합니다. 모이는 곳 <flag>`) }), tip: '지도에 깃발을 먼저 꽂아 두면 <flag> 자리에 위치가 들어갑니다.' },
  { k: 'tnext', g: 'train', n: '다음 마물 알리기', d: '깃발을 꽂고 누르면 다음 위치가 나갑니다.', on: () => 1,
    f: v => [F('in', '인스턴스', INST, { def: '인스1' }), F('ch', '알릴 곳', chs('/외', '/떠', '/서초링1', '/링1'), { t: 'multi', def: ['/외', '/서초링1'] }), F('se', '소리', SE, { t: 'se' })],
    say: v => ['다음 마물의 위치를 ', 'in', '과 함께 ', 'ch', '에 알립니다.'],
    mk: v => ({ t: '다음 마물' + (v.in ? ' ' + v.in : ''), i: 61242, h: [`/아이콘 "지면 표식 B" 지면표식`], b: v.ch.map(c => `${c} 다음 마물 <flag>${v.in ? ' ' + v.in : ''}${c === '/외' ? '' : se(v.se)}`) }), tip: '인스턴스마다 하나씩 만들어 두면 편합니다.' },
  { k: 'tcnt', g: 'train', n: '함께 치기 신호', d: '모두 모인 뒤 같은 때에 시작합니다.', on: () => 1,
    f: v => [F('n', '몇 초부터', [['5', '5초'], ['10', '10초'], ['15', '15초']], { def: '10' }), F('ch', '알릴 곳', chs('/외', '/떠', '/말'))],
    say: v => ['ch', '로 ', 'n', ' 전부터 세고, 다 함께 시작합니다.'],
    mk: v => { const n = +v.n, a = n === 15 ? [15, 10, 5, 3] : n === 10 ? [10, 5, 3] : [5, 3]; return { t: '시작 신호', i: 61201, h: [`/아이콘 "공격1" 표식`], b: [...a.map((x, i) => `${v.ch} ${x}초 뒤에 시작합니다. <wait.${x - (a[i + 1] || 0)}>`), `${v.ch} 시작합니다!`] }; } },
  { k: 'tend', g: 'train', n: '마침 인사', d: '함께한 분들께 인사합니다.', on: () => 1,
    f: v => [F('tx', '할 말', null, { t: 'text', def: '오늘 마물런은 여기까지입니다. 함께해 주셔서 감사합니다.' }), F('e', '감정 표현', EM.slice(0, 15), { t: 'emote', def: 0 }), F('ch', '알릴 곳', chs('/외', '/떠', '/말'))],
    say: v => ['ch', '로 「', 'tx', '」라고 말하고 ', 'e', jo(D.EM[v.e][0], '을', '를') + ' 합니다.'],
    mk: v => ({ t: '마물런 마침', i: D.EM[v.e][3], h: [`/아이콘 ${q(D.EM[v.e][0])} 감정표현`], b: [`${v.ch} ${v.tx}`, `${D.EM[v.e][1]} 동작`] }) },
  { k: 'one', g: 'spread', n: '한 서버 전파', d: '서버 · 등급 · 인스턴스 · 시작 시각을 한 줄로.', on: () => 1,
    f: v => [F('sv', '서버', SV), F('gd', '무엇', [['S', 'S급'], ['A', 'A급'], ['특수돌발', '특수돌발']]), F('in', '인스턴스', INST), F('tm', '시작 시각', null, { t: 'time', def: '21:40', none: '시각 미정' }), F('ch', '알릴 곳', chs('/서초링1', '/서초링2', '/링1', '/자', '/외'), { t: 'multi', def: ['/서초링1', '/링1', '/자'] })],
    say: v => ['sv', ' 서버에 ', 'gd', '이 나왔습니다. ', 'in', ', ', 'tm', v.tm ? ' 시작입니다. ' : '입니다. ', 'ch', '에 알립니다.'],
    mk: v => ({ t: `${v.sv} ${v.gd}`, i: SVI[v.sv][1], h: [SVI[v.sv][0]], b: v.ch.map(c => `${c} ${v.sv} ${v.gd} <flag>${v.in ? ' ' + v.in : ''}${v.tm ? ` ${v.tm} 시작` : ''}`) }), tip: '깃발을 먼저 꽂고 누릅니다. 같은 곳을 여러 번 보내지 않도록 해 주세요.' },
  { k: 'five', g: 'spread', n: '다섯 서버 한꺼번에', d: '서버마다 단추 하나씩, 다섯 개를 만듭니다.', on: () => 1,
    f: v => [F('gd', '무엇', [['S', 'S급'], ['A', 'A급'], ['특수돌발', '특수돌발']]), F('ch', '알릴 곳', chs('/서초링1', '/서초링2', '/링1', '/자'), { t: 'multi', def: ['/서초링1', '/링1'] })],
    say: v => ['다섯 서버의 ', 'gd', ' 전파 단추를 하나씩 만듭니다. ', 'ch', '에 보냅니다.'],
    mk: v => ({ many: SV.map(([s]) => ({ t: `${s} ${v.gd}`, i: SVI[s][1], lines: [SVI[s][0], ...v.ch.map(c => `${c} ${s} ${v.gd} <flag>`)] })) }) },
  { k: 'order', g: 'pvp', n: '어디로 갈지', d: '공격할 곳과 방향을 짧게 알립니다.', on: () => 1,
    f: v => [F('m', '무엇', [['hit', '공격'], ['back', '물러나기'], ['wait', '기다리기'], ['take', '점령하기']]), ...(v.m === 'hit' || !v.m ? [F('w', '상대', [['흑와단', '흑와단'], ['쌍사당', '쌍사당'], ['불멸대', '불멸대']])] : []), F('p', '방향', [['', '말하지 않기'], ...['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'].map(x => [x + '시', x + '시']), ['가운데', '가운데']], { def: '3시' }), F('se', '소리', SE, { t: 'se', def: '2' })],
    say: v => ['연합 파티에 ', 'p', ' 방향으로 ', ...(v.m === 'hit' ? ['w', ' '] : []), 'm', '를 알립니다. ', 'se', '도 함께 냅니다.'],
    mk: v => { const p = v.p ? v.p + (v.p === '가운데' ? '에서 ' : ' 방향 ') : ''; return { t: { hit: v.w + ' 공격', back: '물러나기', wait: '기다리기', take: '점령하기' }[v.m], i: { hit: 61201, back: 61203, wait: 61202, take: 61241 }[v.m], h: [{ hit: '/아이콘 "공격1" 표식', back: '/아이콘 "공격3" 표식', wait: '/아이콘 "공격2" 표식', take: '/아이콘 "지면 표식 A" 지면표식' }[v.m]], b: [`/연 ${p}${{ hit: `${v.w}${jo(v.w, '을', '를')} 공격하겠습니다.`, back: '잠시 물러나겠습니다.', wait: '기다리겠습니다. 모여 주세요.', take: '거점을 점령해 주세요.' }[v.m]}${se(v.se)}`] }; }, tip: '소리를 자주 내면 다들 끄게 됩니다. 중요할 때만 넣어 주세요.' },
  { k: 'burst', g: 'pvp', n: '함께 치기', d: '표식을 찍고 셋을 센 뒤 한꺼번에 씁니다.', on: () => 1,
    f: v => [F('mk', '표식', [['1', '공격1 찍기'], ['', '찍지 않기']]), F('n', '몇 초부터', [['3', '3초'], ['5', '5초']])],
    say: v => ['고른 상대에게 ', 'mk', '를 하고, 연합 파티에 ', 'n', ' 전부터 셉니다.'],
    mk: v => ({ t: '함께 치기', i: 61201, h: ['/아이콘 "공격1" 표식'], b: [...(v.mk ? ['/표식 공격1 <t>'] : []), `/연 ${v.mk ? '1번 표식' : '지금 대상'}을 함께 치겠습니다. 준비해 주세요. <se.5> <wait.2>`, ...Array.from({ length: +v.n }, (_, i) => `/연 ${v.n - i} <se.3> <wait.1>`), '/연 지금입니다! <se.6>'] }) },
  { k: 'follow', g: 'pvp', n: '표식 따라오기', d: '지면 표식이 나를 따라 움직입니다.', on: () => 1,
    f: v => [F('m', '표식', [['A', '지면 표식 A', 61241], ['B', '지면 표식 B', 61242], ['C', '지면 표식 C', 61243]]), F('n', '따라올 시간', [['8', '8초'], ['12', '12초'], ['20', '20초']], { def: '12' })],
    say: v => ['m', jo(v.m === 'A' ? '이' : '비', '이', '가') + ' ', 'n', ' 동안 저를 따라오게 하고, 연합 파티에 따라와 달라고 알립니다.'],
    mk: v => ({ t: `${v.m} 따라오기`, i: { A: 61241, B: 61242, C: 61243 }[v.m], h: [`/아이콘 "지면 표식 ${v.m}" 지면표식`], b: [`/연 ${v.m} 표식을 따라와 주세요. <se.15>`, ...Array.from({ length: +v.n }, () => `/지면표식 ${v.m} <me> <wait.1>`)] }) },
  { k: 'aim', g: 'pvp', n: '1번 표식 바라보기', d: '공격1 표식이 찍힌 상대를 바로 고릅니다.', on: () => 1, f: v => [F('b', '몸 돌리기', [['1', '함께 돌리기'], ['', '돌리지 않기']])],
    say: v => ['공격1 표식이 찍힌 상대를 고르고, 몸은 ', 'b', '로 합니다.'], mk: v => ({ t: '1번 표식 보기', i: 61201, h: ['/아이콘 "공격1" 표식'], b: ['/대상 <공격1>', ...(v.b ? ['/대상보기'] : [])] }) },
  { k: 'pput', g: 'pvp', n: '바로 쓰기', d: '바닥 기술과 지키는 기술을 정한 자리에 바로 씁니다.', on: () => 1,
    f: v => [F('s', '기술', D.PV.map(([i, j]) => [i, SK(i), SI(i), JOB(j).n]), { t: 'skill' }), F('w', '자리', [29066, 41443, 29093, 29224].includes(+v.s) ? tgs({ '<tt>': '대상이 보는 사람' }, '<tt>', '<t>', '<f>', '<mo>') : tgs(0, '<t>', '<tt>', '<f>', '<mo>', GOFF))],
    say: v => ['s', jo(SK(v.s), '을', '를') + ' ', 'w', v.w === GOFF ? '에 바로 쓰겠습니다.' : '에게 바로 쓰겠습니다.'],
    mk: v => ({ t: SK(v.s), i: SI(v.s), h: [`/아이콘 ${q(SK(v.s))} 대인기술`, '/매크로오류 끄기'], b: [`/대인시전 ${q(SK(v.s))} ${v.w}`] }) },
  { k: 'pleft', g: 'pvp', n: '남은 시간 알리기', d: '기술이 언제 준비되는지 연합 파티에 알립니다.', on: () => 1,
    f: v => [F('s', '기술', [...D.PVC, ...D.PV.slice(0, 7)].map(([i, j]) => [i, SK(i), SI(i), JOB(j).n]), { t: 'skill' }), F('ch', '알릴 곳', chs('/연', '/파'))],
    say: v => ['ch', '에 ', 's', jo(SK(v.s), '이', '가') + ' 준비될 때까지 남은 시간을 알립니다.'],
    mk: v => ({ t: SK(v.s) + ' 시간', i: SI(v.s), h: [`/아이콘 ${q(SK(v.s))} 대인기술`], b: [`${v.ch} ${SK(v.s)} 남은 시간 <recast.${SK(v.s)}>`] }) }
];
const kind = k => K.find(x => x.k === k), kindsOf = (g, job) => K.filter(x => x.g === g && x.on(JOB(job)));

/* 고른 값: 처음 값은 틀이 정해 줌 · 없는 값이 되면 첫 값으로 */
const VAL = {};
function values(k, job) {
  const kd = kind(k), key = kd.g === 'job' ? k + '.' + job : k, v = VAL[key] = VAL[key] || {}; v.J = JOB(job);
  return fixVals(kd, v);
}
function fixVals(kd, v) {
  for (let r = 0; r < 2; r++) for (const f of kd.f(v)) {
    if (v[f.k] === undefined || (f.o && !['multi', 'emotes'].includes(f.t) && !f.o.some(o => String(o[0]) === String(v[f.k])))) v[f.k] = f.def !== undefined ? f.def : f.o ? f.o[0][0] : '';
  }
  return v;
}
function setVal(k, job, f, x) { const v = values(k, job); v[f] = x; const kd = kind(k); for (const g of kd.f(v)) if (g.dep === f) v[g.k] = g.def; }
const label = (f, v) => { const x = v[f.k]; if (f.t === 'text') return x || '…'; if (f.t === 'time') return x || f.none; if (f.t === 'grid') return '그림 고치기';
  if (f.t === 'multi' || f.t === 'emotes') { const a = (f.t === 'emotes' ? x.map(i => f.o.find(o => o[0] === i)) : f.o.filter(o => x.includes(o[0]))).filter(Boolean); return a.length ? a.map(o => o[1]).join(', ') : '고르기'; }
  const o = f.o.find(o => String(o[0]) === String(x)); return o ? o[1] : ''; };

/* 15줄이 넘으면 나누기 · 자리가 남으면 끝을 알리는 줄을 넣음 */
const MAXL = 15, MAXC = 180;
function split(t, i, h, b, end) {
  const cap = MAXL - h.length; if (b.length <= cap) return [{ t, i, lines: [...h, ...b, ...(end && b.length < cap ? [end] : [])] }];
  const n = Math.ceil(b.length / cap), say = b.length + n - 1 + (end ? 1 : 0) <= n * cap, per = say ? cap - 1 : cap, out = [];
  for (let j = 0; j < n; j++) { const last = j === n - 1, s = b.slice(j * per, last ? undefined : (j + 1) * per); out.push({ t: `${t} ${j + 1}`.slice(0, 20), i, of: n, no: j + 1, lines: [...h, ...s, ...(say ? last ? end ? [end] : [] : [`/혼 ${j + 1}번이 끝났습니다. ${j + 2}번을 눌러 주세요. <se.1>`] : [])] }); }
  return out;
}
function build(k, job) { const m = kind(k).mk(values(k, job)); return m.many || split(m.t.slice(0, 18), m.i, m.h || [], m.b); }
/* 제작: 레시피는 종류별 파일로 · 계산은 따로 도는 일꾼에서 */
const ME = { lv: 100, cr: 5700, co: 5450, cp: 640 }, RL = {}, RP = {}; let RCP = null, WK = null, WID = 0, WCB = null;
function recipes(t) { if (RL[t]) return Promise.resolve(RL[t]); return RP[t] || (RP[t] = getJ('r-' + t + '.json').then(j => RL[t] = j.R.map(r => { const l = j.L[r[3]]; return { t, id: r[0], n: r[1], i: r[2], lv: l[0], st: l[1], P: Math.floor(l[2] * r[4] / 100), Q: r[7] & 1 ? 0 : Math.floor(l[3] * r[5] / 100), D: Math.floor(l[8] * r[6] / 100), pd: l[4], qd: l[5], pm: l[6], qm: l[7], nq: r[7] & 1, ex: r[7] & 2, nc: r[8] || 0, no: r[9] || 0 }; }), e => { delete RP[t]; throw e; })); }
async function firstRecipe() { const u = ST.r0 || [0], L = await recipes(u[0]); if (!RCP) RCP = L.find(r => r.id === u[1]) || L[0]; }
const need = () => { const r = RCP, a = []; if (r.nc > ME.cr) a.push(`작업 숙련도 ${num(r.nc)}`); if (r.no > ME.co) a.push(`가공 숙련도 ${num(r.no)}`); return a.length ? `이 제작은 ${a.join(', ')} 이상이어야 시작할 수 있습니다.` : ''; };
const ckey = () => [RCP.id, ME.lv, ME.cr, ME.co, ME.cp].join(), rset = () => [RCP.P, RCP.Q, RCP.D, RCP.pd, RCP.qd, RCP.pm, RCP.qm, RCP.lv, RCP.ex ? 1 : 0], FOUND = {};
function halt(tell) { if (WCB) { const f = WCB; WCB = null; if (WK) { WK.terminate(); WK = null; } f(tell ? 0 : undefined); } }
async function solveCraft(on) {
  halt(); await crLoad(); const key = ckey(); if (FOUND[key]) return FOUND[key]; if (!root) return undefined;
  if (!WK) { WK = new Worker('./macro-craft.js?v=' + VER); }
  const id = ++WID, slow = (navigator.hardwareConcurrency || 4) < 4 || matchMedia('(pointer:coarse)').matches, w = WK;
  return new Promise(done => { WCB = done; w.onmessage = e => { const m = e.data; if (m.id !== id || WCB !== done) return; if (m.p !== undefined) return on(m.p); WCB = null; done(m.sq ? (FOUND[key] = { sq: m.sq }) : null); }; w.onerror = () => { if (WCB !== done) return; WCB = null; WK = null; done(null); }; w.postMessage({ id, r: rset(), me: { ...ME }, w: slow ? 1200 : 2500, ms: slow ? 1200 : 1500 }); });
}
let CRP = null; const crLoad = () => window.JamMacroCraft ? Promise.resolve() : CRP || (CRP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './macro-craft.js?v=' + VER; s.onload = () => ok(); s.onerror = () => { CRP = null; no(new Error('계산기를 못 받았어요')); }; document.head.appendChild(s); }));
const CRUNL = sq => { const C = window.JamMacroCraft; return C.run(C.setup(rset(), ME), sq).log.filter(Boolean); }, CRUN = sq => { const L = CRUNL(sq); return L[L.length - 1]; };
const CW = { ve: 2, inn: 2, gs: 2, wn: 2, w2: 2, ma: 2 }, craftLine = k => `/시전 ${q(D.CS[k][0])} <wait.${CW[k] || 3}>`;
const craftParts = (sq, n = RCP.n, i = RCP.i) => split(n.slice(0, 17), i, [], sq.map(craftLine), '/혼 제작이 끝났습니다. <se.2>').map(p => ({ ...p, craft: 1 }));
const craftSec = sq => sq.reduce((a, k) => a + (CW[k] || 3), 0), mmss = s => s >= 60 ? `${s / 60 | 0}분 ${s % 60 ? s % 60 + '초' : ''}`.trim() : s + '초';

/* 짧은 영문 명령어로 바꾸기 (둘 다 한국 서버에서 됨) */
const EN = [['/아이콘', '/micon'], ['/매크로오류 끄기', '/merror off'], ['/대인시전', '/pvpac'], ['/시전', '/ac'], ['/표식 공격', '/mk attack'], ['/지면표식', '/wmark'], ['/지원대상', '/as'], ['/대상보기', '/ft'], ['/주시대상', '/focustarget'], ['/대상 ', '/ta '], ['/초읽기', '/cd'], ['/대화주사위 파티', '/dice party'], ['/서초링', '/cwl'], ['/링', '/l'], ['/파 ', '/p '], ['/연 ', '/a '], ['/말 ', '/s '], ['/떠 ', '/y '], ['/외 ', '/sh '], ['/자 ', '/fc '], ['/혼 ', '/e ']];
let LANG = 'ko';
function tr(l) { if (LANG === 'ko') return l; for (const e of D.EM) if (l.startsWith(e[1] + ' ')) return l.replace(e[1] + ' 동작', e[2] + ' motion'); for (const [a, b] of EN) if (l.startsWith(a)) { l = b + l.slice(a.length); break; } return l.replace('<공격1>', '<attack1>').replace(/ 지면조준끄기$/, ' gtoff').replace(/" 대인기술$/, '" pvpaction').replace(/" 표식$/, '" marking').replace(/" 지면표식$/, '" waymark').replace(/" 감정표현$/, '" emote'); }
const text = p => p.lines.map(tr).join('\n');
const paint = l => esc(tr(l)).replace(/(&lt;[^&]+&gt;)/g, '<i class="ph">$1</i>').replace(/(&quot;.*?&quot;)/g, '<i class="qt">$1</i>').replace(/^(\/[^\s]+)/, '<i class="cm">$1</i>');
const codeHTML = (p, pad) => p.lines.map((l, i) => `<div class="ln${[...tr(l)].length > MAXC ? ' ov' : ''}"><span class="no">${i + 1}</span><code>${paint(l)}</code></div>`).join('') + (pad ? Array.from({ length: Math.max(0, MAXL - p.lines.length) }, (_, i) => `<div class="ln gh"><span class="no">${p.lines.length + i + 1}</span></div>`).join('') : '');

/* 대화창에 어떻게 보이는지 */
const NAMES = { '<t>': '모모', '<tt>': '키키', '<f>': '보리', '<2>': '하루', '<me>': '루나', '<flag>': '⚑ 깃발 위치', '<공격1>': '키키' };
function log(lines) {
  let t = 0; const out = [];
  for (const l of lines) {
    const w = +(l.match(/<wait\.(\d+)>/) || [])[1] || 0, s = (l.match(/<se\.(\d+)>/) || [])[1]; let x = l.replace(/ ?<(wait|se)\.\d+>/g, ''), c = CH.find(c => x.startsWith(c[0] + ' '));
    if (c) out.push({ t, c: c[2], n: c[0] === '/혼' ? '' : '루나', ch: c[1], x: x.slice(c[0].length + 1).replace(/<recast\.[^>]+>/g, '42초').replace(/<[^>\s]+>/g, m => NAMES[m] || m), se: s });
    else { let m; if ((m = x.match(/^\/(?:시전|대인시전) "(.+?)"/))) out.push({ t, sys: 1, x: `루나 님이 ${m[1]}${jo(m[1], '을', '를')} 씁니다.`, once: m[1] });
      else if ((m = D.EM.find(e => x === e[1] + ' 동작'))) out.push({ t, sys: 1, x: `(${m[0]})` });
      else if ((m = x.match(/^\/초읽기 (\d+)/))) out.push({ t, sys: 1, x: `전투 시작 ${m[1]}초 전` });
      else if ((m = x.match(/^\/대화주사위 파티 (\d+)/))) out.push({ t, c: CH[0][2], n: '', x: `루나 님이 주사위를 굴립니다. (1~${m[1]})` });
      else if (/^\/표식 공격1/.test(x)) out.push({ t, sys: 1, x: '모모 님에게 공격1 표식을 찍습니다.' });
      else if (/^\/지면표식/.test(x) && !out.some(o => o.way)) out.push({ t, sys: 1, way: 1, x: '지면 표식이 내 발밑으로 옮겨집니다.' });
      else if (/^\/(지원대상|대상 )/.test(x)) out.push({ t, sys: 1, x: '대상을 바꿉니다.' }); }
    t += w;
  }
  const seen = {}; log.end = t; return out.filter(o => !o.once || (seen[o.once + o.t] ? 0 : (seen[o.once + o.t] = 1)));
}
const logHTML = (ev, on) => ev.map((e, i) => `<div class="lg${e.sys ? ' sy' : ''}" style="--c:${e.c || '#a9a4c4'};--i:${i}"><time>${e.t}초</time><p>${e.n ? `<b>${e.n}</b>` : ''}${esc(e.x)}${e.se ? `<u>소리 ${e.se}</u>` : ''}</p></div>`).join('') || '<div class="lg sy"><p>대화창에는 아무것도 나오지 않습니다.</p></div>';

/* 작은 창 */
let POP = null;
function closePop() { if (POP) { POP.el.remove(); POP.at.classList.remove('opn'); const p = POP; POP = null; p.end && p.end(); } }
function pop(at, html, bind, end) {
  if (POP && POP.at === at) { closePop(); return; } closePop();
  const el = document.createElement('div'); el.className = 'pop'; el.innerHTML = html; LAY.appendChild(el); at.classList.add('opn'); POP = { el, at, end };
  const place = () => { const r = at.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight; let x = Math.min(Math.max(10, r.left), innerWidth - w - 10), y = r.bottom + 8; if (y + h > innerHeight - 10) y = r.top - h - 8 > 10 ? r.top - h - 8 : Math.max(10, innerHeight - h - 10); el.style.left = x + 'px'; el.style.top = y + 'px'; };
  bind(el, place); place(); const i = $('input[type=text]', el); if (i && innerWidth > 700) { i.focus(); i.select && i.select(); }
}
const optHTML = (o, on) => `<button type="button" class="op${on ? ' on' : ''}" data-v="${esc(o[0])}">${o[2] ? `<img src="${IC(o[2])}" alt="">` : ''}<span>${esc(o[1])}</span>${o[3] ? `<small>${esc(o[3])}</small>` : ''}</button>`;
function gridHTML(v) { return `<div class="gd" role="group" aria-label="그림판">${[...v.a].map((c, i) => `<button type="button" data-c="${i}" class="${c === '#' ? 'on' : ''}" aria-label="${i % 11 + 1}, ${(i / 11 | 0) + 1}"></button>`).join('')}</div><div class="gdt">${[['heart', '하트'], ['smile', '웃음'], ['cat', '고양이'], ['note', '음표'], ['', '비우기']].map(x => `<button type="button" class="qchip" data-art="${x[0]}">${x[1]}</button>`).join('')}</div>`; }
let PEN = null;
function bindGrid(el, get, put) { const cells = $$('[data-c]', el), set = i => { const a = [...get()]; if (a[i] === PEN) return; a[i] = PEN; cells[i].classList.toggle('on', PEN === '#'); put(a.join('')); };
  $('.gd', el).addEventListener('pointerdown', e => { const b = e.target.closest('[data-c]'); if (!b) return; e.preventDefault(); PEN = get()[b.dataset.c] === '#' ? '.' : '#'; set(+b.dataset.c); });
  $('.gd', el).addEventListener('pointermove', e => { if (PEN === null || !(e.buttons & 1)) return; const b = document.elementFromPoint(e.clientX, e.clientY); if (b && b.dataset && b.dataset.c && el.contains(b)) set(+b.dataset.c); });
  $$('[data-art]', el).forEach(b => b.onclick = () => { const s = b.dataset.art ? ART[b.dataset.art].join('') : '.'.repeat(77); cells.forEach((c, i) => c.classList.toggle('on', s[i] === '#')); put(s); }); }
// 값 하나를 고르는 작은 창
function askField(at, f, v, put, end) {
  if (f.t === 'text') return pop(at, `<div class="pin"><input type="text" maxlength="90" value="${esc(v[f.k])}" aria-label="${f.l}"><button type="button" class="qbtn sm dk">넣기</button></div><div class="pch">${[['<t>', '지금 대상 이름'], ['<flag>', '깃발 위치'], ['<pos>', '내 위치']].map(x => `<button type="button" class="qchip" data-in="${esc(x[0])}">${x[1]}</button>`).join('')}</div>`, el => { const i = $('input', el); i.oninput = () => put(i.value); i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) closePop(); }; $('.qbtn', el).onclick = closePop; $$('[data-in]', el).forEach(b => b.onclick = () => { i.value = i.value.slice(0, i.selectionStart) + b.dataset.in + i.value.slice(i.selectionEnd); put(i.value); i.focus(); }); }, end);
  if (f.t === 'time') return pop(at, `<div class="pin"><input type="time" value="${esc(v[f.k] || '21:00')}" aria-label="${f.l}">${f.none ? `<button type="button" class="qbtn sm" data-no>${f.none}</button>` : ''}<button type="button" class="qbtn sm dk" data-ok>넣기</button></div>`, el => { const i = $('input', el); i.oninput = () => put(i.value); $('[data-ok]', el).onclick = () => { put(i.value); closePop(); }; const n = $('[data-no]', el); if (n) n.onclick = () => { put(''); closePop(); }; }, end);
  if (f.t === 'grid') return pop(at, gridHTML(v), el => bindGrid(el, () => v.a, put), end);
  const mul = f.t === 'multi' || f.t === 'emotes', has = x => mul ? v[f.k].map(String).includes(String(x)) : String(v[f.k]) === String(x), wide = f.o.length > 9;
  pop(at, `<div class="ops${wide ? ' wide' : ''}${f.t === 'se' ? ' ses' : ''}">${f.o.map(o => optHTML(o, has(o[0]))).join('')}</div>`, el => $$('.op', el).forEach((b, i) => b.onclick = () => { const x = f.o[i][0]; if (mul) { const a = v[f.k].slice(), n = a.findIndex(y => String(y) === String(x)); n >= 0 ? a.length > 1 && a.splice(n, 1) : a.push(x); const z = f.t === 'multi' ? f.o.map(o => o[0]).filter(y => a.includes(y)) : a; v[f.k] = z; put(z); $$('.op', el).forEach((c, j) => c.classList.toggle('on', z.map(String).includes(String(f.o[j][0])))); } else { put(x); closePop(); } }), end);
}
function askJob(at, cur, put) { pop(at, ['방어', '회복', '근거리', '원거리', '마법'].map(r => `<div class="jr"><em>${r}</em>${D.JOBS.filter(j => j[2] === r).map(j => `<button type="button" class="jb1${j[0] === cur ? ' on' : ''}" data-j="${j[0]}" title="${j[1]}"><img src="${JI(j[0])}" alt="${j[1]}"><span>${j[1]}</span></button>`).join('')}</div>`).join(''), el => { el.classList.add('jobs'); $$('[data-j]', el).forEach(b => b.onclick = () => { put(b.dataset.j); closePop(); }); }); }
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', cho = s => [...s.replace(/\s+/g, '')].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join('');
function askItem(at) {
  let c = RCP.t, s = '', n = 60;
  pop(at, `<div class="pin"><input type="text" placeholder="아이템 이름이나 초성" aria-label="아이템 이름"></div><div class="cjs">${D.CJ.map((x, i) => `<button type="button" class="qchip" data-cj="${i}">${x}</button>`).join('')}</div><div class="its"></div>`, (el, place) => {
    el.classList.add('items'); const box = $('.its', el), inp = $('input', el); let no = 0;
    const dr = async more => { const my = ++no; $$('[data-cj]', el).forEach(b => b.classList.toggle('on', !s && +b.dataset.cj === c)); if (!more) n = 60;
      const ts = s ? [0, 1, 2, 3, 4, 5, 6, 7] : [c]; if (ts.some(t => !RL[t])) box.innerHTML = '<p class="no1">불러오고 있습니다.</p>'; let L; try { L = (await Promise.all(ts.map(recipes))).flat(); } catch (e) { if (my === no) box.innerHTML = '<p class="no1">레시피를 받지 못했습니다.</p>'; return; } if (my !== no) return;
      if (s) { const ch = /^[ㄱ-ㅎ]+$/.test(s); L = L.filter(r => (ch ? r.ch || (r.ch = cho(r.n)) : r.n.replace(/ /g, '')).includes(s)).sort((a, b) => a.n.length - b.n.length || b.lv - a.lv); }
      box.innerHTML = L.slice(0, n).map(r => `<button type="button" class="it${r === RCP ? ' on' : ''}" data-r="${r.t},${r.id}"><img src="${ICO(r.i)}" alt="" loading="lazy"><span>${esc(r.n)}</span><small>${s ? D.CJ[r.t] + ' ' : ''}${r.lv}${r.st ? ' ' + '★'.repeat(r.st) : ''}</small></button>`).join('') + (L.length > n ? `<button type="button" class="qbtn sm more">${num(L.length - n)}개 더 있습니다</button>` : '') || '<p class="no1">그런 아이템이 없습니다.</p>';
      const m = $('.more', box); if (m) m.onclick = () => { const y = box.scrollTop; n += 120; dr(1).then(() => { box.scrollTop = y; }); }; if (!more) box.scrollTop = 0; };
    box.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const [t, id] = b.dataset.r.split(',').map(Number); RCP = RL[t].find(r => r.id === id); closePop(); fresh(); all(); };
    $$('[data-cj]', el).forEach(b => b.onclick = () => { c = +b.dataset.cj; s = inp.value = ''; dr(); }); let T; inp.oninput = () => { clearTimeout(T); T = setTimeout(() => { s = inp.value.replace(/ /g, ''); dr(); }, 160); }; dr(); });
}

/* 알림 · 복사 · 저장 · 넣는 법 */
let TT = 0;
async function copy(p, b, lang) { const l0 = LANG; if (lang) LANG = lang; const s = text(p); LANG = l0; let ok = 0; try { await navigator.clipboard.writeText(s); ok = 1; } catch (e) { const a = document.createElement('textarea'); a.value = s; a.style.cssText = 'position:fixed;opacity:0'; LAY.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); } say(ok ? `「${p.t}」${jo(p.t, '을', '를')} 복사했습니다` : '복사하지 못했습니다. 글을 직접 골라 주세요'); if (b && ok) { b.classList.add('did'); setTimeout(() => b.classList.remove('did'), 1400); } }
const GUIDE = `<div class="sheet" role="dialog" aria-label="게임에 넣는 법"><div class="sh"><div class="shh"><h2>게임에 넣는 법</h2><button type="button" class="x" aria-label="닫기">✕</button></div><ol>
<li><svg viewBox="0 0 120 76"><rect x="6" y="6" width="108" height="64" rx="8" class="sw"/><rect x="16" y="16" width="52" height="8" rx="4" class="sl1"/><rect x="16" y="30" width="60" height="12" rx="6" class="sp"/><rect x="16" y="48" width="44" height="8" rx="4" class="sl1"/></svg><b>매크로 창 열기</b><span>대화창에 /매크로 를 치거나, 메뉴에서 「매크로 관리」를 누릅니다.</span></li>
<li><svg viewBox="0 0 120 76"><rect x="6" y="6" width="108" height="64" rx="8" class="sw"/>${Array.from({ length: 15 }, (_, i) => `<rect x="${15 + i % 5 * 19}" y="${14 + (i / 5 | 0) * 18}" width="14" height="14" rx="3" class="${i === 7 ? 'sp' : 'sl1'}"/>`).join('')}</svg><b>빈 칸 고르기</b><span>「캐릭터 매크로」나 「공용 매크로」에서 빈 칸을 누르고 이름을 적습니다.</span></li>
<li><svg viewBox="0 0 120 76"><rect x="6" y="6" width="108" height="64" rx="8" class="sw"/><rect x="16" y="15" width="70" height="6" rx="3" class="sp"/><rect x="16" y="27" width="84" height="6" rx="3" class="sp"/><rect x="16" y="39" width="58" height="6" rx="3" class="sp"/><rect x="16" y="54" width="22" height="9" rx="2.5" class="sl1"/><rect x="42" y="54" width="12" height="9" rx="2.5" class="sl1"/></svg><b>붙여넣기</b><span>내용 칸을 누르고 Ctrl + V. 한 칸에 15줄까지 들어갑니다.</span></li>
<li><svg viewBox="0 0 120 76"><rect x="6" y="6" width="50" height="40" rx="8" class="sw"/><rect x="22" y="17" width="18" height="18" rx="4" class="sp"/><path d="M46 34 Q70 34 78 48" class="sa"/><rect x="30" y="54" width="84" height="18" rx="6" class="sw"/>${[0, 1, 2, 3].map(i => `<rect x="${36 + i * 19}" y="57" width="13" height="12" rx="3" class="${i === 2 ? 'sp' : 'sl1'}"/>`).join('')}</svg><b>단축바에 올리기</b><span>매크로 그림을 단축바로 끌어다 놓으면 끝입니다.</span></li></ol>
<p class="shn">나뉜 매크로는 칸도 나눠 넣고, 1번이 끝났다는 소리가 나면 2번을 누릅니다.</p></div></div>`;
function guide() { let s = $('.sheet', LAY); if (!s) { LAY.insertAdjacentHTML('beforeend', GUIDE); s = $('.sheet', LAY); s.onclick = e => { if (e.target === s || e.target.closest('.x')) s.classList.remove('on'); }; void s.offsetWidth; } s.classList.add('on'); }
const COPYI = '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M7 7h9v10H7zM4 13V3h9"/></svg>';
const langHTML = () => `<div class="qseg s" role="group" aria-label="명령어 적는 법">${[['ko', '한글 명령어'], ['en', '짧은 영문']].map(x => `<button type="button" data-lang="${x[0]}" class="${LANG === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`;
const spanBtn = (el, fn) => { el.onclick = e => fn(e); el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } }; };
/* 이 매크로에 쓰인 말 풀이 */
const WD = [[/^\/아이콘/, '/아이콘', '단축바에 보일 그림을 정합니다'], [/매크로오류 끄기/, '/매크로오류 끄기', '쓸 수 없을 때 나오는 빨간 글을 숨깁니다'], [/<mo>/, '<mo>', '커서를 올린 사람'], [/<tt>/, '<tt>', '대상이 보고 있는 상대'], [/<t>/, '<t>', '지금 고른 대상'], [/<f>/, '<f>', '주시 대상'], [/<me>/, '<me>', '나'], [/<2>/, '<2>', '파티 목록 2번'], [/<3>/, '<3>', '파티 목록 3번'], [/<공격1>/, '<공격1>', '공격1 표식이 찍힌 상대'], [/지면조준끄기/, '지면조준끄기', '바닥을 다시 누르지 않고 커서 자리에 씁니다'], [/<flag>/, '<flag>', '지도에 꽂은 깃발 위치'], [/<pos>/, '<pos>', '내 위치'], [/<recast\./, '<recast.기술>', '다시 쓸 수 있을 때까지 남은 시간'], [/ 동작$/, '동작', '감정 표현 글은 빼고 몸짓만 합니다'], [/^\/초읽기/, '/초읽기', '전투 시작 초읽기를 켭니다'], [/^\/지원대상/, '/지원대상', '그 사람이 보는 적을 대상으로 잡습니다'], [/^\/대상보기/, '/대상보기', '대상 쪽으로 몸을 돌립니다'], [/^\/주시대상/, '/주시대상', '주시 대상으로 정합니다'], [/^\/표식/, '/표식', '머리 위에 표식을 찍습니다'], [/^\/지면표식/, '/지면표식', '바닥에 표식을 놓습니다'], [/^\/대화주사위/, '/대화주사위', '대화창에 주사위를 굴립니다'], [/<wait\./, '<wait.초>', '그만큼 기다린 뒤 다음 줄로 갑니다'], [/<se\./, '<se.번호>', '듣는 분들에게 알림 소리가 납니다'], [/^\/혼/, '/혼', '나에게만 보이는 글입니다']];
const words = parts => { const L = parts.flatMap(p => p.lines); return WD.filter(w => L.some(l => w[0].test(l))).map(w => { let k = w[1]; if (LANG === 'en') k = ({ '/아이콘': '/micon', '/매크로오류 끄기': '/merror off', '<공격1>': '<attack1>', '지면조준끄기': 'gtoff', '동작': 'motion' })[k] || (k[0] === '/' ? tr(k + ' ').trim() : k); return [k, w[2]]; }); };

  /* ================= 화면 ================= */
  const nn = i => String(i).padStart(2, '0'), cap = a => a.map(nn).slice(0, 2).join(', ') + (a.length > 2 ? '…' : '');
  const SV0 = { g: 'job', job: 'WHM', k: 'raise', p: 0 }, ST = { ...SV0, bk: 0, sel: null, aim: null, ed: null, mv: null, sq: null, cr: null };
  let PARTS = [], RT = [], root = null, LAY = null, BKE = null, FAB = null;
  { const u = rd(UKEY, {}); if (GR.some(g => g[0] === u.g)) ST.g = u.g; if (D.JOBS.some(j => j[0] === u.job)) ST.job = u.job; ST.k = (kindsOf(ST.g, ST.job).find(k => k.k === u.k) || kindsOf(ST.g, ST.job)[0]).k; if (u.lang === 'en') LANG = 'en'; if (u.bk === 1) ST.bk = 1; if (u.me) for (const m of ['cr', 'co', 'cp', 'lv']) if (Number.isInteger(u.me[m]) && u.me[m] > 0) ME[m] = Math.min(m === 'lv' ? 100 : 9999, u.me[m]); if (u.r && u.r.length === 2) ST.r0 = u.r; if (u.open) ST.open = 1; }
  const keep = () => wr(UKEY, { g: ST.g, job: ST.job, k: ST.k, lang: LANG, bk: ST.bk, me: ME, r: RCP ? [RCP.t, RCP.id] : ST.r0, open: ST.open });

  const wallOn = () => ST.g === 'job' && !ST.old;
  // 고르기 줄: 고른 칸 아래로 바탕(또는 밑줄)이 미끄러져 감 · 다시 그려도 아까 자리에서 이어 감
  const GP = {};
  function glide(g, key, still) {
    if (!g) return; const b = g.querySelector('button.on'); let k = g.querySelector(':scope>.gl'); if (!k) { k = document.createElement('i'); k.className = 'gl'; k.setAttribute('aria-hidden', 'true'); g.prepend(k); }
    if (!b || !b.offsetWidth) { k.style.opacity = '0'; delete GP[key]; return; }
    const to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
    k.style.transition = 'none'; put(still || !GP[key] ? to : GP[key]); void k.offsetWidth; k.style.transition = ''; put(to); GP[key] = to;
  }

  function nav() {
    $('.jm-gr').innerHTML = GR.map(g => `<button type="button" data-g="${g[0]}" class="${g[0] === ST.g ? 'on' : ''}">${g[1]}</button>`).join('');
    glide($('.jm-gr'), 'gr'); root.classList.toggle('wallv', wallOn());
    const L = kindsOf(ST.g, ST.job), kd = $('.jm-kd'); [root, LAY].forEach(e => { e.style.setProperty('--g', GR.find(g => g[0] === ST.g)[2]); e.style.setProperty('--gd', GR.find(g => g[0] === ST.g)[3]); });
    kd.innerHTML = ST.g === 'job' ? '<button type="button" class="qchip" data-g="job">직업별 모두 보기</button>' : ST.g === 'craft' ? D.CJ.map((n, i) => `<button type="button" class="qchip${RCP && RCP.t === i ? ' on' : ''}" data-cj0="${i}">${n}</button>`).join('') : L.length > 1 ? L.map(k => `<button type="button" class="qchip${k.k === ST.k ? ' on' : ''}" data-k="${k.k}">${k.n}</button>`).join('') : '';
    const on = $('.on', kd); if (on && kd.scrollWidth > kd.clientWidth) kd.scrollLeft = on.offsetLeft - 60;
  }
  function pickG(g) { if (ST.g === g && !ST.old) return; ST.old = 0; ST.g = g; ST.k = kindsOf(g, ST.job)[0].k; fresh(); all(); }
  const fresh = () => { ST.p = 0; ST.aim = null; ST.ed = null; };
  // 문장: 고른 값 바로 뒤 토씨는 붙어 다님
  function sayIt() {
    const el = $('.jm-say'), kd = kind(ST.k);
    if (kd.craft) {
      if (!RCP) { el.innerHTML = '<span class="jm-wait">레시피를 불러오고 있습니다.</span>'; return; }
      const f = (m, n, w) => `<input type="number" inputmode="numeric" min="1" max="${m === 'lv' ? 100 : 9999}" data-m="${m}" style="--n:${w}em" aria-label="${n}" value="${ME[m]}">`;
      el.innerHTML = `저는 레벨 ${f('lv', '제작 레벨', 2.2)}이고, 작업 숙련도는 ${f('cr', '작업 숙련도', 2.9)}, 가공 숙련도는 ${f('co', '가공 숙련도', 2.9)}, CP는 ${f('cp', 'CP', 2.2)}입니다. <span class="sh1"><span role="button" tabindex="0" class="w" data-item><img src="${ICO(RCP.i)}" alt="">${esc(RCP.n)}</span>${jo(RCP.n, '을', '를')}</span> ${RCP.nq ? '가장 짧은 차례로' : '가장 좋은 품질로'} 만들고 싶습니다.`;
      let T; $$('[data-m]', el).forEach(i => { i.oninput = () => { const v = Math.floor(+i.value), mx = i.dataset.m === 'lv' ? 100 : 9999; if (!(v > 0)) return; ME[i.dataset.m] = Math.min(mx, v); ST.p = 0; keep(); clearTimeout(T); T = setTimeout(craft, 500); }; i.onblur = () => { i.value = ME[i.dataset.m]; }; });
      spanBtn($('[data-item]', el), e => askItem(e.currentTarget)); return;
    }
    const v = values(ST.k, ST.job), fs = kd.f(v), L = kd.say(v); let h = '';
    L.forEach(s => {
      if (s === 'job') h += `<span role="button" tabindex="0" class="w" data-job><img src="${JI(ST.job)}" alt="">${v.J.n}</span>`;
      else { const f = fs.find(f => f.k === s); if (!f) { h += esc(s).replace(/「$/, '「\u2060').replace(/^」/, '\u2060」'); return; }
        if (f.t === 'grid') { h += `<span role="button" tabindex="0" class="w gw" data-f="${s}" aria-label="그림 고치기"><span class="mini">${[...v.a].map(c => `<b class="${c === '#' ? 'on' : ''}"></b>`).join('')}</span></span>`; return; }
        const o = f.o && f.o.find(o => String(o[0]) === String(v[f.k])); h += `<span role="button" tabindex="0" class="w" data-f="${s}">${(f.t === 'skill' || f.t === 'emote') && o && o[2] ? `<img src="${IC(o[2])}" alt="">` : ''}${esc(label(f, v))}</span>`; }
    });
    el.innerHTML = h;
    const j = $('[data-job]', el); if (j) spanBtn(j, () => askJob(j, ST.job, x => { ST.job = x; if (!kind(ST.k).on(JOB(x))) ST.k = kindsOf('job', x)[0].k; ST.p = 0; all(); }));
    $$('[data-f]', el).forEach(b => spanBtn(b, () => { const f = fs.find(f => f.k === b.dataset.f), live = ['text', 'grid', 'multi', 'emotes', 'time'].includes(f.t); askField(b, f, v, x => { setVal(ST.k, ST.job, f.k, x); if (live) { if (f.t === 'grid') $$('.mini b', b).forEach((c, i) => c.classList.toggle('on', x[i] === '#')); else b.textContent = label(f, values(ST.k, ST.job)); make(); } else { sayIt(); make(); } }, () => live && root && sayIt()); }));
  }
  function make() { if (kind(ST.k).craft) return craft(); halt(); PARTS = build(ST.k, ST.job); draw(); chat(); }
  async function craft() {
    const m = $('.jm-mac'), s = $('.jm-side'); stop();
    if (!RCP) { PARTS = []; m.innerHTML = '<p class="jm-wait">레시피를 불러오고 있습니다.</p>'; s.innerHTML = ''; try { await firstRecipe(); } catch (e) { if (root && ST.g === 'craft') m.innerHTML = '<p class="jm-wait">레시피를 받지 못했습니다. <button type="button" class="link" data-again>다시 시도</button></p>'; return; } if (!root || ST.g !== 'craft') return; nav(); sayIt(); }
    const r0 = RCP, q = need(); PARTS = [];
    m.innerHTML = `<div class="jm-wait"><p>가장 좋은 차례를 찾고 있습니다. <b>0%</b></p><div class="qbar"><i style="width:0"></i></div><button type="button" class="qbtn sm" data-halt>그만 찾기</button></div>`; s.className = 'jm-side cr'; s.innerHTML = `<div class="chat"><p class="jm-rq">${meta(r0)}</p></div>`;
    const r = await solveCraft(p => { const w = $('.jm-mac .jm-wait'); if (w) { $('b', w).textContent = Math.round(p * 100) + '%'; $('i', w).style.width = p * 100 + '%'; } });
    if (r === undefined || !root || !kind(ST.k).craft) return;
    if (r === 0) { m.innerHTML = '<div class="jm-wait"><p>찾기를 멈췄습니다.</p><button type="button" class="qbtn sm" data-again>다시 찾기</button></div>'; return; }
    if (!r) { m.innerHTML = `<div class="jm-wait"><p>이 능력치로는 완성하지 못합니다.</p><p>${q || '레벨 · 작업 숙련도 · CP를 확인해 주세요.'}</p></div>`; return; }
    ST.sq = r.sq; ST.cr = CRUN(r.sq); PARTS = craftParts(r.sq); draw(); chat();
  }
  const canPut = () => target().length === PARTS.length;
  function target() { const n = PARTS.length, b = BK.b[ST.bk]; if (ST.ed != null && ST.ed + n <= 100) return seq(ST.ed, n); if (ST.aim != null && ST.aim + n <= 100) return seq(ST.aim, n); if (ST.aim != null) return []; for (let i = 0; i + n <= 100; i++) if (seq(i, n).every(x => !b[x])) return seq(i, n); return []; }
  const seq = (a, n) => Array.from({ length: n }, (_, i) => a + i);
  function putLabel() { const t = target(); return !t.length ? '칸이 모자랍니다' : ST.ed != null ? `${cap(t)}번 칸 고치기` : `${cap(t)}번 칸에 꽂기`; }
  function draw() {
    const p = PARTS[ST.p] || PARTS[ST.p = 0], n = PARTS.length, m = $('.jm-mac');
    m.innerHTML = `<div class="mh"><img src="${p.craft ? ICO(p.i) : IC(p.i)}" alt=""><div class="mt0"><h2>${esc(p.t)}</h2><small>${p.lines.length}줄 / 15줄${n > 1 ? (p.of ? ` · 15줄이 넘어 ${n}개로 나눴습니다` : ` · 단추 ${n}개`) : ''}</small></div><div class="r">${langHTML()}</div></div>${n > 1 ? `<div class="pts">${PARTS.map((q, i) => `<button type="button" class="qchip${i === ST.p ? ' on' : ''}" data-p="${i}">${q.of ? `${q.no}/${q.of}` : esc(q.t)}</button>`).join('')}</div>` : ''}<div class="code">${codeHTML(p, 1)}</div><div class="mf"><button type="button" class="qbtn dk" data-cp>${COPYI}복사</button><button type="button" class="qbtn" data-put ${canPut() ? '' : 'disabled'}>${putLabel()}</button></div>`;
    aimShow();
  }
  function aimShow() { if (!root || wallOn()) return; const t = PARTS.length ? target() : [], b = $('.jm-mac [data-put]'); if (b) { b.textContent = putLabel(); b.disabled = !t.length; } $$('.g100 [data-n]', BKE).forEach(x => x.classList.toggle('aim', (ST.aim != null || ST.ed != null) && t.includes(+x.dataset.n))); }
  function stop() { RT.forEach(clearTimeout); RT = []; }
  function meta(r) { return `<span>${D.CJ[r.t]}</span><span>레벨 ${r.lv}${r.st ? ' ' + '★'.repeat(r.st) : ''}</span><span>작업량 ${num(r.P)}</span>${r.nq ? '' : `<span>품질 ${num(r.Q)}</span>`}<span>내구도 ${r.D}</span>${need() ? `<em>${need()}</em>` : ''}${r.ex ? '<em>고난도 제작이라 상태가 자주 바뀝니다. 매크로는 「보통」일 때만 맞습니다.</em>' : ''}`; }
  function chat() {
    stop(); const s = $('.jm-side'), cr = kind(ST.k).craft; s.className = 'jm-side' + (cr ? ' cr' : '');
    if (cr) { const g = ST.cr, sec = craftSec(ST.sq), R = RCP, qp = R.Q ? Math.min(100, Math.floor(g.q / R.Q * 1000) / 10) : 100;
      s.innerHTML = `<div class="chat"><p class="jm-rq">${meta(R)}</p>${R.nq ? '<p class="qres ok">품질이 상관없는 아이템이라 가장 짧게 만듭니다.</p>' : `<p class="qres${qp >= 100 ? ' ok' : ''}">${qp >= 100 ? '품질을 끝까지 채웁니다.' : `품질을 ${qp}%까지 채웁니다.`}</p>`}${[['작업량', g.p, R.P, '#2f7fe4'], ...(R.nq ? [] : [['품질', g.q, R.Q, '#16a36a']]), ['남은 내구도', g.d, R.D, '#d08a2c'], ['남은 CP', g.cp, ME.cp, '#8a5fd0']].map(x => `<div class="mt" style="--c:${x[3]}"><span>${x[0]}</span><div class="qbar"><i style="width:${Math.max(0, Math.min(100, x[1] / x[2] * 100))}%"></i></div><em>${num(Math.max(0, Math.min(x[1], x[2])))} / ${num(x[2])}</em></div>`).join('')}<div class="sq">${ST.sq.map(k => `<span class="go" title="${D.CS[k][0]}"><img src="${IC(D.CS[k][1])}" alt="${D.CS[k][0]}"></span>`).join('')}</div></div><div class="sd"><button type="button" class="qbtn sm" data-run>한번 돌려 보기</button><span>${ST.sq.length}번 · ${mmss(sec)}</span></div><div class="qcard wd"><p>${kind('make').tip}</p></div>`; return; }
    const p = PARTS[ST.p] || PARTS[0], ev = log(p.of ? PARTS.flatMap(x => x.lines) : p.lines), end = log.end; ST.ev = ev; ST.end = end;
    s.innerHTML = `<div class="chat bt">${logHTML(ev)}</div><div class="sd"><button type="button" class="qbtn sm" data-run>한번 돌려 보기</button><span>${end ? `모두 ${end}초` : '누르면 바로 나옵니다'}</span></div><div class="qcard wd"><h3>여기에 쓰인 말</h3><dl>${words(PARTS).map(w => `<dt${w[0][0] === '/' ? '' : ' class="p"'}>${esc(w[0])}</dt><dd>${w[1]}</dd>`).join('')}</dl>${kind(ST.k).tip ? `<p>${esc(kind(ST.k).tip)}</p>` : ''}</div>`;
  }
  function play() {
    stop(); const s = $('.jm-side');
    if (kind(ST.k).craft) { const R = RCP, L = CRUNL(ST.sq), bs = $$('.qbar i', s), em = $$('.mt em', s), im = $$('.sq span', s); im.forEach(x => x.classList.remove('go')); const set = z => [[z.p, R.P], ...(R.nq ? [] : [[z.q, R.Q]]), [z.d, R.D], [z.cp, ME.cp]].forEach(([a, b], i) => { const x = Math.max(0, Math.min(a, b)); bs[i].style.width = x / b * 100 + '%'; em[i].textContent = num(x) + ' / ' + num(b); }); set({ p: 0, q: 0, d: R.D, cp: ME.cp }); L.forEach((z, i) => RT.push(setTimeout(() => { im[i].classList.add('go'); set(z); }, 220 * (i + 1)))); return; }
    const c = $('.chat', s), L = $$('.lg', s), ev = ST.ev; c.classList.add('run'); L.forEach(l => l.classList.remove('go')); L.forEach((l, i) => RT.push(setTimeout(() => { l.classList.add('go'); c.scrollTop = Math.max(0, l.offsetTop - c.offsetTop - c.clientHeight + 60); }, ((ev[i] || {}).t || 0) * 1000 + 250 + i * 60))); RT.push(setTimeout(() => c.classList.remove('run'), ST.end * 1000 + 1600));
  }

  /* ---- 내 매크로 책 (100칸 × 2) ---- 한 칸 = { t 이름, i 그림, k 틀, j 직업, v 고른 값, n 몇 번째, m 몇 개, l 'en', c 제작 { t 종류, r 레시피, i, me, sq } } · 글은 열 때마다 틀에서 다시 만듦 */
  function cellParts(c) { if (c.k === 'own') { const p = oPart(c.v.id, c.v); return p ? [p] : []; } if (c.c) return craftParts(c.c.sq, c.c.n, c.c.i); const kd = kind(c.k); if (!kd) return []; const v = { ...c.v, J: JOB(c.j) }; fixVals(kd, v); const m = kd.mk(v); return m.many || split(m.t.slice(0, 18), m.i, m.h || [], m.b); }
  function cellPart(c) { try { const p = cellParts(c); return p[c.n] || p[0] || null; } catch (e) { return null; } }
  function cells() { const cr = kind(ST.k).craft, v = cr ? null : clone({ ...values(ST.k, ST.job), J: undefined }); return PARTS.map((p, i) => ({ t: p.t, i: p.i, k: ST.k, j: ST.job, n: i, m: PARTS.length, ...(LANG === 'en' ? { l: 'en' } : {}), ...(cr ? { c: { t: RCP.t, r: RCP.id, n: RCP.n, i: RCP.i, me: [ME.lv, ME.cr, ME.co, ME.cp], sq: ST.sq.slice() } } : { v }) })); }
  function put(force) {
    const t = target(), b = BK.b[ST.bk]; if (!t.length) return; const own = i => ST.ed != null && b[i] && same(b[i], ST.edc), hit = t.filter(i => b[i] && !own(i));
    if (hit.length && !force) { const at = $('.jm-mac [data-put]'); pop(at, `<div class="cf"><p>${hit.map(i => `<b>${nn(i)}번 「${esc(b[i].t)}」</b>`).slice(0, 3).join(', ')}${hit.length > 3 ? ` 외 ${hit.length - 3}칸` : ''} 자리입니다.<br>덮어쓸까요?</p><div><button type="button" class="qbtn sm dk" data-y>덮어쓰기</button><button type="button" class="qbtn sm" data-no>그만두기</button></div></div>`, el => { $('[data-y]', el).onclick = () => { closePop(); put(1); }; $('[data-no]', el).onclick = closePop; }); return; }
    const old = clone(b); cells().forEach((c, i) => { b[t[i]] = c; }); ST.aim = null; ST.ed = null; ST.sel = t[0]; BKsave(); book(); aimShow(); t.forEach(popIn); say(`${cap(t)}번 칸에 꽂았습니다`, () => { BK.b[ST.bk] = old; ST.sel = null; BKsave(); book(); aimShow(); });
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), clone = x => JSON.parse(JSON.stringify(x));
  const popIn = i => { const e = $(`.g100 [data-n="${i}"]`, BKE); if (e) e.classList.add('new'); };
  function book() {
    const w = wallOn(), nx = w ? nextSlot() : -1, e = BKE, b = BK.b[ST.bk], c = ST.sel != null ? b[ST.sel] : null, n = Object.keys(b).length, p = c && cellPart(c);
    e.innerHTML = `<button type="button" class="bh" data-fold aria-expanded="${!!ST.open}"><h3>내 매크로 책</h3><span>${n}칸 / 100칸</span><i aria-hidden="true"></i></button><div class="bb"><div class="qseg s" role="group" aria-label="어느 책">${['캐릭터 매크로', '공용 매크로'].map((x, i) => `<button type="button" data-b="${i}" class="${ST.bk === i ? 'on' : ''}">${x}</button>`).join('')}</div>
      <div class="g100${ST.mv != null ? ' mv' : ''}">${seq(0, 100).map(i => `<button type="button" data-n="${i}" class="${ST.sel === i ? 'on' : ''}${ST.mv === i ? ' from' : ''}${i === nx ? ' nx' : ''}${w && OK && b[i] && b[i].k === 'own' && b[i].v.id === OK ? ' cur' : ''}" ${b[i] ? `draggable="true" title="${nn(i)} ${esc(b[i].t)}"` : ''} aria-label="${nn(i)}번 ${b[i] ? esc(b[i].t) : '빈 칸'}">${b[i] ? `<img src="${b[i].c ? ICO(b[i].i) : IC(b[i].i)}" alt="" draggable="false">` : nn(i)}</button>`).join('')}</div>
      <div class="sl">${ST.mv != null ? `<p class="hint">옮길 칸을 눌러 주세요. 다른 매크로가 있으면 자리를 바꿉니다. <button type="button" class="link" data-mvx>그만두기</button></p>` : c ? `<div class="s1"><img src="${c.c ? ICO(c.i) : IC(c.i)}" alt=""><div><b>${esc(c.t)}</b><small>${nn(ST.sel)}번 · ${p ? p.lines.length : 0}줄</small></div></div><div class="s2"><button type="button" class="qbtn sm dk" data-cc>${COPYI}복사</button><button type="button" class="qbtn sm" data-op>열기</button><button type="button" class="qbtn sm" data-mv>옮기기</button><button type="button" class="qbtn sm" data-del>빼기</button></div>` : `<p class="hint">${w ? '빈 칸을 누르면 지금 펼친 매크로가 그 자리에 꽂힙니다. 꽂힌 칸을 누르면 바로 복사합니다.' : n ? '칸을 누르면 복사하거나 다시 열 수 있습니다.' : '만든 매크로를 여기에 꽂아 두면 게임의 매크로 창과 같은 번호로 모입니다.'}</p>`}</div>
      <div class="bf"><span class="where">${where()}</span><button type="button" class="link" data-how>게임에 넣는 법</button></div></div>`;
    e.classList.toggle('open', !!ST.open); glide($('.qseg', e), 'bk'); if (w) fab();
  }
  const where = () => BK.full ? '<b class="bad">저장 공간이 꽉 차 저장하지 못했습니다</b>' : BK.acc ? '내 계정에 저장됩니다' : '이 브라우저에만 저장됩니다';
  function openCell(i) {
    const c = BK.b[ST.bk][i]; if (!c) return; if (c.k === 'own') return openOwn(c); const a = i - c.n, all0 = a >= 0 && seq(a, c.m).every((x, n) => { const y = BK.b[ST.bk][x]; return y && y.n === n && y.m === c.m && same({ ...y, n: 0, t: 0, i: 0 }, { ...c, n: 0, t: 0, i: 0 }); });
    const go = () => { ST.p = c.n; ST.aim = null; ST.ed = all0 ? a : c.m === 1 ? i : null; ST.edc = c; if (ST.ed != null && c.m > 1) ST.ed = a; };
    LANG = c.l === 'en' ? 'en' : 'ko';
    if (c.c) { ST.old = 0; ST.g = 'craft'; ST.k = 'make'; [ME.lv, ME.cr, ME.co, ME.cp] = c.c.me; go(); recipes(c.c.t).then(L => { const r = L.find(r => r.id === c.c.r); if (!root) return; if (!r) { say('이 레시피를 찾지 못했습니다'); return; } RCP = r; FOUND[ckey()] = { sq: c.c.sq }; all(); top0(); }, () => say('레시피를 받지 못했습니다')); return; }
    const kd = kind(c.k); if (!kd) { say('이제 없는 매크로입니다'); return; } ST.g = kd.g; ST.old = kd.g === 'job' ? 1 : 0; ST.k = c.k; ST.job = c.j; const v = values(c.k, c.j); Object.assign(v, clone(c.v)); go(); all(); top0();
  }
  const top0 = () => { const s = root.closest('.jgr-host') || document.scrollingElement, y = root.getBoundingClientRect().top; if (y < 0) (s.scrollBy ? s : window).scrollBy({ top: y - 90, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  function swap(a, b) { const s = BK.b[ST.bk], x = s[a], y = s[b]; if (a === b || !x) return; s[b] = x; if (y) s[a] = y; else delete s[a]; ST.sel = b; ST.ed = null; BKsave(); if (wallOn()) putLab(); }

  function click(e) {
    const b = e.target.closest('button'); if (!b || !(root.contains(b) || FAB.contains(b))) return; const d = b.dataset;
    if (wallOn() && wallClick(b, d)) return;
    if (d.g) return pickG(d.g);
    if (d.cj0) { const t = +d.cj0; if (RCP && RCP.t === t) return; fresh(); recipes(t).then(L => { if (!root) return; RCP = L[0]; all(); }, () => say('레시피를 받지 못했습니다')); return; }
    if (d.k) { if (d.k !== ST.k) { ST.k = d.k; fresh(); all(); } return; }
    if (d.p) { ST.p = +d.p; draw(); if (!PARTS[ST.p].of) chat(); return; }
    if (d.lang) { LANG = d.lang; keep(); draw(); if (!kind(ST.k).craft) chat(); return; }
    if ('cp' in d) return void copy(PARTS[ST.p], b); if ('put' in d) return put(); if ('run' in d) return play();
    if ('halt' in d) return halt(1); if ('again' in d) return craft(); if ('how' in d) return guide();
    if ('fold' in d) { ST.open = !ST.open; keep(); BKE.classList.toggle('open', !!ST.open); b.setAttribute('aria-expanded', !!ST.open); return; }
    if (d.b) { ST.bk = +d.b; ST.sel = ST.aim = ST.ed = ST.mv = null; keep(); book(); aimShow(); return; }
    if (d.n) { const i = +d.n, has = BK.b[ST.bk][i]; if (ST.mv != null) { const a = ST.mv; ST.mv = null; swap(a, i); } else if (has) { ST.sel = ST.sel === i ? null : i; ST.aim = null; } else { ST.aim = ST.aim === i ? null : i; ST.ed = null; ST.sel = null; } book(); aimShow(); const f = $(`.g100 [data-n="${i}"]`, BKE); if (f) f.focus({ preventScroll: true }); return; }
    if ('cc' in d) { const c = BK.b[ST.bk][ST.sel], p = c && cellPart(c); if (p) copy(p, b, c.l === 'en' ? 'en' : 'ko'); return; }
    if ('op' in d) return openCell(ST.sel); if ('mv' in d) { ST.mv = ST.sel; book(); return; } if ('mvx' in d) { ST.mv = null; book(); return; }
    if ('del' in d) { const i = ST.sel, bk = ST.bk, c = BK.b[bk][i]; delete BK.b[bk][i]; ST.sel = null; ST.ed = null; BKsave(); book(); putLab(); aimShow(); say(`${nn(i)}번 「${c.t}」${jo(c.t, '을', '를')} 뺐습니다`, () => { if (!BK.b[bk][i]) BK.b[bk][i] = c; BKsave(); book(); putLab(); aimShow(); }); }
  }

  /* ================= 직업별: 전 직업 한눈에 ================= */
  // 매크로 열쇠 = '직업/id' · 역할이 함께 쓰는 것은 '역할/id' · 모든 직업은 'all/id' — 책 칸 = { k: 'own', j, v: { id: 열쇠, w: 대상, e0…: 바꿔 쓴 값 } }
  const OW = D.OW, OJ = Object.fromEntries(OW.jobs.map(j => [j[0], { id: j[0], n: j[1], role: j[2], m: j[3] }])), OV = {}, OC = { gath: 'MIN', craft: 'CRP' }, OG = { gath: [['MIN', 'BTN'], ['FSH']], craft: [['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL']] };
  let OK = '', OR = '';
  const JG = c => `<img src="./assets/macro/j/${c}.webp" alt="">`;
  const oFind = k => { const [a, b] = String(k).split('/'); return (OJ[a] ? OJ[a].m : OW.common[a] || []).find(m => m.id === b); };
  const oRole = k => { const a = k.split('/')[0]; return OJ[a] ? OJ[a].role : a; };
  const oVal = k => { const m = oFind(k), v = OV[k] = OV[k] || {}, W = m.who || ['']; if (!W.includes(v.w)) v.w = W[0]; (m.ed || []).forEach((x, i) => { if (v['e' + i] == null) v['e' + i] = x; }); return v; };
  const oWho = (m, w) => w === '<me>' && !(m.who.includes(GOFF) || m.id === 'fairy') ? '나' : OW.who[w] || w;
  function oPart(k, v) { const m = oFind(k); if (!m) return null; const w = v.w || (m.who || [''])[0]; return { t: m.s, i: m.ic, lines: m.b.map(l => l.replaceAll('{T}', w).replace(/\{(\d)\}/g, (x, i) => v['e' + i] || m.ed[i])) }; }
  const nextSlot = () => { const b = BK.b[ST.bk]; for (let i = 0; i < 100; i++) if (!b[i]) return i; return -1; };
  const oMc = (o, m) => `<button type="button" class="wc" data-s="${o}/${m.id}" aria-expanded="false"><img src="${IC(m.ic)}" alt="">${`<span>${esc(m.s)}</span>`}</button>`;
  const oRow = j => `<div class="wr" data-row="${j.id}"><div class="wn">${JG(j.id)}${j.n}</div>${j.m.length ? `<div class="ws">${j.m.map(m => oMc(j.id, m)).join('')}</div>` : '<p class="we">널리 쓰이는 매크로가 없습니다</p>'}</div>`;
  const oMulti = (g, r) => { const j = OJ[g.includes(OC[r]) ? OC[r] : g[0]]; return `<div class="wr mu" data-row="${j.id}"><div class="wt" role="group" aria-label="${r === 'craft' ? '제작' : '채집'} 직업">${g.map(c => `<button type="button" data-oc="${r}|${c}" class="${c === j.id ? 'on' : ''}">${JG(c)}${OJ[c].n}</button>`).join('')}</div><div class="ws">${j.m.map(m => oMc(j.id, m)).join('')}</div></div>`; };
  const oSec = ([r, n], i) => { const cm = OW.common[r] || []; return `<section class="wsc r-${r}" style="--i:${i}"><h2>${n}</h2>${cm.length ? `<div class="wr"><div class="wn">${n} 모두</div><div class="ws">${cm.map(m => oMc(r, m)).join('')}</div></div>` : ''}${OG[r] ? OG[r].map(g => g.length > 1 ? oMulti(g, r) : oRow(OJ[g[0]])).join('') : OW.jobs.filter(j => j[2] === r).map(j => oRow(OJ[j[0]])).join('')}</section>`; };
  // 화면 전체 · fresh = 처음이거나 역할을 바꿨을 때(떠오르는 움직임)
  function wall(fresh) {
    const S = L => OW.roles.filter(x => L.includes(x[0])).map(oSec).join(''), ALL = `<section class="wsc r-all" style="--i:4"><h2>모든 직업</h2><div class="wr mu"><div class="ws">${OW.common.all.map(m => oMc('all', m)).join('')}</div></div></section>`, e = $('.jw');
    if (!$('.wf', e)) e.innerHTML = `<div class="wf" role="group" aria-label="역할">${[['', '전체'], ...OW.roles, ['all', '모든 직업']].map(x => `<button type="button" data-or="${x[0]}">${x[1]}</button>`).join('')}</div><div class="ww"></div>`;
    $$('.wf button', e).forEach(b => { b.classList.toggle('on', b.dataset.or === OR); b.setAttribute('aria-pressed', b.dataset.or === OR); }); glide($('.wf', e), 'or');
    const w = $('.ww', e); w.className = 'ww' + (OR ? ' one' : '') + (fresh ? ' in' : '');
    w.innerHTML = OR === 'all' ? `<div>${ALL}</div>` : OR ? `<div>${S([OR])}</div>` : `<div>${S(['tank', 'heal', 'melee'])}</div><div>${S(['range', 'cast', 'gath', 'craft'])}${ALL}</div>`;
    $$('.wt', w).forEach((g, i) => glide(g, 'wt' + g.getAttribute('aria-label'))); unfold(1);
  }
  const PH = /(&lt;[^&]+&gt;|지면조준끄기)/g;
  function oBody() {
    const m = oFind(OK), v = oVal(OK), n = nextSlot();
    const ln = m.b.map((l, i) => { const h = esc(l.replaceAll('{T}', v.w)).replace(PH, '<i class="ph">$1</i>').replace(/(&quot;.*?&quot;)/g, '<i class="qt">$1</i>').replace(/^(\/\S+)/, '<i class="cm">$1</i>').replace(/\{(\d)\}/g, (x, j) => /^\/아이콘/.test(l) ? `<span data-eo="${j}">${esc(v['e' + j] || m.ed[j])}</span>` : `<input type="text" data-ed="${j}" maxlength="12" value="${esc(v['e' + j])}" aria-label="바꿔 쓸 숫자" style="--w:${Math.max(2.2, m.ed[j].length * .75 + .8)}em">`); return `<div><b>${i + 1}</b><span>${h}</span></div>`; }).join('');
    return `<div class="wp"><h3>${esc(m.t)}</h3><p>${esc(m.why)}</p>${m.who && m.who.length > 1 ? `<div class="wh" role="group" aria-label="누구에게">${m.who.map(w => `<button type="button" data-ow="${esc(w)}" class="${w === v.w ? 'on' : ''}" aria-pressed="${w === v.w}">${esc(oWho(m, w))}</button>`).join('')}</div>` : ''}<div class="wcd">${ln}</div>${m.warn ? `<p class="wx">${esc(m.warn)}</p>` : ''}<div class="wo"><button type="button" class="qbtn dk" data-ocp>복사</button><button type="button" class="qbtn" data-opt${n < 0 ? ' disabled' : ''}>${n < 0 ? '빈 칸이 없습니다' : nn(n) + '번 칸에 꽂기'}</button></div></div>`;
  }
  const SCR = () => root.closest('.jgr-host') || document.scrollingElement, CALM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arrow = () => { const b = OK && $(`.wc[data-s="${OK}"]`), r = b && b.closest('.wr'), p = r && r.nextElementSibling && $('.wp', r.nextElementSibling); if (p) p.style.setProperty('--x', b.getBoundingClientRect().left + b.offsetWidth / 2 - r.getBoundingClientRect().left + 'px'); };
  // 고른 매크로를 그 줄 바로 아래에 펼침 (still = 움직임 없이)
  function unfold(still) {
    $$('.wc').forEach(x => { const on = x.dataset.s === OK; x.classList.toggle('on', on); x.setAttribute('aria-expanded', on); });
    const b = OK && $(`.wc[data-s="${OK}"]`), row = b && b.closest('.wr'), old = $('.wdx.on'); if (old && (!row || old.previousElementSibling !== row)) { old.classList.remove('on'); setTimeout(() => { if (!old.classList.contains('on')) old.remove(); }, 320); } if (!row) return;
    let d = row.nextElementSibling; if (!d || !d.classList.contains('wdx')) { d = document.createElement('div'); d.className = 'wdx'; row.after(d); }
    d.innerHTML = '<div>' + oBody() + '</div>'; arrow(); if (!still) void d.offsetHeight; d.classList.add('on');
    if (!still) setTimeout(() => { if (!root || !d.isConnected || !d.classList.contains('on')) return; const z = d.getBoundingClientRect(), H = innerHeight - (innerWidth < 1080 ? 60 : 0); if (z.bottom > H - 16) SCR().scrollBy({ top: Math.min(z.bottom - H + 24, z.top - 130), behavior: CALM() ? 'auto' : 'smooth' }); }, 300);
  }
  const putLab = () => { const b = $('.wdx.on [data-opt]'), n = nextSlot(); if (b) { b.disabled = n < 0; b.textContent = n < 0 ? '빈 칸이 없습니다' : nn(n) + '번 칸에 꽂기'; } };
  function oPut(k, n) {
    const m = oFind(k), b = BK.b[ST.bk], bk = ST.bk; if (n < 0 || b[n]) return; const a = k.split('/')[0], v = oVal(k), c = { t: m.s, i: m.ic, k: 'own', j: OJ[a] ? a : 'ALL', n: 0, m: 1, v: { id: k, ...(v.w ? { w: v.w } : {}), ...Object.fromEntries((m.ed || []).map((x, i) => ['e' + i, v['e' + i] || x])) } };
    b[n] = c; ST.sel = null; BKsave(); book(); putLab(); popIn(n);
    say(`${nn(n)}번 칸에 「${m.s}」${jo(m.s, '을', '를')} 꽂았습니다`, () => { if (BK.b[bk][n] && same(BK.b[bk][n], c)) delete BK.b[bk][n]; ST.sel = null; BKsave(); book(); putLab(); });
  }
  function openOwn(c) { const k = c.v.id, m = oFind(k); if (!m) { say('이제 없는 매크로입니다'); return; } OV[k] = { ...c.v }; delete OV[k].id; ST.old = 0; ST.g = 'job'; OR = ''; OK = k; const a = k.split('/')[0]; if (OJ[a] && OC[OJ[a].role]) if (a !== 'FSH') OC[OJ[a].role] = a; fabOpen(0); all(); toRow($(`.wc[data-s="${k}"]`)); }
  function toRow(e, flash) { const r = e && e.closest('.wr'); if (!r) return; const y = r.getBoundingClientRect(), s = SCR(); s.scrollBy({ top: y.top - Math.max(90, (innerHeight - y.height) * .3), behavior: 'auto' }); if (flash) { r.classList.remove('fl'); void r.offsetWidth; r.classList.add('fl'); } }
  function goAt(q) {
    if (!root || !q || q.k !== 'gear' || q.tab !== 'macro') return false; window.JamOpenAt = null; const j = OJ[q.job]; if (!j) return false;
    ST.old = 0; ST.g = 'job'; OR = ''; OK = ''; if (OC[j.role] && j.id !== 'FSH') OC[j.role] = j.id; all(); const el = root; toRow($(`.wr[data-row="${j.id}"] *`), 1); setTimeout(() => { if (root === el) toRow($(`.wr[data-row="${j.id}"] *`)); }, 480); return true;
  }
  function fab() { const n = Object.keys(BK.b[ST.bk]).length, L = Object.values(BK.b[ST.bk]).slice(-3); $('.fb', FAB).innerHTML = `${L.length ? `<span class="st">${L.map(c => `<img src="${c.c ? ICO(c.i) : IC(c.i)}" alt="">`).join('')}</span>` : ''}<span>내 매크로 책</span><em>${n} / 100</em>`; }
  function fabOpen(on) { FAB.classList.toggle('on', !!on); $('.fb', FAB).setAttribute('aria-expanded', !!on); if (!on && ST.mv != null) { ST.mv = null; book(); } if (on) glide($('.qseg', BKE), 'bk', 1); }
  function refit() { if (!root) return; glide($('.jm-gr'), 'gr', 1); if (!wallOn()) return; glide($('.wf'), 'or', 1); $$('.wt').forEach(g => glide(g, 'wt' + g.getAttribute('aria-label'), 1)); arrow(); }
  function oInput(e) { const i = e.target.dataset && e.target.dataset.ed; if (i == null || !OK) return; const x = e.target.value.replace(/[<>"{}\/]/g, '').trim(); oVal(OK)['e' + i] = x || oFind(OK).ed[i]; $$('.wdx.on [data-eo="' + i + '"]').forEach(s => { s.textContent = x || oFind(OK).ed[i]; }); }
  function wallClick(b, d) {
    if ('or' in d) { if (d.or !== OR) { OR = d.or; if (OR && OK && oRole(OK) !== OR) OK = ''; wall(1); book(); } return true; }
    if (d.oc) { const [r, c] = d.oc.split('|'); if (OC[r] === c) return true; OC[r] = c; if (OK && b.closest('.wr').querySelector('.wc.on')) { const n = c + '/' + OK.split('/')[1]; OK = oFind(n) ? n : ''; } wall(); book(); const f = $(`[data-oc="${d.oc}"]`); if (f) f.focus({ preventScroll: true }); return true; }
    if (d.s) { OK = OK === d.s ? '' : d.s; unfold(); book(); return true; }
    if ('ow' in d) { oVal(OK).w = d.ow; unfold(1); const f = $$('.wdx.on [data-ow]').find(x => x.dataset.ow === d.ow); if (f) f.focus({ preventScroll: true }); return true; }
    if ('ocp' in d) { copy(oPart(OK, oVal(OK)), b, 'ko'); return true; }
    if ('opt' in d) { oPut(OK, nextSlot()); return true; }
    if ('fab' in d) { fabOpen(!FAB.classList.contains('on')); return true; }
    if (d.n && ST.mv == null) { const i = +d.n, c = BK.b[ST.bk][i]; if (c) { ST.sel = i; const p = cellPart(c); book(); if (p) copy(p, null, c.l === 'en' ? 'en' : 'ko'); else say('이제 없는 매크로입니다'); } else if (OK) oPut(OK, i); else say('먼저 매크로를 하나 골라 주세요'); const f = $(`.g100 [data-n="${i}"]`, BKE); if (f) f.focus({ preventScroll: true }); return true; }
    if (d.b) { ST.bk = +d.b; ST.sel = ST.mv = null; keep(); book(); putLab(); return true; }
    return false;
  }

  let DG = null;
  function drag(e) {
    const b = e.target.closest && e.target.closest('.g100 [data-n]');
    if (e.type === 'dragstart') { if (!b || !BK.b[ST.bk][b.dataset.n]) return; DG = +b.dataset.n; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); } catch (x) {} return; }
    if (DG == null) return; if (e.type === 'dragend') { DG = null; $$('.g100 .over', BKE).forEach(x => x.classList.remove('over')); return; }
    if (e.type === 'dragover') { if (b) { e.preventDefault(); $$('.g100 .over', BKE).forEach(x => x !== b && x.classList.remove('over')); b.classList.add('over'); } return; }
    if (e.type === 'drop' && b) { e.preventDefault(); swap(DG, +b.dataset.n); DG = null; book(); aimShow(); }
  }
  function all() {
    closePop(); keep(); nav(); const w = wallOn(), home = w ? $('.bkp', FAB) : $('.jm-res'); if (BKE.parentNode !== home) home.appendChild(BKE); FAB.hidden = !w; if (!w) FAB.classList.remove('on');
    if (w) { stop(); halt(); wall(1); book(); return; } sayIt(); make(); book(); aimShow();
  }
  const away = e => { if (POP && !POP.el.contains(e.target) && !POP.at.contains(e.target)) closePop(); if (FAB && FAB.classList.contains('on') && !LAY.contains(e.target)) fabOpen(0); }, esck = e => { if (e.key === 'Escape') { const s = LAY && $('.sheet.on', LAY); if (POP) closePop(); else if (s) s.classList.remove('on'); else if (ST.mv != null) { ST.mv = null; book(); } else if (FAB && FAB.classList.contains('on')) fabOpen(0); else if (wallOn() && OK && !/^(input|textarea)$/i.test(e.target.tagName)) { OK = ''; unfold(); } else return; e.stopPropagation(); } }, up = () => { PEN = null; };
  function start(el) {
    root = el; LAY = document.createElement('div'); LAY.className = 'jmc jm-lay'; LAY.innerHTML = '<aside class="jm-fab" aria-label="내 매크로 책" hidden><div class="bkp"></div><button type="button" class="fb" data-fab aria-expanded="false"></button></aside>'; document.body.appendChild(LAY); FAB = $('.jm-fab', LAY);
    el.innerHTML = `<div class="jm-top"><div class="qseg jm-gr" role="group" aria-label="무슨 매크로"></div></div><nav class="jm-kd" aria-label="무엇을 할지"></nav><p class="jm-say"></p><section class="jm-res"><div class="qcard jm-mac"></div><aside class="qcard jm-bk" aria-label="내 매크로 책"></aside><div class="jm-side"></div></section><div class="jw"></div>`; BKE = $('.jm-bk');
    for (const x of [el, FAB]) { x.addEventListener('click', click); for (const t of ['dragstart', 'dragover', 'drop', 'dragend']) x.addEventListener(t, drag); }
    el.addEventListener('input', oInput); addEventListener('resize', refit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root === el) refit(); });
    addEventListener('pointerdown', away, true); addEventListener('keydown', esck, true); addEventListener('pointerup', up);
    const q = window.JamOpenAt; if (!goAt(q)) all(); BKload(() => { if (root) { book(); if (wallOn()) putLab(); aimShow(); } }, say);
  }
  function end() { stop(); halt(); closePop(); removeEventListener('pointerdown', away, true); removeEventListener('keydown', esck, true); removeEventListener('pointerup', up); removeEventListener('resize', refit); if (LAY) LAY.remove(); LAY = root = BKE = FAB = null; ST.mv = null; }
  function say(t, undo) { let e = $('.jm-toast', LAY); if (!e) { e = document.createElement('div'); e.className = 'jm-toast'; e.setAttribute('role', 'status'); LAY.appendChild(e); void e.offsetWidth; } e.innerHTML = `<span>${esc(t)}</span>${undo ? '<button type="button">되돌리기</button>' : ''}`; if (undo) $('button', e).onclick = () => { e.classList.remove('on'); undo(); }; e.classList.add('on'); clearTimeout(TT); TT = setTimeout(() => e.classList.remove('on'), undo ? 5000 : 1900); }
  return { start, end, goAt, reload: () => BKload(() => { if (root) { book(); aimShow(); } }), T: { K, GR, kindsOf, values, build, setVal, tr: l => { LANG = 'en'; const x = tr(l); LANG = 'ko'; return x; }, MAXC, D } };
  }

  let A = null, AP = null, on = null;
  function css() { if (document.getElementById('jmc-css')) return; const st = document.createElement('style'); st.id = 'jmc-css'; st.textContent = `
.jmc{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--g:#4c4190;--gd:#b9aef5;--pp:#fff;--bx:#ffffffe6;--fld:#fff;--hv:#f3f0fb;--on:#e9e4fa;--tk:#efecf7;--cell:#f0edf7;--cn:#a59dbf;--dk:#221d3d;--dkt:#fff;--say:#5b5577;--cm:#5a3fd0;--ph:#0f7f8f;--qt:#a0432f;color:var(--ink);font:500 14px/20px 'Pretendard Variable',Pretendard,system-ui,sans-serif;word-break:keep-all}
.jmc *{box-sizing:border-box}.jmc button,.jmc input{font:inherit;color:inherit}.jmc button{cursor:pointer;border:0;background:none;padding:0}.jmc img{display:block}
.jmc button:focus-visible,.jmc input:focus-visible,.jmc [tabindex]:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jmc .jm-top{display:flex;justify-content:flex-start;margin:0 0 14px}
.jmc .qseg{display:inline-flex;gap:2px;padding:4px;border-radius:99px;background:var(--bx);border:1px solid var(--line)}
.jmc .qseg button{display:inline-flex;align-items:center;justify-content:center;height:34px;line-height:34px;padding:0 15px;border-radius:99px;font-weight:700;font-size:13.5px;color:var(--say);white-space:nowrap;transition:background .15s,color .15s}
.jmc .qseg button:hover{background:var(--hv)}.jmc .qseg button.on{background:var(--g);color:#fff}
.jmc .gl{position:absolute;left:0;top:0;z-index:0;border-radius:99px;pointer-events:none;transition:transform .26s cubic-bezier(.3,.8,.3,1),width .26s cubic-bezier(.3,.8,.3,1),height .26s,background .26s}.jmc .jm-gr,.jmc .jm-bk .qseg{position:relative}.jmc .jm-gr button,.jmc .jm-bk .qseg button{position:relative;z-index:1}.jmc .jm-gr .gl{background:var(--g)}.jmc .jm-gr button.on,.jmc .jm-bk .qseg.s button.on{background:transparent;box-shadow:none}.jmc .jm-bk .qseg .gl{background:var(--fld);box-shadow:0 1px 4px #3a2f6e22}
.jmc .qseg.s{padding:3px;background:var(--tk);border-color:var(--tk)}.jmc .qseg.s button{height:26px;line-height:26px;padding:1px 11px 0;font-size:12.5px}.jmc .qseg.s button.on{background:var(--fld);color:var(--ink);box-shadow:0 1px 4px #3a2f6e22}
.jmc .qchip{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;line-height:28px;padding:1px 12px 0;border-radius:99px;border:1px solid var(--line);background:var(--bx);font-weight:650;font-size:13px;white-space:nowrap;transition:background .15s,border-color .15s}
.jmc .qchip:hover{border-color:#bdb2e2}.jmc .qchip.on{background:color-mix(in srgb,var(--g) 12%,var(--fld));border-color:color-mix(in srgb,var(--g) 45%,var(--fld));color:var(--g)}
.jmc .qbtn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;line-height:36px;padding:0 17px;border-radius:12px;background:var(--fld);border:1px solid var(--line);font-weight:700;font-size:14px;white-space:nowrap;transition:background .15s,border-color .15s,transform .1s}
.jmc .qbtn:hover{border-color:#bdb2e2}.jmc .qbtn:active{transform:translateY(1px)}.jmc .qbtn.dk{background:var(--dk);border-color:var(--dk);color:var(--dkt)}.jmc .qbtn.did{background:var(--ok);border-color:var(--ok);color:#fff}
.jmc .qbtn.sm{height:32px;line-height:30px;border-radius:10px;padding:1px 13px 0;font-size:13px}.jmc .qbtn[disabled]{opacity:.45;pointer-events:none}.jmc .qbtn svg{margin-top:-1px}
.jmc .link{font-weight:650;color:var(--sub);text-decoration:underline;text-decoration-color:#a59dbf80;text-underline-offset:4px;white-space:nowrap}.jmc .link:hover{color:var(--ink)}
.jmc .qcard{background:var(--bx);border:1px solid var(--line);border-radius:18px}
.jmc .jm-kd{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.jmc .jm-kd:empty{display:none}
.jmc .jm-say{min-height:104px;margin:0;font:700 33px/52px 'Gowun Batang',serif;letter-spacing:-.035em;color:var(--say)}
.jmc .jm-say .w{display:inline;padding:0 3px 1px;color:var(--g);cursor:pointer;background:linear-gradient(var(--g),var(--g)) 0 calc(100% - 3px)/100% 2px no-repeat;transition:background .15s;border-radius:6px 6px 0 0;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.jmc .jm-say .w:hover,.jmc .jm-say .w.opn{background-color:color-mix(in srgb,var(--g) 13%,transparent)}
.jmc .jm-say .w img{display:inline-block;width:32px;height:32px;object-fit:contain;vertical-align:-6px;margin-right:6px;border-radius:7px}.jmc .jm-say .sh1{white-space:nowrap}
.jmc .jm-say input{width:var(--n,3.2em);font:inherit;letter-spacing:-.02em;border:0;border-bottom:2px solid var(--g);background:none;color:var(--g);text-align:center;padding:0;height:42px;border-radius:0;outline-offset:4px;-moz-appearance:textfield}.jmc input::-webkit-outer-spin-button,.jmc input::-webkit-inner-spin-button{appearance:none;margin:0}
.jmc .jm-say .w.gw{display:inline-block;background-image:none;padding:0 6px;vertical-align:top;line-height:52px}
.jmc .mini{display:inline-grid;grid-template-columns:repeat(11,9px);gap:1px;vertical-align:middle;margin-left:4px}.jmc .mini b{width:9px;height:9px;border-radius:2px;background:#a59dbf50}.jmc .mini b.on{background:var(--g)}
.jmc .jm-res{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.72fr) 336px;grid-template-areas:"m s b";gap:16px;margin-top:14px;height:540px}
.jmc .jm-mac{grid-area:m;padding:14px 16px 14px;display:flex;flex-direction:column;min-height:0;min-width:0}.jmc .jm-side{grid-area:s;display:flex;flex-direction:column;min-width:0;min-height:0}.jmc .jm-bk{grid-area:b;padding:14px 16px;min-height:0}
.jmc .mh{display:flex;align-items:center;gap:11px;margin-bottom:8px}.jmc .mh>img{width:40px;height:40px;border-radius:8px;object-fit:contain;flex:none}.jmc .mt0{min-width:0}.jmc .mh h2{margin:0;font:700 17px/22px 'Pretendard Variable',Pretendard,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jmc .mh small{display:block;color:var(--sub);font-size:12.5px;line-height:17px;white-space:nowrap}.jmc .mh .r{margin-left:auto;flex:none}
.jmc .pts{display:flex;gap:5px;margin-bottom:6px;flex-wrap:wrap}.jmc .pts .qchip{height:26px;line-height:24px;padding:1px 11px 0;font-size:12.5px;font-variant-numeric:tabular-nums}
.jmc .code{flex:1;overflow:auto;margin:0 -6px;font-size:13.5px;line-height:22px;min-height:0}
.jmc .ln{display:grid;grid-template-columns:30px 1fr;min-height:24px;align-items:start;border-radius:6px}.jmc .ln:hover{background:var(--hv)}.jmc .ln .no{color:var(--cn);font-size:11.5px;text-align:right;padding-right:10px;font-variant-numeric:tabular-nums;user-select:none}.jmc .ln code{font:inherit;padding:1px 0;overflow-wrap:anywhere;min-width:0;background:none;color:inherit}
.jmc .ln i{font-style:normal}.jmc .ln .cm{color:var(--cm);font-weight:700}.jmc .ln .ph{color:var(--ph)}.jmc .ln .qt{color:var(--qt)}.jmc .ln.ov code{text-decoration:underline wavy #d33}
.jmc .ln.gh{pointer-events:none}.jmc .ln.gh .no{opacity:.5}.jmc .ln.gh::after{content:'';border-bottom:1px dashed var(--line);margin-top:22px}
.jmc .mf{display:flex;gap:8px;padding-top:12px}.jmc .mf .qbtn{flex:1}
.jmc .chat{background:#1d1933f2;border-radius:18px 18px 0 0;color:#f2f0fb;padding:12px 14px;overflow:auto;flex:1;min-height:0}.jmc .chat.bt{display:flex;flex-direction:column}.jmc .chat.bt .lg:first-child{margin-top:auto}
.jmc .lg{display:grid;grid-template-columns:38px 1fr;gap:6px;color:var(--c);line-height:22px;font-size:13.5px}.jmc .lg p{margin:0;overflow-wrap:anywhere}.jmc .lg time{color:#8f88b3;font-size:11.5px;text-align:right;padding-right:4px;white-space:nowrap}.jmc .lg b{font-weight:700;margin-right:7px}.jmc .lg b::after{content:' :'}.jmc .lg.sy{color:#b3aecd}.jmc .lg u{text-decoration:none;margin-left:7px;padding:1px 7px 0;border-radius:99px;font-size:11px;background:#ffffff1c;color:#ddd8f3;white-space:nowrap;display:inline-block;height:18px;line-height:18px}
.jmc .chat.run .lg{opacity:.16;transition:opacity .2s}.jmc .chat.run .lg.go{opacity:1}
.jmc .sd{display:flex;align-items:center;gap:8px;padding:9px 12px;background:#2a2547;border-radius:0 0 18px 18px;color:#cfcae6;font-size:12.5px}.jmc .sd .qbtn{background:#ffffff1a;border-color:#ffffff24;color:#fff}.jmc .sd span{margin-left:auto;white-space:nowrap}
.jmc .jm-side.cr .chat{background:var(--bx);border:1px solid var(--line);border-bottom:0;color:var(--ink);padding:16px 18px}.jmc .jm-side.cr .chat:only-child{border-bottom:1px solid var(--line);border-radius:18px;flex:none}.jmc .jm-side.cr .sd{background:var(--tk);color:var(--sub);border:1px solid var(--line);border-top:0}.jmc .jm-side.cr .sd .qbtn{background:var(--fld);border-color:var(--line);color:var(--ink)}
.jmc .wd{margin-top:12px;flex:none;max-height:214px;padding:13px 16px;overflow:auto}.jmc .wd h3{margin:0 0 7px;font:700 14px/20px 'Pretendard Variable',Pretendard,sans-serif}.jmc .wd dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 14px;font-size:13px;line-height:20px}.jmc .wd dt{color:var(--cm);font-weight:700;white-space:nowrap}.jmc .wd dt.p{color:var(--ph)}.jmc .wd dd{margin:0}.jmc .wd p{margin:8px 0 0;padding-top:8px;border-top:1px solid var(--line);color:var(--sub);font-size:13px}.jmc .wd p:first-child{margin:0;padding:0;border:0}
.jmc .jm-rq{margin:0 0 10px;display:flex;flex-wrap:wrap;gap:2px 12px;font-size:13px;color:var(--sub)}.jmc .jm-rq span{white-space:nowrap}.jmc .jm-rq em{font-style:normal;color:#b4541a;flex-basis:100%}.jmc .qres{margin:0 0 8px;font-weight:700;font-size:16px;line-height:22px}.jmc .qres.ok{color:var(--ok)}
.jmc .mt{display:grid;grid-template-columns:74px 1fr auto;align-items:center;gap:10px;height:28px;font-weight:650;white-space:nowrap;font-variant-numeric:tabular-nums}.jmc .mt span{color:var(--sub);font-size:13px}.jmc .mt em{font-style:normal;font-size:13px}
.jmc .qbar{height:8px;border-radius:9px;background:var(--tk);overflow:hidden}.jmc .qbar i{display:block;height:100%;border-radius:9px;background:var(--c,var(--g));transition:width .25s}
.jmc .sq{display:flex;flex-wrap:wrap;gap:5px;margin-top:12px}.jmc .sq img{width:32px;height:32px;border-radius:7px}.jmc .sq span{opacity:.16;transition:opacity .2s}.jmc .sq .go{opacity:1}
.jmc .jm-wait{color:var(--sub);padding:18px 4px}.jmc .jm-wait p{margin:0 0 12px}.jmc .jm-wait .qbar{max-width:340px;margin-bottom:16px}
.jmc .bh{display:flex;align-items:center;gap:8px;width:100%;margin-bottom:11px;cursor:default;text-align:left}.jmc .bh h3{margin:0;font:700 15px/22px 'Pretendard Variable',Pretendard,sans-serif;white-space:nowrap}.jmc .bh span{margin-left:auto;color:var(--sub);font-size:12.5px;white-space:nowrap}.jmc .bh i{display:none}
.jmc .g100{display:grid;grid-template-columns:repeat(10,1fr);gap:3px;margin-top:11px}.jmc .g100 button{aspect-ratio:1;border-radius:6px;background:var(--cell);color:var(--cn);font-size:10px;line-height:1;font-weight:600;font-variant-numeric:tabular-nums;overflow:hidden;position:relative}.jmc .g100 button:hover{box-shadow:0 0 0 1.5px var(--pri)}.jmc .g100 button.on{box-shadow:0 0 0 2px var(--g)}.jmc .g100 button.aim{box-shadow:0 0 0 2px var(--g);color:var(--g)}.jmc .g100 button.over{box-shadow:0 0 0 2.5px var(--pri)}.jmc .g100.mv button:not(.from){box-shadow:0 0 0 1px var(--line)}.jmc .g100.mv button:hover{box-shadow:0 0 0 2px var(--pri)}.jmc .g100 .from{opacity:.4}.jmc .g100 img{width:100%;height:100%;object-fit:contain}
.jmc .g100 .new{animation:jmnew .45s ease-out}@keyframes jmnew{from{transform:scale(1.7);opacity:0}}
.jmc .sl{min-height:84px;margin-top:11px}.jmc .hint{margin:0;color:var(--sub);font-size:13px}.jmc .s1{display:flex;align-items:center;gap:9px}.jmc .s1 img{width:34px;height:34px;border-radius:7px;object-fit:contain}.jmc .s1 div{min-width:0}.jmc .s1 b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jmc .s1 small{display:block;color:var(--sub);font-size:12px;line-height:16px;white-space:nowrap}.jmc .s2{display:flex;gap:5px;margin-top:9px}.jmc .s2 .qbtn{padding-left:10px;padding-right:10px;gap:5px}.jmc .s2 .dk{flex:1}
.jmc .bf{display:flex;align-items:center;gap:10px;margin-top:9px;padding-top:9px;border-top:1px solid var(--line);font-size:12.5px;color:var(--sub);white-space:nowrap}.jmc .bf .link{margin-left:auto}.jmc .bad{color:#c2410c}
.jmc .pop{position:fixed;z-index:2147483200;max-width:min(440px,calc(100vw - 20px));max-height:min(430px,calc(100vh - 20px));overflow:auto;padding:8px;border-radius:16px;background:var(--pp);border:1px solid var(--line);box-shadow:0 18px 50px #2a205040;animation:jmpop .14s}@keyframes jmpop{from{opacity:0;transform:translateY(-4px)}}
.jmc .ops{display:grid;gap:2px;min-width:170px}.jmc .ops.wide{grid-template-columns:1fr 1fr;width:330px;max-width:100%}.jmc .ops.ses{grid-template-columns:repeat(3,1fr);width:260px}.jmc .ops.ses .op:first-child{grid-column:1/-1}
.jmc .op{display:flex;align-items:center;gap:9px;min-height:36px;padding:3px 10px;border-radius:10px;text-align:left;white-space:nowrap;font-weight:600}.jmc .op:hover{background:var(--hv)}.jmc .op.on{background:var(--dk);color:var(--dkt)}.jmc .op img{width:26px;height:26px;border-radius:5px;object-fit:contain}.jmc .op small{margin-left:auto;font-size:11.5px;opacity:.65;font-weight:500}
.jmc .pin{display:flex;gap:6px;align-items:center}.jmc .pin input{height:36px;border:1px solid var(--line);border-radius:10px;padding:0 11px;background:var(--fld);min-width:0}.jmc .pin input[type=text]{width:300px;flex:1}.jmc .pin input[type=time]{width:130px}.jmc .pch{display:flex;gap:5px;margin-top:7px;flex-wrap:wrap}
.jmc .cf{padding:6px 8px}.jmc .cf p{margin:0 0 10px}.jmc .cf div{display:flex;gap:6px}
.jmc .pop.jobs{padding:12px 14px;max-width:min(470px,calc(100vw - 20px))}.jmc .jr{display:flex;align-items:center;gap:4px;margin:3px 0}.jmc .jr em{font-style:normal;width:46px;color:var(--sub);font-size:12px;font-weight:700;white-space:nowrap}.jmc .jb1{display:grid;justify-items:center;gap:1px;width:62px;padding:4px 0 3px;border-radius:10px;font-size:11px;line-height:15px;white-space:nowrap;font-weight:600}.jmc .jb1 img{width:32px;height:32px}.jmc .jb1:hover{background:var(--hv)}.jmc .jb1.on{background:var(--on)}
.jmc .pop.items{width:400px}.jmc .cjs{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0}.jmc .cjs .qchip{height:28px;line-height:26px;padding:1px 9px 0;font-size:12px}.jmc .its{height:270px;overflow:auto}
.jmc .it{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;padding:3px 8px;border-radius:10px;text-align:left;white-space:nowrap;font-weight:650}.jmc .it img{width:32px;height:32px;border-radius:6px;flex:none}.jmc .it span{overflow:hidden;text-overflow:ellipsis}.jmc .it small{margin-left:auto;color:var(--sub);font-weight:500;font-size:12px;flex:none}.jmc .it:hover{background:var(--hv)}.jmc .it.on{background:var(--on)}.jmc .no1{margin:12px 8px;color:var(--sub)}.jmc .more{display:block;margin:8px auto}
.jmc .gd{display:grid;grid-template-columns:repeat(11,26px);gap:2px;padding:4px;touch-action:none;user-select:none}.jmc .gd button{width:26px;height:26px;border-radius:5px;background:var(--cell)}.jmc .gd button:hover{background:#a59dbf60}.jmc .gd button.on{background:var(--g)}.jmc .gdt{display:flex;gap:4px;padding:6px 4px 2px}
.jmc .sheet{position:fixed;inset:0;z-index:2147483300;display:grid;place-items:center;padding:16px;background:#1d193366;opacity:0;visibility:hidden;transition:.18s}.jmc .sheet.on{opacity:1;visibility:visible}.jmc .sh{width:min(920px,100%);max-height:100%;overflow:auto;background:var(--pp);border-radius:22px;padding:24px 28px}.jmc .shh{display:flex;align-items:center;justify-content:space-between}.jmc .sh h2{margin:0;font:700 26px/34px 'Gowun Batang',serif;letter-spacing:-.03em}.jmc .x{width:36px;height:36px;border-radius:50%;background:var(--tk);font-size:14px}
.jmc .sh ol{list-style:none;margin:18px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.jmc .sh li{display:grid;gap:4px;align-content:start}.jmc .sh li b{font-size:15px;margin-top:8px}.jmc .sh li span{color:var(--sub);font-size:13px}.jmc .sh svg{width:100%;background:var(--tk);border-radius:14px}.jmc .sh .sw{fill:var(--fld);stroke:#a59dbf80}.jmc .sh .sl1{fill:#a59dbf60}.jmc .sh .sp{fill:#6d4fe0}.jmc .sh .sa{fill:none;stroke:#6d4fe0;stroke-width:2;stroke-dasharray:3 3}.jmc .shn{margin:18px 0 0;padding-top:14px;border-top:1px solid var(--line);color:var(--sub);font-size:13px}
.jmc .jm-toast{position:fixed;left:50%;bottom:34px;z-index:2147483400;transform:translate(-50%,16px);display:flex;align-items:center;gap:12px;height:40px;line-height:40px;padding:0 20px;border-radius:99px;background:#221d3df2;color:#fff;font-weight:650;font-size:13.5px;white-space:nowrap;opacity:0;visibility:hidden;transition:.2s}.jmc .jm-toast.on{opacity:1;visibility:visible;transform:translate(-50%,0)}.jmc .jm-toast button{color:#c9bdff;font-weight:700}
.jmc:not(.wallv)>.jw,.jmc.wallv>.jm-kd,.jmc.wallv>.jm-say,.jmc.wallv>.jm-res{display:none}.jmc.wallv .jm-top{margin-bottom:0}
.jmc .jw{--wl:#dfd9ee;--pn:#fff;letter-spacing:-.01em;line-height:22px;padding-bottom:70px}.jmc .jw button{white-space:nowrap}
.jmc .r-tank{--rc:#3f5fc4}.jmc .r-heal{--rc:#3d8a4c}.jmc .r-melee{--rc:#b14444}.jmc .r-range{--rc:#a85a2c}.jmc .r-cast{--rc:#8d3f8e}.jmc .r-gath{--rc:#5d7a2e}.jmc .r-craft{--rc:#6b6480}.jmc .r-all{--rc:#4a3b8f}
.jmc .wf{position:relative;display:flex;gap:18px;margin-top:20px;border-bottom:1px solid var(--wl)}.jmc .wf button{height:38px;line-height:38px;padding:0 1px;font-weight:700;font-size:14.5px;color:var(--sub);transition:color .2s}.jmc .wf button:hover,.jmc .wf button.on{color:var(--ink)}.jmc .wf .gl{top:auto;bottom:-1px;height:2.5px!important;border-radius:0;background:var(--pri);transform-origin:0 0}
.jmc .ww{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 46px;margin-top:22px;align-items:start}.jmc .ww.one{grid-template-columns:minmax(0,760px)}
.jmc .wsc{margin-bottom:26px}.jmc .ww.in .wsc{animation:jmup .24s ease-out calc(var(--i)*35ms) backwards}@keyframes jmup{from{opacity:0;transform:translateY(6px)}}.jmc .wsc h2{margin:0 0 4px;font:700 21px/30px 'Gowun Batang',serif;letter-spacing:-.03em;color:var(--rc)}
.jmc .wr{display:grid;grid-template-columns:104px minmax(0,1fr);gap:10px;align-items:start;padding:11px 0 9px;border-top:1px solid var(--wl)}.jmc .wr.mu{grid-template-columns:minmax(0,1fr)}.jmc .wr.fl{animation:jmfl 1.8s ease-out}@keyframes jmfl{0%,45%{background:color-mix(in srgb,var(--pri) 13%,transparent);box-shadow:0 0 0 8px color-mix(in srgb,var(--pri) 13%,transparent);border-radius:10px}}
.jmc .wn{display:flex;align-items:center;gap:8px;height:46px;font-weight:750;font-size:14px;letter-spacing:-.03em;white-space:nowrap}.jmc .wn img{width:32px;height:32px}
.jmc .wt{position:relative;display:flex;flex-wrap:wrap;gap:2px}.jmc .wt button{position:relative;z-index:1;display:flex;align-items:center;gap:6px;height:36px;padding:0.5px 8px 0 4px;border-radius:10px;font-weight:650;font-size:13px;color:var(--say);transition:color .2s}.jmc .wt button:hover{color:var(--ink)}.jmc .wt button.on{color:var(--ink)}.jmc .wt img{width:26px;height:26px}.jmc .wt .gl{border-radius:10px;background:var(--pn);box-shadow:0 0 0 1px #cbbff2}
.jmc .ws{display:flex;flex-wrap:wrap;gap:6px 2px}
.jmc .wc{width:64px;text-align:center;font-size:11.5px;line-height:17px;font-weight:600;letter-spacing:-.055em;color:var(--say)}.jmc .wc span{display:block;margin:0 -9px}.jmc .wc img{width:46px;height:46px;margin:0 auto 3px;border-radius:10px;transition:transform .16s,box-shadow .16s}.jmc .wc:hover img{transform:translateY(-2px);box-shadow:0 5px 12px #221d3d33}.jmc .wc.on{color:var(--g);font-weight:750}.jmc .wc.on img{box-shadow:0 0 0 2px var(--pn),0 0 0 4.5px var(--pri)}
.jmc .we{margin:0;padding:13px 0 13px 9px;color:var(--sub);font-size:13px;line-height:20px}
.jmc .wdx{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s cubic-bezier(.3,.8,.3,1)}.jmc .wdx.on{grid-template-rows:1fr}.jmc .wdx>div{overflow:hidden;min-height:0;margin:0 -30px;padding:0 30px;visibility:hidden;transition:visibility .28s}.jmc .wdx.on>div{visibility:visible}
.jmc .wp{position:relative;margin:7px 0 22px;background:var(--pn);border-radius:16px;box-shadow:0 0 0 1px var(--line),0 8px 20px #221d3d12;padding:17px 18px 18px}.jmc .wp::before{content:'';position:absolute;top:-6px;left:var(--x,150px);width:13px;height:13px;margin-left:-6px;background:var(--pn);rotate:45deg;box-shadow:-1px -1px 0 var(--line)}
.jmc .wp h3{margin:0;font:750 16.5px/24px 'Pretendard Variable',Pretendard,sans-serif;letter-spacing:-.02em}.jmc .wp p{margin:0;color:var(--say);font-size:13.5px;line-height:22px}.jmc .wp .wx{margin-top:9px;font-size:12.5px;line-height:20px}
.jmc .wh{display:flex;flex-wrap:wrap;gap:5px;margin:12px 0 4px}.jmc .wh button{display:inline-flex;align-items:center;justify-content:center;height:26px;line-height:24px;padding:0.5px 10px 0;border-radius:99px;border:1px solid var(--line);background:var(--pn);font-weight:650;font-size:12.5px;color:var(--say);transition:.15s}.jmc .wh button:hover{border-color:#b9ade3}.jmc .wh button.on{background:var(--on);border-color:#b7a6ee;color:var(--g)}
.jmc .wcd{margin-top:8px;font-size:13.5px;line-height:25px;font-variant-numeric:tabular-nums}.jmc .wcd div{display:flex;gap:12px;border-bottom:1px dashed var(--line)}.jmc .wcd div:last-child{border:0}.jmc .wcd b{flex:none;width:16px;text-align:right;font-weight:500;font-size:11.5px;color:var(--cn);user-select:none}.jmc .wcd span{min-width:0;overflow-wrap:anywhere}.jmc .wcd i{font-style:normal}.jmc .wcd .cm{color:var(--cm);font-weight:700}.jmc .wcd .qt{color:var(--qt)}.jmc .wcd .ph{color:var(--ph);font-weight:600}
.jmc .wcd input{width:var(--w,2.4em);height:21px;padding:0;border:0;border-bottom:2px solid var(--g);border-radius:4px 4px 0 0;background:var(--hv);color:var(--g);font-weight:700;text-align:center}
.jmc .wo{display:flex;gap:7px;margin-top:14px}.jmc .wo .qbtn{flex:1;height:36px;line-height:34px;border-radius:11px;font-size:13.5px;letter-spacing:-.01em}.jmc .qbtn.did.did{background:var(--ok);border-color:var(--ok);color:#fff}
.jmc .jm-fab{position:fixed;right:28px;bottom:26px;z-index:58;letter-spacing:-.01em}.jmc .jm-fab[hidden]{display:none}.jmc .fb{display:flex;align-items:center;gap:9px;height:48px;padding:0 18px;border-radius:99px;background:#221d3d;color:#fff;font-weight:700;font-size:14px;white-space:nowrap;box-shadow:0 10px 28px #221d3d40}.jmc .fb>span,.jmc .fb em{line-height:20px}.jmc .fb em{font-style:normal;font-variant-numeric:tabular-nums;color:#cbbdfb}.jmc .fb .st{display:flex;padding:0}.jmc .fb .st img{width:26px;height:26px;border-radius:7px;margin-left:-9px;box-shadow:0 0 0 2px #221d3d}.jmc .fb .st img:first-child{margin-left:0}
.jmc .bkp{position:absolute;right:0;bottom:58px;width:372px;max-width:calc(100vw - 32px);max-height:calc(100vh - 110px);overflow:auto;background:var(--pp);border-radius:20px;padding:17px;box-shadow:0 0 0 1px var(--line),0 22px 60px #221d3d33;transform-origin:100% 100%;transition:.2s;opacity:0;visibility:hidden;transform:scale(.95) translateY(8px)}.jmc .jm-fab.on .bkp{opacity:1;visibility:visible;transform:none}
.jmc .bkp .jm-bk{padding:0;border:0;background:none;border-radius:0}.jmc .bkp .bh{display:none}.jmc .bkp .bb{display:block!important}.jmc .bkp .g100{gap:4px}.jmc .bkp .g100 button{border-radius:7px;font-size:11px;padding-top:.5px}.jmc .bkp .sl{min-height:0}.jmc .bkp .g100 .nx{box-shadow:inset 0 0 0 1.5px #a897e6;color:var(--g)}.jmc .bkp .g100 .cur{box-shadow:0 0 0 2px var(--pri)}.jmc .bkp .hint{font-size:12.5px;line-height:20px}
@media(max-width:1080px){.jmc .ww{grid-template-columns:minmax(0,760px)}}
@media(max-width:760px){.jmc .wf{gap:16px;overflow-x:auto;margin:12px -16px 0;padding:0 16px;scrollbar-width:none}.jmc .wf::-webkit-scrollbar{display:none}.jmc .wf .gl{bottom:0}.jmc .wf button{flex:none}.jmc .ww,.jmc .ww.one{margin-top:16px;grid-template-columns:minmax(0,1fr)}.jmc .wr{grid-template-columns:94px minmax(0,1fr);gap:6px}.jmc .wn{gap:6px;font-size:13px;letter-spacing:-.045em}.jmc .wn img{width:28px;height:28px}.jmc .ws{gap:6px 0}.jmc .wp{padding:15px 14px}.jmc .wdx>div{margin:0 -16px;padding:0 16px}.jmc .jm-fab{right:16px;bottom:16px}}
@media(max-width:1280px){.jmc .jm-res{height:auto;grid-template-columns:minmax(0,1fr) 336px;grid-template-areas:"m b" "s s"}.jmc .jm-mac{height:540px}.jmc .jm-side{height:auto}.jmc .jm-side .chat{max-height:300px;min-height:150px}.jmc .jm-say{font-size:29px;line-height:48px;min-height:96px}.jmc .jm-say .w.gw{line-height:48px}}
@media(max-width:760px){.jmc .jm-top{margin:0 -16px 12px;padding:0 16px;overflow-x:auto;scrollbar-width:none}.jmc .jm-top .qseg{flex:none}.jmc .jm-gr button{padding-left:12px;padding-right:12px}.jmc .jm-kd{flex-wrap:nowrap;overflow-x:auto;margin:0 -16px 12px;padding:0 16px 4px;scrollbar-width:none;position:relative}.jmc .jm-kd .qchip{flex:none}.jmc .jm-say{font-size:23px;line-height:40px;min-height:0}.jmc .jm-say .w img{width:25px;height:25px;vertical-align:-5px}.jmc .jm-say input{height:34px}
.jmc .jm-res{grid-template-columns:minmax(0,1fr);grid-template-areas:"m" "b" "s";gap:12px}.jmc .jm-mac{height:auto;padding:12px}.jmc .mh{flex-wrap:wrap}.jmc .ln.gh{display:none}.jmc .bh{cursor:pointer;margin:0}.jmc .bh i{display:block;width:8px;height:8px;margin:-4px 4px 0 2px;border:solid var(--sub);border-width:0 2px 2px 0;transform:rotate(45deg);transition:transform .2s}.jmc .jm-bk.open .bh i{transform:rotate(225deg);margin-top:4px}.jmc .jm-bk:not(.open) .bb{display:none}.jmc .jm-bk.open .bh{margin-bottom:11px}.jmc .sl{min-height:0}
.jmc .sh{padding:18px}.jmc .sh ol{grid-template-columns:1fr;gap:12px}.jmc .sh li{grid-template-columns:104px 1fr;column-gap:14px}.jmc .sh svg{grid-row:1/3}.jmc .sh li b{margin-top:2px}.jmc .jm-toast{bottom:84px}.jmc .ops.wide .op small{display:none}}
@media(max-width:480px){.jmc .jr{align-items:flex-start;gap:1px}.jmc .jr em{width:34px;padding-top:12px}.jmc .jb1{width:50px;font-size:10px}.jmc .jr{flex-wrap:nowrap}}
@media(prefers-reduced-motion:reduce){.jmc *{animation:none!important;transition:none!important}}
@media(prefers-color-scheme:dark){.jmc{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--pp:#211f2b;--bx:#1f1d28e0;--fld:#2a2734;--hv:#2a2735;--on:#373150;--tk:#2a2734;--cell:#292633;--cn:#7d778f;--dk:#eceaf3;--dkt:#15141b;--say:#c0bbd0;--cm:#b3a2ff;--ph:#6fd3e0;--qt:#f0a48f;--ok:#4ade9b}.jmc,.jmc.jm-lay{--g:var(--gd)!important}.jmc .qseg button.on{color:#15141b}.jmc .qseg.s button.on{color:var(--ink);background:#45405a}.jmc .jm-rq em{color:#f0a060}.jmc .bad{color:#ff9d6c}.jmc .qbtn:hover,.jmc .qchip:hover{border-color:#5a5470}
.jmc .jw{--wl:#34313f;--pn:#211f2b}.jmc .jm-gr button.on{color:#15141b}.jmc .jm-bk .qseg .gl{background:#45405a}.jmc .wt .gl{box-shadow:0 0 0 1px #5a5470}.jmc .wh button.on{border-color:#6d6396}.jmc .r-tank{--rc:#93a9f5}.jmc .r-heal{--rc:#82cc90}.jmc .r-melee{--rc:#ee9090}.jmc .r-range{--rc:#e6a878}.jmc .r-cast{--rc:#d597d7}.jmc .r-gath{--rc:#b0cf7c}.jmc .r-craft{--rc:#b5adcf}.jmc .r-all{--rc:#b9aef5}.jmc .fb{background:#322d4a}.jmc .fb .st img{box-shadow:0 0 0 2px #322d4a}.jmc .qbtn.did.did{color:#15141b}}
`; document.head.appendChild(st); }
  const load = () => A ? Promise.resolve(A) : AP || (AP = Promise.all([getJ('base.json'), getJ('jobs.json')]).then(([d, w]) => { d.OW = w; return (A = app(d)); }, e => { AP = null; throw e; }));
  function mount(el) {
    unmount(); css(); const box = document.createElement('div'); box.className = 'jmc'; el.appendChild(box); on = box; box.innerHTML = '<p class="jm-wait">매크로를 불러오고 있습니다.</p>';
    load().then(a => { if (on !== box) return; box.innerHTML = ''; a.start(box); }, e => { if (on !== box) return; box.innerHTML = `<p class="jm-wait">${e.message} <button type="button" class="link">다시 시도</button></p>`; box.querySelector('button').onclick = () => { box.remove(); mount(el); }; });
  }
  function unmount() { if (!on) return; on = null; if (A) A.end(); if (BK.id && BK.d) { clearTimeout(BT); push(); } }
  addEventListener('jam:openat', () => { if (on && A) A.goAt(window.JamOpenAt); });
  window.JamBookMacro = { mount, unmount, load };
})();
