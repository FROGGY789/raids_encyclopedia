/* 🗡️ 특수필드 · 에우레카 · 무기고 탭 (발데시온 무기고) — field.js 가 탭을 처음 열 때만 받아 부름
 *   window.JamFieldBa.mount(el, { S, save, slide, esc, BASE, VER, MAPURL })
 *   화면: 길 순서 여덟 칸(들어가기 → 최하층 → 중층 → 그림자층 → 별빛층 → 절대미덕 → 최상층 → 보상) · 보스 칸 = 사진 + 층 지도 + 기믹마다 피하는 그림
 *   이름은 게임 데이터 번호로 맞춤 · 장판 크기 · 종류는 게임 데이터 값(원 15 · 도넛 10~22 …)을 줄여 그림
 *   보상 = data/drops/ba.json (tools/ba-build.py) 을 공략 드랍템 화면(drops.js)으로 그림 · 사진 assets/ba
 *   저장: S.as 고른 칸 · S.ab 아르트 0 / 오와인 1 (이 브라우저에만) · 권한: field.eureka 를 그대로 따름
 */
(() => {
  'use strict';
  if (window.JamFieldBa) return;
  let C = null, el = null, css = null;
  const E = s => C.esc(s);
  const EL = { 불: 'fire', 얼음: 'ice', 바람: 'wind', 땅: 'earth', 번개: 'bolt', 물: 'water' };

  /* ---------- 작은 그림 (위에서 내려다본 전장 · 100 × 100) ---------- */
  const F = '<circle class="f" cx="50" cy="50" r="46"/>';
  const z = (x, y, r) => `<circle class="z" cx="${x}" cy="${y}" r="${r}"/>`;
  const dn = (x, y, ri, ro) => `<path class="z" fill-rule="evenodd" d="M${x - ro} ${y}a${ro} ${ro} 0 1 0 ${ro * 2} 0a${ro} ${ro} 0 1 0 ${-ro * 2} 0M${x - ri} ${y}a${ri} ${ri} 0 1 0 ${ri * 2} 0a${ri} ${ri} 0 1 0 ${-ri * 2} 0"/>`;
  const bar = (x1, y1, x2, y2, w) => `<line class="zl" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/>`;
  const sf = (x, y, r) => `<circle class="s" cx="${x}" cy="${y}" r="${r}"/>`;
  const boss = (x = 50, y = 50, c = '') => `<g class="b ${c}"><circle cx="${x}" cy="${y}" r="7"/><path d="M${x - 3.2} ${y + 5.6}h6.4l-3.2 5z"/></g>`;
  const me = (x, y, c = '') => `<circle class="p ${c}" cx="${x}" cy="${y}" r="4"/>`;
  const ar = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d, l) => `${(x2 - Math.cos(a + d) * l).toFixed(1)} ${(y2 - Math.sin(a + d) * l).toFixed(1)}`; return `<path class="a" d="M${x1} ${y1}L${x2} ${y2}M${p(.55, 7)}L${x2} ${y2}L${p(-.55, 7)}"/>`; };
  const th = (x1, y1, x2, y2) => `<line class="t" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const sp = (x, y, c = '') => `<path class="sp ${c}" d="M${x} ${y - 8}l3 5l-1.6 0v10h-2.8v-10h-1.6z"/>`;
  const orb = (x, y, c, r = 5) => `<circle class="o ${c}" cx="${x}" cy="${y}" r="${r}"/>`;
  const tx = (x, y, t, c = '') => `<text class="${c}" x="${x}" y="${y}">${t}</text>`;
  const dor = (x, y) => `<path class="dor" d="M${x - 4} ${y - 13}h8l-4 6z"/>`;
  const half = (left, c) => `<path class="${c}" d="M50 4A46 46 0 0 ${left ? 0 : 1} 50 96Z"/>`;
  const fr = (...a) => a.map((g, i) => `<svg viewBox="0 0 100 100" aria-hidden="true">${g}${a.length > 1 ? `<g class="no"><circle cx="9" cy="9" r="8"/><text x="9" y="9.4">${i + 1}</text></g>` : ''}</svg>`).join('');

  const SPR = [[22, 30], [78, 30], [50, 82]];
  const spread = F + z(28, 34, 13) + z(74, 38, 13) + z(50, 78, 13) + me(28, 34) + me(74, 38) + me(50, 78) + boss();
  const far = F + z(28, 28, 32) + me(78, 76) + ar(56, 54, 72, 70) + tx(28, 31, '착지');

  /* ---------- 보스 ---------- */
  // m: [기술 이름, 한 줄, 그림, 표시('즉사' · '전멸' · '')]
  const B = {
    art: { n: '아르트', el: '땅', pic: 'art', w: 283, h: 341, sub: '검은 창 오를라스라흐 · 서쪽', b: [['탱커', '삼연창'], ['전체', '피어너의 창']], m: [
      ['요창 떨치기', '보스에게서 멀어졌다가, 창에서도 바로 멀어져요', () => fr(F + z(50, 50, 24) + boss() + me(84, 50) + ar(62, 50, 78, 50), F + SPR.map(p => z(p[0], p[1], 21) + sp(p[0], p[1])).join('') + boss() + me(50, 36))],
      ['요창 후리기', '보스 발밑으로 붙었다가, 창 발밑으로 옮겨요', () => fr(F + dn(50, 50, 15, 34) + boss() + me(50, 39) + ar(50, 12, 50, 32), F + SPR.map(p => dn(p[0], p[1], 9, 17) + sp(p[0], p[1])).join('') + boss() + me(29, 32) + ar(45, 42, 34, 35))],
      ['강습 + 중력 지뢰', '착지 자리에서 멀리. 따라오는 원이 붙은 사람은 혼자 바깥으로 계속 달려요', () => fr(far, F + z(24, 70, 11) + z(38, 82, 11) + z(56, 86, 11) + me(76, 80) + ar(62, 86, 71, 82) + me(50, 26) + me(58, 30) + me(43, 31))],
      ['요창난격', '바닥이 검을 때는 그대로 멈춰요. 그다음 줄 사이로 피해요', () => fr('<circle class="f k" cx="50" cy="50" r="46"/>' + boss() + me(72, 66) + tx(72, 82, '멈춤', 'w'), F + bar(50, 5, 50, 95, 8) + bar(5, 50, 95, 50, 8) + bar(18, 18, 82, 82, 8) + bar(82, 18, 18, 82, 8) + me(66, 88) + me(67, 13))],
      ['어둠의 창', '각자 원이 생겨요. 겹치지 않게 흩어져요', () => fr(spread)] ] },
    owain: { n: '오와인', el: '불', pic: 'owain', w: 258, h: 332, sub: '하얀 창 문데르크 · 동쪽', b: [['탱커', '삼연창'], ['전체', '피어너의 창']], m: [
      ['엘리멘탈 마법', '보스와 같은 색 창이 같이 터져요. 다른 색 창 옆이 안전해요', () => fr(F + z(50, 50, 21) + z(50, 14, 17) + z(50, 86, 17) + sp(50, 14, 'fi') + sp(50, 86, 'fi') + sp(12, 50, 'ic') + sp(88, 50, 'ic') + boss(50, 50, 'fi') + sf(83, 38, 8) + me(83, 38))],
      ['요창의 사념', '머리 위에 화살표가 생긴 사람끼리 딱 붙어요', () => fr(F + boss(50, 32) + sf(50, 72, 13) + me(45, 73) + me(55, 73) + dor(45, 73) + dor(55, 73) + ar(16, 72, 32, 72) + ar(84, 72, 68, 72))],
      ['빛의 창', '각자 원이 생겨요. 겹치지 않게 흩어져요', () => fr(spread)],
      ['하얀 손', '줄이 이어진 손을 바라보면 멈춰요. 바라본 채 다가가서 같이 잡아요', () => fr(F + boss(50, 18) + th(28, 66, 72, 66) + '<path class="hd" d="M66 60h9q5 0 5 6t-5 6h-9z"/>' + me(28, 66) + ar(35, 58, 58, 58) + tx(50, 86, '등 돌리지 않기'))],
      ['강습', '착지 자리에서 가장 먼 곳으로 가요', () => fr(far)] ] },
    raiden: { n: '라이딘', el: '번개', pic: 'raiden', w: 272, h: 263, sub: '진 참철검', b: [['탱커', '진안격'], ['전체', '영령혼'], ['강한 전체', '와뢰']], m: [
      ['편 참철검', '전장 밖으로 뛰어나가요. 칼을 든 쪽 절반을 베니 반대쪽 끝으로 가요', () => fr(F + '<path class="z" d="M56 4.4A46 46 0 0 1 56 95.6Z"/>' + boss(50, 12) + '<path class="sw" d="M56 12h22"/>' + me(20, 56) + ar(46, 56, 28, 56)), '즉사'],
      ['극 참철검', '여섯 명 자리에 칼이 떨어져요. 시전이 끝나기 전에 칼을 전부 부숴요', () => fr(F + [[18, 34], [82, 34], [18, 66], [82, 66], [50, 10], [50, 90]].map(p => th(50, 50, p[0], p[1]) + `<path class="sd" d="M${p[0] - 1.6} ${p[1] - 9}h3.2v11h3v2.4h-3v4h-3.2v-4h-3v-2.4h3z"/>`).join('') + boss()), '전멸'],
      ['선 참철검', '칼을 높이 들면 발밑으로 들어가요', () => fr(F + dn(50, 50, 13, 46) + boss() + me(50, 39.5) + ar(50, 10, 50, 33))],
      ['전사격', '칼을 아래로 내리면 보스 둘레가 터져요. 떨어져요', () => fr(F + z(50, 50, 20) + boss() + me(80, 50) + ar(60, 50, 74, 50))],
      ['아메노사카호코', '뒤로 크게 뛰면서 있던 자리가 터져요. 미리 멀어져요', () => fr(F + z(50, 38, 38) + boss(50, 38, 'gh') + boss(50, 84) + ar(50, 48, 50, 74) + me(86, 76))],
      ['습뢰', '원이 줄지어 지나가요. 원 옆에 섰다가 지나간 자리로 들어가요', () => fr(F + z(24, 22, 10) + z(24, 42, 10) + z(24, 62, 10) + ar(24, 66, 24, 86) + me(48, 26) + ar(43, 26, 32, 24))],
      ['죄의 가시', '사슬로 이어진 두 사람은 끊어질 때까지 서로 멀어져요', () => fr(F + boss(50, 20) + '<path class="ch" d="M34 60H66"/>' + me(32, 60) + me(68, 60) + ar(26, 60, 10, 60) + ar(74, 60, 90, 60))],
      ['애도의 뇌명', '늦게 터지는 원이에요. 터지는 걸 보고 들어가요', () => fr(F + boss(50, 22) + z(50, 64, 17) + me(80, 64) + ar(62, 64, 74, 64))],
      ['초뢰', '가장자리가 끝까지 전기벽이 돼요. 바깥에 붙지 않아요', () => fr(F + dn(50, 50, 39, 46) + boss() + me(50, 72))] ] },
    av: { n: '절대미덕', el: '바람', pic: 'av', w: 450, h: 349, sub: '별빛층 버튼을 누르고 와야 쓰러져요', b: [['전체', '메테오'], ['탱커', '오로라 바람']], m: [
      ['변이', '손목에 도는 구슬 색을 외워요. 빛인지 어둠인지가 다음 기믹의 답이에요', () => fr(F + boss() + orb(36, 44, 'li') + orb(64, 44, 'li') + orb(36, 58, 'li') + orb(64, 58, 'li') + tx(50, 80, '지금은 빛'))],
      ['충격 기류', '구슬과 반대 색 바닥에 서요. 같은 색은 즉사예요', () => fr(half(1, 'li') + half(0, 'da') + boss() + orb(40, 44, 'li', 3.6) + orb(60, 44, 'li', 3.6) + me(76, 60) + ar(56, 66, 69, 62)), '즉사'],
      ['극성 파동', '구슬과 같은 색 원은 터질 때 커져요. 다른 색 원 쪽으로 가요', () => fr(F + '<circle class="zz" cx="28" cy="34" r="22"/><circle class="zz" cx="70" cy="74" r="22"/>' + orb(28, 34, 'li', 9) + orb(70, 74, 'li', 9) + orb(74, 28, 'da', 9) + orb(28, 74, 'da', 9) + boss() + orb(42, 45, 'li', 3) + orb(58, 45, 'li', 3) + me(60, 20))],
      ['에테르 난류', '줄로 이어진 구슬과 반대 색 원에 서서 부딪혀요', () => fr(F + boss(50, 14) + orb(76, 66, 'da', 14) + th(26, 44, 76, 66) + orb(26, 44, 'li', 6) + ar(35, 48, 55, 57) + me(76, 66))],
      ['폭발적 추진력', '분신 셋이 차례로 충격 기류를 써요. 시전하는 분신의 반대 색으로 옮겨 다녀요', () => fr(F + boss(50, 8, 'gh') + boss(12, 72, 'gh') + boss(88, 72, 'gh') + tx(50, 30, '1', 'n') + tx(27, 66, '2', 'n') + tx(73, 66, '3', 'n') + me(50, 54) + ar(46, 60, 34, 70) + ar(54, 60, 66, 70))],
      ['메두사의 투창', '한 사람 쪽으로 넓은 부채꼴이 나와요. 보스 옆에 있으면 금방 피해요', () => fr(F + '<path class="z" d="M50 50L82.5 17.5A46 46 0 0 1 82.5 82.5Z"/>' + boss() + me(38, 58))],
      ['와이번 소환', '아언 위나프 두 마리를 먼저 잡아요. 늦으면 터져요', () => fr(F + boss(50, 18) + '<path class="ad" d="M26 58l8 13h-16zM74 58l8 13h-16z"/>' + me(42, 76) + me(58, 76) + me(50, 68))] ] },
    ozma: { n: '프로토 오즈마', el: '번개', pic: 'ozma', w: 587, h: 410, sub: '발판 세 곳에 나눠 서요', b: [] , m: [
      ['운석 낙하', '보라 표식이 붙은 두 사람은 무리에서 멀리 버려요', () => fr(PLAT + z(50, 86, 15) + me(50, 86) + ar(50, 52, 50, 70) + me(44, 42) + me(56, 42) + me(50, 36))],
      ['메테오', '한 사람 자리로 모여서 나눠 맞아요. 메인 탱커는 빠져요', () => fr(PLAT + sf(50, 66, 14) + me(45, 62) + me(55, 62) + me(45, 71) + me(55, 71) + me(50, 34, 'tk'))],
      ['유성', '크게 밀려나요. 다음 변신에 맞춰 앞이나 뒤로 밀리게 서요', () => fr(PLAT + '<circle class="kb" cx="50" cy="60" r="6"/>' + me(50, 74) + ar(50, 78, 50, 92) + me(50, 47) + ar(50, 43, 50, 30))],
      ['홀리', '전체가 아프고 살짝 밀려요. 발판 끝에 서지 않아요', () => fr(PLAT + me(50, 56) + ar(50, 62, 50, 76) + '<path class="ed" d="M34 95h32"/>')],
      ['가속도 폭탄', '숫자가 끝나는 순간 아무것도 하지 않아요. 무기도 넣어요', () => fr(PLAT + me(50, 62) + '<g class="bm"><circle cx="50" cy="44" r="8"/></g>' + tx(50, 44.6, '0', 'w') + tx(50, 80, '멈춤'))] ] },
  };
  const PLAT = '<path class="f" d="M34 20h32v76H34z"/><path class="f" d="M34 40H8v12h26zM66 40h26v12H66z"/><circle class="oz" cx="50" cy="8" r="13"/>';
  // 오즈마 네 형태: [이름, 기술, 모양, 변신할 때, 변신 그림, 평타, 평타 그림]
  const FORM = [
    ['구체', '블랙홀', '<circle cx="12" cy="12" r="9"/>', '빛나는 칸 여섯 곳에 한 명씩은 꼭 서요. 칸 밖에 있으면 밖으로 쫓겨나요', () => fr(PLAT + '<rect class="pd" x="40" y="60" width="20" height="16" rx="3"/>' + me(50, 68) + ar(50, 38, 50, 55)), '탱커가 맞아요', () => fr(PLAT + z(50, 38, 7) + me(50, 38, 'tk') + me(44, 62) + me(56, 62)), '퇴장'],
    ['별', '샛별', '<path d="M12 1l2.6 6.7 7-1.9-3.3 6.3 5.2 5-7.2.5-.8 7.1L12 19l-3.5 5.7-.8-7.1-7.2-.5 5.2-5L2.4 5.800l7 1.900z"/>', '둘레가 크게 터져요. 발판 끝으로 멀어져요', () => fr(PLAT + z(50, 8, 58) + me(50, 86) + ar(50, 60, 50, 78)), '작은 원을 나눠 맞아요. 발판마다 딱 붙어요', () => fr(PLAT + sf(50, 64, 12) + me(46, 61) + me(54, 61) + me(46, 68) + me(54, 68))],
    ['삼각', '혐오의 저주', '<path d="M12 2l11 19H1z"/>', '발판 전체에 굵은 줄이 지나가요. 옆 통로로 나갔다가 돌아와요', () => fr(PLAT + bar(50, 16, 50, 96, 27) + me(82, 46) + ar(56, 46, 75, 46)), '멀리 있는 사람에게 출혈이 걸려요. 한 명만 뒤로 빠져서 받아요', () => fr(PLAT + z(50, 84, 9) + me(50, 84) + me(44, 38) + me(56, 38) + me(50, 45))],
    ['정육면체', '타오르는 별', '<path d="M12 1l10 5.600v11L12 23.2 2 17.600v-11z"/><path class="ln" d="M2 6.600l10 5.4 10-5.400M12 12v11"/>', '바깥이 전부 터져요. 오즈마에게 바짝 붙어요', () => fr(PLAT + '<path class="z" d="M34 40h32v56H34zM8 40h26v12H8zM66 40h26v12H66z"/>' + me(50, 30) + ar(50, 60, 50, 37)), '탱커 쪽으로 줄이 나와요. 옆으로 비켜서요', () => fr(PLAT + bar(50, 18, 50, 96, 9) + me(50, 40, 'tk') + me(39, 60) + me(61, 60))],
  ];

  /* ---------- 층 지도 (2048 그림을 잘라 씀) ---------- */
  // c: [왼, 위, 폭, 높이] · p: [x, y, 표시, 종류('' 길 · t 함정 · x 보스 · c 상자)] · w: 길
  const M = {
    base: { m: 'z3fd/03', c: [560, 1450, 930, 520], w: ['M985 1878H845Q765 1878 765 1770V1660', 'M1061 1878H1201Q1281 1878 1281 1770V1660'], p: [[1023, 1860, '1'], [765, 1622, '2', 'x'], [1281, 1622, '3', 'x']] },
    belly: { m: 'z3fd/04', c: [640, 930, 770, 580], w: ['M768 1440Q775 1345 880 1345H980', 'M1280 1440Q1273 1345 1168 1345H1068', 'M1024 1290V1115'], p: [[850, 1350, '1', 't'], [1198, 1350, '1', 't'], [1024, 1340, '2', 't'], [1024, 1398, '', 'c'], [1024, 1040, '3', 'x']] },
    um: { m: 'z3fd/05', c: [590, 560, 760, 580], w: ['M1160 1039H1210', 'M1247 990V810', 'M1195 752H790'], p: [[1247, 1039, '1', 't'], [1247, 752, '2', 't'], [990, 752, '3'], [672, 752, '4', 'x']], r: [[864, 677, '얼음'], [992, 677, '번개'], [1120, 677, '불'], [864, 827, '물'], [992, 827, '바람'], [1120, 827, '땅']] },
    as: { m: 'z3fd/06', c: [350, 650, 620, 540], w: ['M450 800V985', 'M500 1039H850'], p: [[450, 750, '1', 'c'], [450, 1039, '2', 't'], [640, 1039, '3'], [891, 1039, '4']], r: [[576, 963, '얼음'], [704, 963, '번개'], [832, 963, '불'], [576, 1116, '물'], [704, 1116, '바람'], [832, 1116, '땅']] },
    av: { m: 'z3fd/05', c: [590, 560, 760, 580], w: ['M1195 752H790'], p: [[672, 752, '1', 'x']] },
    loft: { m: 'z3fd/07', c: [590, 70, 560, 600], w: ['M720 588H880Q990 588 990 470V320'], p: [[674, 594, '1'], [850, 588, '2'], [990, 183, '3', 'x']] },
  };
  // 몹: [이름, 속성, 한 줄, 끊기]
  const V = (n, e, t, k) => ({ n: '무기고 ' + n, e, t, k });
  const S1 = V('마구스', '땅', '원'), ST = [
    { k: 'in', f: '히다토스', t: '들어가기' },
    { k: 'b1', f: '최하층', t: '아르트 · 오와인', boss: ['art', 'owain'], map: 'base',
      way: [['입구 단상', '마지막으로 준비해요. 뛰어내리면 못 돌아와요'], ['서쪽 · 아르트', '로고스 융합기 쪽 길'], ['동쪽 · 오와인', '마정반 조정 장치 쪽 길']],
      key: ['반으로 나눠 동시에 잡아요', '한쪽만 먼저 끝낼 수 없어요. 둘 다 HP가 1이 돼야 함께 쓰러져요. 한쪽이 전멸하면 다른 쪽도 끝나요'],
      mob: [{ n: '무기고의 서', e: '땅', t: '복도를 막아요' }, V('포록고', '물', '탱커에게 최대 HP 90%'), V('비블로스', '땅', '앞뒤 부채꼴'), V('바이킹', '얼음', '작은 부채꼴 · 서쪽만'), V('마구스', '땅', '원 · 동쪽만')] },
    { k: 'b2', f: '중층', t: '라이딘', boss: ['raiden'], map: 'belly',
      way: [['양쪽 복도', '두 번째 계단 뒤에 폭발 함정이 하나씩'], ['네모난 방', '출혈 함정 넷 · 남쪽 벽에 첫 보스 상자'], ['라이딘', '둥근 방']],
      mob: [V('켄타우로스', '번개', '광폭화하면 재워요', 1), V('칼카브리나', '얼음', '혼란 부채꼴'), V('정령', '얼음', '버프를 하나 지워요', 1), V('게슌페스트', '불', '부채꼴', 1), S1] },
    { k: 'um', f: '그림자층', t: '숨은 문 찾기', map: 'um', big: 1,
      key: ['절대미덕은 아직 못 잡아요', '「완전한 미덕」이 걸려 있어서 HP가 안 줄어요. 여섯 방 가운데 한 곳에 숨은 문을 「로고스 사이트라」로 찾아서 별빛층으로 넘어가요'],
      way: [['첫 방', '바닥에 출혈 함정 하나'], ['두 번째 방', '상자 앞에 폭발 함정 하나'], ['여섯 방', '방마다 속성이 달라요. 서쪽 방은 함정 둘, 가운데 방은 하나, 동쪽 방은 없어요'], ['절대미덕', '별빛층을 끝내고 다시 와요']],
      mob: [V('비블리오타프', '땅', '원 · 큰 도넛'), V('서기', '바람', '받는 피해가 늘어요', 1), V('선풍기', '바람', '직선 · 넉백', 1), V('눈알', '바람', '시선 부채꼴'), V('학술서', '얼음', '침묵 · 마비', 1), V('로고스', '번개', '원 · 부채꼴')] },
    { k: 'as', f: '별빛층', t: '버튼 여섯 개', map: 'as', big: 1,
      key: ['여섯 팀이 동시에 버튼을 눌러요', '다 누르면 방문이 잠기고 몹이 두 마리씩 나와요. 이때 밖에서는 「트리스티샤」 돌발이 열려요. 밖에서 성공해야 절대미덕이 약해지고 8명이 더 들어와요'],
      way: [['도착한 방', '상자 하나'], ['다음 방', '바닥에 출혈 함정 하나'], ['버튼 방 여섯 곳', '버튼 옆마다 폭발 함정이 있어요'], ['복도 끝 문', '여섯 방을 다 비우면 열려요']],
      mob: [V('게슌페스트', '불', '복도에 두 마리', 1), V('바이킹', '얼음', '부채꼴'), V('보도리가', '번개', '원'), V('브리나', '불', '도넛'), V('칼카', '물', '부채꼴'), V('스카네테', '바람', '재우는 원'), S1] },
    { k: 'b3', f: '그림자층', t: '절대미덕', boss: ['av'], map: 'av', way: [['절대미덕', '그림자층 복도 서쪽 끝. 복도 몹이 일부 다시 나와 있어요']],
      key: ['들어온 사람을 기다렸다가 시작해요', '지원으로 들어온 8명이 다 오면 「로고스 셸」을 다시 걸고 당겨요'] },
    { k: 'b4', f: '최상층', t: '프로토 오즈마', boss: ['ozma'], map: 'loft', way: [['긴 복도', '절대미덕 방 북쪽 문으로 나와요'], ['무기고 스트릭스', '두 마리가 버프를 지워요. 기절이나 수면으로 꼭 막아요'], ['프로토 오즈마', '파티를 셋으로 나눠 발판에 서요']],
      mob: [V('스트릭스', '얼음', '「영걸의 가호」도 지워요', 1), V('요결석', '', '오즈마 옆 몹 · 탱커가 잡아요')] },
    { k: 'rw', f: '상자', t: '보상' },
  ];

  /* ---------- 그리기 ---------- */
  const dot = e => e ? `<i class="el" style="background:var(--e-${EL[e]})"></i>` : '';
  const at = () => Math.min(ST.length - 1, Math.max(0, C.S().as | 0));
  function mapH(s) {
    const o = M[s.map], [l, t, w, h] = o.c, X = v => ((v - l) / w * 100).toFixed(2), Y = v => ((v - t) / h * 100).toFixed(2);
    return `<div class="bm-map" data-pz="ba:${s.k}" style="aspect-ratio:${w}/${h}"><div class="ml" data-pz-layer><img alt="${E(s.f)} 지도" src="${C.MAPURL(o.m)}" draggable="false" style="width:${(2048 / w * 100).toFixed(2)}%;height:${(2048 / h * 100).toFixed(2)}%;left:${(-l / w * 100).toFixed(2)}%;top:${(-t / h * 100).toFixed(2)}%"><svg viewBox="${o.c.join(' ')}" preserveAspectRatio="none" aria-hidden="true">${o.w.map(d => `<path d="${d}"/>`).join('')}</svg>${(o.r || []).map(r => `<span class="rm nw" style="left:${X(r[0])}%;top:${Y(r[1])}%">${dot(r[2])}${r[2]}</span>`).join('')}${o.p.map(p => `<span class="pn ${p[3] || ''}" style="left:${X(p[0])}%;top:${Y(p[1])}%">${p[3] === 'c' && !p[2] ? CH : p[2]}</span>`).join('')}</div></div>`;
  }
  const CH = '<svg class="cx" viewBox="0 0 16 16" aria-label="상자"><path d="M2 7V5.500a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3V7zM2 8.200h4.600v1.900h2.800V8.200H14V13.500H2z" fill="currentColor"/></svg>';
  const wayH = s => `<ol class="way">${s.way.map((w, i) => { const p = M[s.map].p.find(q => q[2] === String(i + 1)) || []; return `<li><span class="pn ${p[3] || ''}">${i + 1}</span><div><b>${E(w[0])}</b><span>${E(w[1])}</span></div></li>`; }).join('')}</ol>`;
  const legH = s => { const p = M[s.map].p, t = p.some(q => q[3] === 't'), c = p.some(q => q[3] === 'c'); return t || c ? `<div class="lg2">${t ? '<span><i class="pn t"></i>함정이 있는 곳</span>' : ''}${c ? `<span><i class="pn c">${CH}</i>상자</span>` : ''}</div>` : ''; };
  const mobH = s => s.mob ? `<h4>여기 나오는 몹</h4><ul class="mbs">${s.mob.map(m => `<li>${dot(m.e) || '<i class="el"></i>'}<b class="nw">${E(m.n)}</b><span>${E(m.t)}</span>${m.k ? '<em class="cut">끊기</em>' : ''}</li>`).join('')}</ul>` : '';
  const keyH = s => s.key ? `<div class="key"><b>${E(s.key[0])}</b><p>${E(s.key[1])}</p></div>` : '';
  const mech = m => { const g = m[2](), two = g.split('<svg').length > 2; return `<li class="mc${two ? ' two' : ''}"><div class="dg">${g}</div><div class="mt"><b>${E(m[0])}${m[3] ? `<em>${m[3]}</em>` : ''}</b><p>${E(m[1])}</p></div></li>`; };
  function bossH(s) {
    const two = s.boss.length > 1, i = two ? (C.S().ab ? 1 : 0) : 0, b = B[s.boss[i]];
    const seg = two ? `<div class="bseg" role="tablist" aria-label="보스 고르기">${s.boss.map((k, n) => `<button type="button" role="tab" aria-selected="${n === i}" class="${n === i ? 'on' : ''}" data-bb="${n}">${B[k].n}</button>`).join('')}</div>` : '';
    const hd = `<div class="bhd"><figure style="aspect-ratio:${b.w}/${b.h}"><img src="${C.BASE}assets/ba/${b.pic}.webp?v=${C.VER}" alt="${E(b.n)} 생김새" draggable="false"></figure><div>${seg}<h3>${E(b.n)}</h3><p class="el1">${dot(b.el)}${b.el} 속성<span>${E(b.sub)}</span></p>${b.b.length ? `<ul class="bas">${b.b.map(x => `<li><i>${x[0]}</i>${E(x[1])}</li>`).join('')}</ul>` : ''}</div></div>`;
    const form = s.k === 'b4' ? `<div class="oz0"><b>분신이 먼저, 오즈마가 나중에 써요</b><p>모양이 바뀌는 걸 둘 다 보고, 분신 것을 피한 뒤 오즈마 것을 피해요. 첫 변신은 언제나 별이에요.</p></div><div class="fms">${FORM.map(f => `<section><h4><svg viewBox="0 0 24 24" aria-hidden="true">${f[2]}</svg>${f[0]}<small>${f[1]}</small></h4><div class="fr2"><div><div class="dg">${f[4]()}</div><p><b>변신할 때${f[7] ? `<em>${f[7]}</em>` : ''}</b>${E(f[3])}</p></div><div><div class="dg">${f[6]()}</div><p><b>그동안 평타</b>${E(f[5])}</p></div></div></section>`).join('')}</div><h4 class="sh">변신 사이에 겹치는 것</h4>` : '';
    return hd + form + `<ul class="mcs">${b.m.map(mech).join('')}</ul>`;
  }
  const LG = '<div class="lgd"><span><i class="zz"></i>맞는 곳</span><span><i class="mm"></i>나</span><span><i class="bb"></i>보스</span></div>';
  function enter() {
    const img = (n, a) => `<img src="${C.BASE}assets/ba/${n}.webp?v=${C.VER}" alt="${a}" draggable="false">`;
    return `<div class="ent"><section class="tl"><h3>문이 열리는 순서</h3><ol>
      <li><time>먼저</time><b>오브니 잡기</b><p>히다토스 날씨가 「난령류」일 때 나와요. 금 등급을 받으면 「전송 준비」가 10분 붙어요.</p><button type="button" class="bt gh" data-ovni>오브니 자리 보기</button></li>
      <li><time>3분 뒤</time><figure>${img('blue', '파란 지맥')}</figure><b>파란 지맥 48곳</b><p>「지맥 안정기」 하나를 쓰고 바로 들어가요. 한 곳에 한 명만 들어가요.</p></li>
      <li><time>다시 3분 뒤</time><figure>${img('red', '빨간 지맥')}</figure><b>빨간 지맥</b><p>남은 파란 지맥 수만큼 나와요. 안정기 없이 들어가요. 보통 다 같이 이걸 기다려요.</p></li>
      <li><time>안에서</time><b>처음 25분</b><p>큰 방이나 보스를 깰 때마다 시간이 늘어나요.</p></li></ol></section>
      <section class="need"><h3>들어갈 수 있는 사람</h3><ul class="ck3"><li>엘리멘탈레벨 60</li><li>히다토스 이야기를 끝까지 마친 사람</li><li>조사대 연구원 <span class="xy">21.0, 13.7</span> 에게 말을 걸어 연 사람</li></ul>
      <h3>쓰러지면 끝이에요</h3><p class="t1">안에서는 보통 부활이 안 돼요. 살아나는 길은 셋뿐이에요.</p><ul class="rv"><li><b>영걸의 가호</b><span>70%로 저절로 일어나요. 모두 항상 켜 둬요</span></li><li><b>로고스 희생</b><span>쓴 사람이 대신 쓰러져요</span></li><li><b>힐러 리미트 브레이크 3단계</b><span>마지막 보스 뒤쪽에야 차요</span></li></ul><p class="t1">피할 수 있는 장판에 세 번 맞아도 쓰러져요. 「죽음의 각인」은 3분 동안 남아요.</p></section>
      <section class="trap"><figure>${img('trap', '로고스 사이트라로 찾은 함정')}</figure><div><h3>안 보이는 함정</h3><p>「로고스 사이트라」를 쓴 사람만 볼 수 있어요. 없으면 그 사람 뒤로만 걸어요.</p><ul class="rv"><li><b>폭발 함정</b><span>닿으면 즉사. 탱커가 무적으로 터뜨려요</span></li><li><b>출혈 함정</b><span>출혈과 받는 피해 증가</span></li></ul></div></section>
      <section class="lgs"><h3>로고스 기술 나눠 맡기</h3><dl>${[['모두', '영걸의 가호'], ['들어가자마자 걸어 줄 사람', '로고스 프로테스 · 로고스 셸'], ['함정 찾는 사람', '로고스 사이트라'], ['살리는 사람', '로고스 희생'], ['버프 지우는 사람', '로고스 디스펠'], ['초반 몹 정리', '로고스 데스']].map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl></section></div>`;
  }
  function reward() {
    return `<div class="rwt"><figure><img src="${C.BASE}assets/mount/186.webp?v=${C.VER}" alt="데미오즈마 모습" draggable="false"><figcaption><b>데미오즈마</b><span>탈것 · 프로토 오즈마를 처음 쓰러뜨리면</span></figcaption></figure><figure><img src="${C.BASE}assets/minion/318.webp?v=${C.VER}" alt="조건부 미덕 모습" draggable="false"><figcaption><b>조건부 미덕</b><span>꼬마 친구 · 절대미덕 상자</span></figcaption></figure></div><div class="drp" data-drp></div>`;
  }
  let dpP = null, dpOn = false;
  function drops() {
    const h = el && el.querySelector('[data-drp]'); if (!h) return;
    if (window.JamDrops) { window.JamDrops.mount(h, 'ba'); dpOn = true; return; }
    h.innerHTML = '<div class="none">보상을 불러오고 있어요…</div>';
    if (!dpP) dpP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = C.BASE + 'drops.js?v=' + C.VER; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); });
    dpP.then(() => drops()).catch(() => { dpP = null; const x = el && el.querySelector('[data-drp]'); if (x) x.innerHTML = '<div class="none">보상을 못 받았어요 <button type="button" class="bt gh" data-rdp>다시 받기</button></div>'; });
  }
  function offDrops() { if (dpOn && window.JamDrops) window.JamDrops.unmount(); dpOn = false; }

  function body() {
    const i = at(), s = ST[i]; offDrops();
    const nav = `<div class="nx">${i ? `<button type="button" class="bt gh" data-bs="${i - 1}">← ${E(ST[i - 1].t)}</button>` : '<span></span>'}${i < ST.length - 1 ? `<button type="button" class="bt" data-bs="${i + 1}">${E(ST[i + 1].t)} →</button>` : ''}</div>`;
    let h;
    if (s.k === 'in') h = `<div class="card">${enter()}</div>`;
    else if (s.k === 'rw') h = `<div class="card">${reward()}</div>`;
    else if (s.big) h = `<div class="card">${keyH(s)}<div class="bigm"><div>${mapH(s)}${legH(s)}</div><div>${wayH(s)}${mobH(s)}</div></div></div>`;
    else h = `<div class="bg2"><aside class="card">${keyH(s)}${mapH(s)}${legH(s)}${wayH(s)}${mobH(s)}</aside><div class="card">${LG}${bossH(s)}</div></div>`;
    return h + nav;
  }
  function draw(go) {
    const i = at();
    if (!el.querySelector('.stp')) el.innerHTML = `<div class="jba"><div class="bah0"><div><h2>발데시온 무기고</h2><p>히다토스 안에 숨어 있는 레이드. 최대 56명이 함께 들어가요.</p></div><button type="button" class="bt gh" data-lec="48">그림 강의로 보기</button></div><div class="stp" role="tablist" aria-label="무기고 길 순서">${ST.map((s, n) => `<button type="button" role="tab" data-bs="${n}"><i>${s.f}</i><b>${s.t}</b></button>`).join('')}</div><div class="bdy"></div></div>`;
    el.querySelectorAll('.stp>button').forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-selected', n === i); });
    const y = el.querySelector('.bdy'); y.innerHTML = body(); if (go) { y.classList.remove('in'); void y.offsetWidth; y.classList.add('in'); }
    C.slide(el, '.stp', 'button.on'); C.slide(el, '.bseg', 'button.on');
    const g = el.querySelector('.stp'), b = g.querySelector('.on'); if (g.scrollWidth > g.clientWidth) g.scrollTo({ left: b.offsetLeft - (g.clientWidth - b.offsetWidth) / 2, behavior: go ? 'smooth' : 'auto' });
    if (window.JamPZ) window.JamPZ.restore(el);
    if (ST[i].k === 'rw') drops();
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return; const d = b.dataset, S = C.S();
    if (d.bs != null) { S.as = +d.bs; C.save(); const nx = b.closest('.nx'); draw(1); if (nx) { const t = el.querySelector('.stp'), r = t.getBoundingClientRect(); if (r.top < 60) t.scrollIntoView({ block: 'center' }); } return; }
    if (d.bb != null) { S.ab = +d.bb; C.save(); draw(1); return; }
    if (d.ovni != null) { C.ovni(); return; }
    if (d.rdp != null) drops();
  }

  const CSS = `
.jba{--z:rgba(232,86,52,.32);--zs:#e0532f;--dgf:#ece9f4;--dgs:rgba(40,30,80,.16);--dgt:#1d1a2b;--sf:rgba(22,163,106,.2);--sfs:#16a36a;--ink:var(--tx);--accent:var(--ac);--floor:var(--soft);--rim:var(--sub)}
.jfd-host .jba .card p{font-size:inherit;line-height:inherit;margin:0}
.jba .bah0{display:flex;align-items:flex-end;justify-content:space-between;gap:10px 20px;flex-wrap:wrap;margin:6px 0 14px}
.jba h2{margin:0;font-size:26px;line-height:34px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}.jba .bah0 p{margin:2px 0 0;color:var(--sub)}
.jba .stp{position:relative;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;padding:4px;border-radius:16px;background:var(--soft);margin-bottom:14px}
.jba .stp>button{all:unset;cursor:pointer;position:relative;z-index:1;box-sizing:border-box;height:52px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center;color:var(--sub);white-space:nowrap;word-break:keep-all}
.jba .stp>button i{font-style:normal;font-size:11.5px;line-height:14px;font-weight:600;opacity:.8}.jba .stp>button b{font-size:14px;line-height:18px;font-weight:700}
.jba .stp>button.on{color:var(--tx)}.jba .stp>button:focus-visible,.jba .bseg button:focus-visible{outline:2px solid var(--ac);outline-offset:-2px}
.jba .stp>.sld{background:var(--in);box-shadow:0 1px 0 var(--ln),0 4px 14px rgba(40,30,80,.1)}
.jba .bdy.in{animation:jbaIn .22s ease}@keyframes jbaIn{from{opacity:0;transform:translateY(6px)}}@media(prefers-reduced-motion:reduce){.jba .bdy.in{animation:none}}
.jba .bg2{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);gap:16px;align-items:start}
.jba .bigm{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px;align-items:start}
.jba .key{margin:0 0 14px;padding:12px 14px;border-radius:14px;background:var(--acb);word-break:keep-all}.jba .key b{font-size:15.5px;line-height:22px;color:var(--act)}.jba .key p{margin:4px 0 0;font-size:13.5px;line-height:21px;color:var(--tx)}
.jba .bm-map{position:relative;overflow:hidden;border-radius:14px;background:#cfc587;user-select:none}.jba .bm-map .ml{position:absolute;inset:0}.jba .bm-map img{position:absolute;max-width:none;display:block}
.jba .bm-map .ml>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.jba .bm-map path{fill:none;stroke:#5536c9;stroke-width:3px;stroke-linecap:round;stroke-dasharray:1 7;vector-effect:non-scaling-stroke}.jba .bm-map .cx path{fill:currentColor;stroke:none}
.jba .pn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;flex:none;width:24px;height:24px;border-radius:50%;border:2px solid #fff;background:#5536c9;color:#fff;font:800 12px/1 inherit;font-size:12px;line-height:1;font-weight:800;font-style:normal;box-shadow:0 1px 4px rgba(0,0,0,.3)}
.jba .pn.x{background:#1d1a2b}.jba .pn.t{background:#d1481f}.jba .pn.c{background:#a86b12}.jba .cx{width:12px;height:12px;display:block}
.jba .bm-map .pn{position:absolute;transform:translate(-50%,-50%);z-index:2}
.jba .rm{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border-radius:7px;background:rgba(255,255,255,.92);color:#1d1a2b;font-size:11.5px;line-height:22px;font-weight:700;pointer-events:none}.jba .rm .el{width:8px;height:8px}
.jba .lg2{display:flex;gap:14px;margin-top:9px;font-size:12px;color:var(--sub)}.jba .lg2 span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.jba .lg2 .pn{width:18px;height:18px;border-width:1.5px}.jba .lg2 .cx{width:9px;height:9px}
.jba .way{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column;gap:11px}.jba .bigm .way{margin-top:0;gap:14px}.jba .way li{display:flex;gap:10px;align-items:flex-start}.jba .way .pn{box-shadow:0 0 0 1px var(--ln);border-color:transparent;width:22px;height:22px}
.jba .way b{display:block;font-size:14.5px;line-height:22px}.jba .way span:not(.pn){display:block;color:var(--sub);font-size:13px;line-height:20px;word-break:keep-all}
.jba .card h4{margin:20px 0 8px;font-size:13.5px;line-height:20px;font-weight:700}
.jba .mbs{list-style:none;margin:0;padding:0}.jba .mbs li{display:flex;align-items:center;gap:7px;min-height:32px;border-top:1px solid var(--ln);font-size:13px}.jba .mbs b{font-weight:700}.jba .mbs span{color:var(--sub);min-width:0;word-break:keep-all}
.jba em{font-style:normal}.jba .cut,.jba .mt em,.jba .fr2 em{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;flex:none;height:20px;line-height:20px;padding:0 8px;border-radius:7px;font-size:11.5px;font-weight:700;white-space:nowrap}.jba .cut{margin-left:auto;background:var(--wb);color:var(--wt)}.jba .mt em,.jba .fr2 em{background:var(--badb);color:var(--bad);margin-left:7px;vertical-align:1px}
.jba .lgd{display:flex;gap:14px;justify-content:flex-end;font-size:12px;color:var(--sub);margin-bottom:-18px}.jba .lgd span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.jba .lgd i{width:12px;height:12px;border-radius:50%;display:block}.jba .lgd .zz{background:var(--z);box-shadow:inset 0 0 0 1.500px var(--zs)}.jba .lgd .mm{background:#2f7df0}.jba .lgd .bb{background:var(--dgt);box-shadow:0 0 0 1px var(--ln)}
.jba .bhd{display:flex;gap:18px;align-items:center;margin-bottom:18px}.jba .bhd figure{margin:0;height:190px;flex:none;border-radius:16px;overflow:hidden;background:#17151f}.jba .bhd img{display:block;width:100%;height:100%;object-fit:cover}
.jba .bhd h3{display:block;margin:0;font-size:24px;line-height:32px;font-weight:800;white-space:nowrap}.jba .bhd .bseg+h3{margin-top:10px}.jfd-host .jba .el1{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:2px 0 0;font-size:13.5px;line-height:21px;color:var(--tx);font-weight:600}.jba .el1 span{color:var(--sub);font-weight:500;margin-left:6px}
.jba .bas{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:5px 18px;font-size:13.5px;font-weight:700}.jba .bas li{white-space:nowrap}.jba .bas i{font-style:normal;color:var(--sub);font-weight:500;margin-right:6px}
.jba .bseg{position:relative;display:inline-flex;gap:2px;padding:3px;border-radius:12px;background:var(--soft)}.jba .bseg button{all:unset;cursor:pointer;position:relative;z-index:1;box-sizing:border-box;height:32px;line-height:32px;padding:0 16px;border-radius:9px;font-size:13.5px;font-weight:700;color:var(--sub);white-space:nowrap}.jba .bseg button.on{color:var(--tx)}.jba .bseg>.sld{background:var(--in);box-shadow:0 1px 0 var(--ln),0 3px 10px rgba(40,30,80,.1)}
.jba .mcs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:20px 18px}.jba .mc{grid-column:span 2;min-width:0}.jba .mc.two{grid-column:span 3}
.jba .dg{display:flex;justify-content:center;gap:10px;padding:10px;border-radius:14px;background:var(--in);box-shadow:inset 0 0 0 1px var(--ln)}.jba .dg svg{display:block;height:148px;width:auto;aspect-ratio:1;min-width:0;flex:0 1 auto}
.jba .dg svg{overflow:visible}.jba .dg svg:has(.oz){overflow:hidden}
.jba .mt{padding:9px 2px 0}.jba .mt b{font-size:15px;line-height:22px;font-weight:700}.jfd-host .jba .card .mt p{margin:2px 0 0;font-size:13.5px;line-height:21px;color:var(--tx);opacity:.82;word-break:keep-all}
.jba .dg .f{fill:var(--dgf);stroke:var(--dgs)}.jba .dg .f.k{fill:#2a2540}.jba .dg .z{fill:var(--z);stroke:var(--zs);stroke-width:.8}.jba .dg .zz{fill:none;stroke:var(--zs);stroke-width:1.4;stroke-dasharray:3 2.5}.jba .dg .zl{stroke:var(--zs);opacity:.42}
.jba .dg .s{fill:var(--sf);stroke:var(--sfs);stroke-width:1.2;stroke-dasharray:3 2}.jba .dg .p{fill:#2f7df0;stroke:#fff;stroke-width:1.3}.jba .dg .p.tk{fill:#16a36a}.jba .dg .b{fill:var(--dgt)}.jba .dg .b.fi{fill:#d9483b}.jba .dg .b.gh{opacity:.42}
.jba .dg .a{fill:none;stroke:#2f7df0;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.jba .dg .t,.jba .dg .ch{stroke:#8b55d9;stroke-width:1.5;fill:none}.jba .dg .ch{stroke-width:2.6;stroke-dasharray:4 2.5}
.jba .dg .sp{fill:#4a4166}.jba .dg .sp.fi{fill:#d9483b}.jba .dg .sp.ic{fill:#2f9fd0}.jba .dg .o{stroke:#7b7396;stroke-width:1.2}.jba .dg .li{fill:#fff6cf}.jba .dg .da{fill:#4b3a7c}.jba .dg path.li,.jba .dg path.da{stroke:var(--dgs)}
.jba .dg .hd{fill:#e9e4f6;stroke:#4a4166;stroke-width:1.3}.jba .dg .sw{stroke:#e8b13a;stroke-width:3;stroke-linecap:round}.jba .dg .sd{fill:#8b55d9}.jba .dg .ad{fill:#8b55d9}.jba .dg .dor{fill:#e0332f}.jba .dg .oz{fill:#6b6394}.jba .dg .pd{fill:rgba(47,125,240,.2);stroke:#2f7df0;stroke-width:1.6}.jba .dg .kb{fill:none;stroke:var(--zs);stroke-width:2}.jba .dg .ed{stroke:var(--zs);stroke-width:3}.jba .dg .bm{fill:#1d1a2b}
.jba .dg text{font-size:8.500px;font-weight:700;fill:var(--dgt);text-anchor:middle;dominant-baseline:central}.jba .dg text.w{fill:#fff}.jba .dg text.n{font-size:11px}.jba .dg .no circle{fill:#5536c9}.jba .dg .no text{fill:#fff;font-size:9.500px}
.jba .oz0{margin:0 0 16px;padding:12px 14px;border-radius:14px;background:var(--acb)}.jba .oz0 b{color:var(--act);font-size:15.5px;line-height:22px}.jfd-host .jba .card .oz0 p{margin:3px 0 0;font-size:13.5px;line-height:21px;color:var(--tx);word-break:keep-all}
.jba .fms{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 24px}.jba .fms h4{display:flex;align-items:center;gap:8px;margin:0 0 9px;font-size:18px;line-height:26px;font-weight:800;white-space:nowrap}.jba .fms h4 svg{width:24px;height:24px;fill:#6b6394}.jba .fms h4 .ln{fill:none;stroke:var(--in);stroke-width:1.4}.jba .fms h4 small{font-size:13px;color:var(--sub);font-weight:600}
.jba .fr2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.jba .fr2 .dg svg{height:132px}.jfd-host .jba .card .fr2 p{margin:8px 2px 0;font-size:13.5px;line-height:21px;color:var(--tx);word-break:keep-all}.jba .fr2 p b{display:flex;align-items:center;font-size:12.5px;color:var(--sub);font-weight:700}
.jba .card h4.sh{margin:28px 0 12px;font-size:18px;line-height:26px;font-weight:800}
.jba .ent{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:30px 36px}.jba .ent h3{margin:0 0 12px;font-size:18px;line-height:26px;font-weight:800}.jba .tl{grid-column:1/-1}.jba .tl ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.jba .tl li{position:relative;padding-top:26px}.jba .tl li:before{content:"";position:absolute;left:0;right:-20px;top:8px;height:2px;background:var(--ln)}.jba .tl li:last-child:before{right:0}.jba .tl li:after{content:"";position:absolute;left:0;top:3px;width:12px;height:12px;border-radius:50%;background:var(--ac)}
.jba .tl time{display:block;font-size:13px;line-height:20px;font-weight:700;color:var(--act)}.jba .tl li b{display:block;font-size:16px;line-height:24px;font-weight:700}.jfd-host .jba .card .tl p{font-size:13.5px;line-height:21px;color:var(--sub);margin:2px 0 0;word-break:keep-all}.jba .tl figure{margin:6px 0 8px;height:120px;border-radius:12px;overflow:hidden}.jba .tl figure img{display:block;width:100%;height:100%;object-fit:cover}.jba .tl .bt{margin-top:10px}
.jba .ck3{margin:0 0 24px;padding:0;list-style:none}.jba .ck3 li{position:relative;padding:5px 0 5px 18px;font-size:14px;line-height:22px;word-break:keep-all}.jba .ck3 li:before{content:"";position:absolute;left:2px;top:13px;width:7px;height:7px;border-radius:50%;background:var(--ac)}
.jfd-host .jba .card .t1{font-size:13.5px;line-height:21px;color:var(--sub);margin:0 0 8px;word-break:keep-all}.jba .rv{list-style:none;margin:0 0 12px;padding:0}.jba .rv li{padding:7px 0;border-top:1px solid var(--ln);display:flex;flex-wrap:wrap;gap:0 10px;font-size:13.5px;line-height:21px}.jba .rv b{font-weight:700;white-space:nowrap}.jba .rv span{color:var(--sub);word-break:keep-all}
.jba .need{grid-row:2/4;grid-column:1}.jba .trap figure{margin:0 0 12px;height:150px;border-radius:12px;overflow:hidden}.jba .trap figure img{display:block;width:100%;height:100%;object-fit:cover}.jfd-host .jba .card .trap p{font-size:13.5px;line-height:21px;color:var(--sub);margin:0 0 8px;word-break:keep-all}.jba .trap h3{margin-bottom:4px}
.jba .lgs dl{margin:0}.jba .lgs dl div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--ln);font-size:13.5px;line-height:21px}.jba .lgs dt{color:var(--sub)}.jba .lgs dd{margin:0;font-weight:700;text-align:right;white-space:nowrap}
.jba .rwt{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:26px}.jba .rwt figure{margin:0;display:flex;align-items:center;gap:18px}.jba .rwt img{width:200px;height:200px;object-fit:cover;border-radius:16px;background:var(--soft);flex:none}.jba .rwt b{display:block;font-size:20px;line-height:28px;font-weight:800;white-space:nowrap}.jba .rwt span{color:var(--sub);font-size:13.5px;line-height:21px;word-break:keep-all}
.jba .nx{display:flex;justify-content:space-between;gap:10px;margin-top:16px}
@media(max-width:1180px){.jba .bg2{grid-template-columns:1fr}.jba .bg2>aside{order:2}.jba .stp{display:flex;overflow-x:auto;scrollbar-width:none}.jba .stp::-webkit-scrollbar{display:none}.jba .stp>button{flex:none;padding:0 15px}}
@media(max-width:760px){.jba .bigm,.jba .ent,.jba .fms,.jba .rwt{grid-template-columns:minmax(0,1fr)}.jba .need{grid-row:auto}.jba .tl ol{grid-template-columns:1fr;gap:18px}.jba .tl li{padding:0 0 0 26px}.jba .tl li:before{left:5px;right:auto;top:8px;bottom:-24px;width:2px;height:auto}.jba .tl li:last-child:before{display:none}.jba .tl li:after{top:4px}
  .jba .mc,.jba .mc.two{grid-column:1/-1}.jba .mc:not(.two){display:grid;grid-template-columns:132px minmax(0,1fr);gap:12px;align-items:center}.jba .mc:not(.two) .dg{padding:6px}.jba .mc:not(.two) .dg svg{height:120px}.jba .mc:not(.two) .mt{padding:0}.jba .mc.two .dg svg{height:136px}.jba .mcs{gap:16px 0}
  .jba .bhd{gap:14px;align-items:flex-start}.jba .bhd figure{height:auto;width:42%;align-self:flex-start}.jba .bhd h3{font-size:20px;line-height:28px}.jba .bseg button{padding:0 12px}.jba .el1 span{margin-left:0;width:100%}.jba .lgd{margin:0 0 12px;justify-content:flex-start}.jba .fr2 .dg{padding:6px}.jba .fr2 .dg svg{height:120px}.jba .rwt img{width:130px;height:130px}.jba .bah0 .bt{width:100%}.jba .lgs dl div{flex-wrap:wrap;gap:0 12px}.jba .lgs dd{white-space:normal;text-align:left}}
`;
  function mount(x, c) {
    C = c; if (el !== x) { offDrops(); el = x; el.addEventListener('click', onClick); }
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    draw();
  }
  window.JamFieldBa = { mount, off: offDrops };
})();
