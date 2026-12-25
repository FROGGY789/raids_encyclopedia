/* notes-dun-tamtara.js — 탐타라 묘소 (4인 던전 · 일반)
 * 열쇠 dun-tamtara · 페이즈 dta1~dta4 · lv 16 · 파티 4명(T1 H1 D1 D2)
 * 자료: 공개 위키(던전 · 보스 문서) · 한섭 · 영문 게임 데이터 이름(기술 · 몹 · 지명)
 * 지형: 위치 데이터 없음 → 둥근 방 예시 배치 · 보스 북쪽 · 파티 남쪽 · 탱커 북쪽
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js dun-tamtara */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { P, stack, chain } = H;

  // ── 도우미 ──
  const RN = ['T1', 'H1', 'D1', 'D2'];
  const B = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 12, c }, o);
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const CN = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);

  // ── 보스 · 몹 ──
  const VS = '보이드 영혼파쇄자', GD = '사토장이', PR = '달라가브 사제', OC = '원념의 옥타벨', ORB = '사교의 보주';
  const GAL = '절대왕 갈반스', IMP = '절대왕의 시종', MITE = '묘소 거미전갈 유충', SKEL = '해골 병사';
  const BC = { [VS]: '#5a4a8a', [GD]: '#7a6a55', [PR]: '#8a5a8a', [OC]: '#6a3a6a', [ORB]: '#9a6ad0', [GAL]: '#6a5a3a', [IMP]: '#8a6aa0', [MITE]: '#6a7a4a', [SKEL]: '#c8c0a8' };
  const BXY = [0, -10];
  const BOSS = (n, o = {}) => B(n, BXY, BC[n], Object.assign({ r: 14 }, o));
  const HOME = { T1: [0, -34], D1: [16, 8], H1: [-14, 34], D2: [14, 34] };
  const ENTRY = stack([0, 44], RN, 0.8);
  // 제단 적을 모아 잡는 자리(T1 북쪽에 적 · 파티 남쪽)
  const PACK = { T1: [0, -34], D1: [20, -24], H1: [-14, 22], D2: [14, 22] };
  const GSPOT = [[-14, -52], [14, -52], [-26, -60], [26, -60]];
  const ORBXY = P(0, 82);

  // 제단 적 + 보이드 영혼파쇄자 한 판 (n = 사토장이 수, boss2 = 함께 나오는 우두머리)
  const altar = (n, boss2, first) => {
    const gds = Array.from({ length: n }, (_, i) => B(i ? GD + '#' + (i + 1) : GD, [GSPOT[i][0] * 2.2, GSPOT[i][1] + 6], BC[GD], Object.assign({ r: 10, gq: 2 }, i ? { nl: 1 } : {})));
    const lead = B(boss2, [0, -78], BC[boss2], { r: 11, gq: 2 });
    const bm = Object.fromEntries(gds.map((g, i) => [g.b, GSPOT[i]]).concat([[boss2, [0, -66]]]));
    return { gds, lead, bm };
  };

  const soul = (id, name, color, n, boss2, wake) => {
    const A = altar(n, boss2), j = (boss2.charCodeAt(boss2.length - 1) - 0xac00) % 28 ? '을' : '를';
    return { id, name, color, wake,
      cards: [
        { h: `제단의 적(사토장이 ${n} · ${boss2} 1) → 보이드 영혼파쇄자 · 인선더 끊기 · 힐난 피하기`, cast: '인선더',
          cap: `사토장이 ${n}마리와 ${boss2}${j} 먼저 처치하면 보이드 영혼파쇄자 등장 · 기술은 첫 번째와 같음`,
          d: [...A.gds, A.lead, BOSS(VS, { sq: 3, gq: 7 }), CN(BXY, 0, 90, 50, 6, 'bad', 6, { dl: 0.5 }), B(ORB, ORBXY, BC[ORB], { r: 10, sq: 7, gq: 7, out: 'fade' })],
          start: ENTRY,
          steps: [
            `[${GD}] 제단의 적: 사토장이 ${n}마리와 ${boss2}${j} T1이 한곳에 모아 잡습니다.`,
            `[${GD}] 처치: D1 · D2가 함께 공격해 제단의 적을 모두 쓰러뜨립니다.`,
            `[${VS}] 등장: 제단의 적을 모두 처치하면 나타납니다.`,
            '[인선더] 첫 시전: 방해 기술이 있는 사람(예: T1)이 끊습니다.',
            '[암흑 구체] T1에게 약한 추가 피해: H1은 T1 체력을 관리합니다.',
            '[힐난] 부채꼴 범위: T1 말고는 보스 정면을 피합니다.',
            `[${ORB}] 처치 후: 보스를 쓰러뜨린 뒤 사교의 보주를 무력화합니다.`
          ],
          seq: [
            { s: '한곳에 모으기', mv: PACK, bm: A.bm, tg: { T1: GD, D1: boss2, D2: GD } },
            { s: '제단 적 처치', tg: { D1: GD, D2: GD } },
            { s: '보스 등장', mv: HOME, tg: { T1: VS, D1: VS, D2: VS } },
            { s: '인선더 끊기', cast: '인선더', by: VS, mk: ['T1'], mkc: '#f0c040' },
            { s: '암흑 구체', cast: '암흑 구체', by: VS, mk: [] },
            { s: '정면 피하기', cast: '힐난', by: VS },
            { s: '보주 무력화', mv: { D2: P(0, 68) } }
          ],
          seqMap: [1, 2, 3, 4, 5, 6, 7],
          kp: ['제단 적 먼저 → 보스 등장', '인선더 첫 시전 = 방해'] }
      ] };
  };

  H.add({
    key: 'dun-tamtara', raid: '탐타라 묘소', names: ['탐타라 묘소'], en: ['the tam-tara deepcroft'], lv: 16,
    RN, BC,
    ov: { title: '한눈에 보는 탐타라 묘소', one: '사교 집단이 점거한 지하 묘소 던전. 보이드 영혼파쇄자 3회 → 절대왕 갈반스 순서입니다.',
      lines: ['제단의 적을 모두 처치하면 **보이드 영혼파쇄자** 등장(총 3회) → 처치 후 **사교의 보주** 무력화', '봉인 결계가 길을 막으면 **사교의 염주**를 얻어 사용해 해제', '절대왕 갈반스는 **절대왕의 시종**이 살아 있는 동안 무적 → 시종 먼저'],
      text: '입장: 검은장막 숲 중부삼림 (X:19, Y:28) · 퀘스트 「어두컴컴한 지하묘소」 완료 후. 보이드 영혼파쇄자의 인선더는 첫 시전을 방해 기술로 끊습니다.',
      flow: [['보이드 영혼파쇄자 (첫 번째)', '사토장이 2 · 달라가브 사제', '인선더 = 방해', '#5a4a8a'], ['보이드 영혼파쇄자 (두 번째)', '사토장이 3 · 달라가브 사제', '힐난 = 정면 피하기', '#4a3a7a'], ['보이드 영혼파쇄자 (세 번째)', '사토장이 4 · 원념의 옥타벨', '사교의 보주 무력화', '#3a2a6a'], ['절대왕 갈반스', '정신파괴 = 원 밖', '시종 먼저 = 무적 해제', '#6a5a3a']] },
    PH: chain([
      /* ---------------- 보이드 영혼파쇄자 (첫 번째) ---------------- */
      { id: 'dta1', name: '준비 · 보이드 영혼파쇄자 (첫 번째)', color: '#5a4a8a',
        wake: '제단의 적(사토장이 2 · 달라가브 사제 1)을 모두 처치하면 보이드 영혼파쇄자가 나타납니다.',
        cards: [
          { h: '준비 · 4인 기본 자리 · 제단 적 먼저 → 보이드 영혼파쇄자 등장', cast: '',
            cap: '파티는 T1 · H1 · D1 · D2 넷 · 제단의 적을 모두 처치하면 보스 등장',
            d: [B(GD, [-30, -46], BC[GD], { r: 10, gq: 3 }), B(GD + '#2', [30, -46], BC[GD], { r: 10, gq: 3, nl: 1 }), B(PR, [0, -78], BC[PR], { r: 11, gq: 3 }), BOSS(VS, { sq: 4 })],
            start: ENTRY,
            steps: [
              '[사토장이] 제단의 적: 사토장이 2마리와 달라가브 사제 1마리를 T1이 한곳에 모아 잡습니다.',
              '[달라가브 사제] 함께 공격: D1 · D2가 모인 적을 공격하고, H1은 T1 체력을 관리합니다.',
              '[사토장이] 처치: 제단의 적을 모두 쓰러뜨립니다.',
              '[보이드 영혼파쇄자] 등장: 제단의 적을 모두 처치하면 나타납니다. T1이 잡고 정면에 섭니다.'
            ],
            seq: [
              { s: '한곳에 모으기', mv: PACK, bm: { [GD]: [-14, -52], [GD + '#2']: [14, -52], [PR]: [0, -64] }, tg: { T1: GD } },
              { s: '함께 공격', tg: { D1: PR, D2: GD + '#2' } },
              { s: '제단 적 처치', tg: { D1: GD, D2: GD } },
              { s: '보스 등장', mv: HOME, tg: { T1: VS, D1: VS, D2: VS } }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['제단 적 먼저', 'T1 정면 · 나머지 옆과 뒤'] },

          { h: '인선더 = 첫 시전은 방해 · 암흑 구체 · 힐난 = 정면 부채꼴', cast: '인선더',
            cap: '인선더 = 자동 공격에 번개 추가 피해를 붙이는 강화(첫 시전은 끊을 수 있음) · 힐난 = 부채꼴 범위',
            d: [BOSS(VS, { gq: 4 }), CN(BXY, 0, 90, 50, 3, 'bad', 3, { dl: 0.5 }), B(ORB, ORBXY, BC[ORB], { r: 10, sq: 5, gq: 5, out: 'fade' })],
            start: HOME,
            steps: [
              '[인선더] 자동 공격 강화: 첫 시전을 방해 기술이 있는 사람(예: T1)이 끊습니다.',
              '[암흑 구체] T1에게 약한 추가 피해: H1은 T1 체력을 관리합니다.',
              '[힐난] 부채꼴 범위: T1 말고는 보스 정면을 피합니다.',
              '[보이드 영혼파쇄자] 처치: D1 · D2는 계속 옆과 뒤에서 공격합니다.',
              '[사교의 보주] 처치 후: 사교의 보주를 무력화합니다.'
            ],
            seq: [
              { s: '인선더 끊기', cast: '인선더', by: VS, mk: ['T1'], mkc: '#f0c040' },
              { s: '암흑 구체', cast: '암흑 구체', by: VS, mk: [] },
              { s: '정면 피하기', cast: '힐난', by: VS },
              { s: '보스 처치', tg: { D1: VS, D2: VS } },
              { s: '보주 무력화', mv: { D2: P(0, 68) } }
            ],
            seqMap: [1, 2, 3, 4, 5],
            fx: [['e', '인선더', '보이드 영혼파쇄자', '자동 공격에 번개 추가 피해', '첫 시전을 방해']],
            kp: ['인선더 첫 시전 = 방해', '힐난 = 정면 비우기'] }
        ] },

      /* ---------------- 보이드 영혼파쇄자 (두 번째 · 세 번째) ---------------- */
      soul('dta2', '보이드 영혼파쇄자 (두 번째)', '#4a3a7a', 3, PR, '두 번째 제단: 사토장이 3마리와 달라가브 사제 1마리를 먼저 처치합니다.'),
      soul('dta3', '보이드 영혼파쇄자 (세 번째)', '#3a2a6a', 4, OC, '세 번째 제단: 사토장이 4마리와 원념의 옥타벨을 먼저 처치합니다.'),

      /* ---------------- 절대왕 갈반스 ---------------- */
      { id: 'dta4', name: '절대왕 갈반스', color: '#6a5a3a',
        wake: '최종 보스. 절대왕의 시종이 살아 있는 동안 보스는 무적이니 시종부터 처치합니다.',
        cards: [
          { h: '정신파괴 = 보스 둘레 원 · 맞으면 마비 → 원 밖으로', cast: '정신파괴',
            cap: '보스 중심 원형 범위 · 맞으면 마비 · 시전이 보이면 범위 밖으로',
            d: [BOSS(GAL), ZC(BXY, 30, 2, 'warn', 2), ZC(BXY, 30, 3, 'bad', 3, { dl: 0.5 })],
            start: ENTRY,
            steps: [
              '[절대왕 갈반스] 기본 자리: T1이 보스를 잡고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.',
              '[정신파괴 전조] 시전이 보이면: 곧 보스 둘레 원형 범위가 옵니다. 맞으면 마비에 걸립니다.',
              '[정신파괴] T1 · D1도 원 밖으로 벗어납니다: 원이 터질 때 밖에 있으면 괜찮습니다.',
              '[기본 자리] 다시 붙기: 원이 사라지면 보스 곁으로 돌아가 공격합니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: GAL, D1: GAL, D2: GAL } },
              { s: '원 예고', cast: '정신파괴', by: GAL },
              { s: '원 밖으로', mv: { T1: [0, -48], D1: [30, 18] } },
              { s: '다시 붙기', mv: { T1: HOME.T1, D1: HOME.D1 } }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['정신파괴 = 원 밖으로', '맞으면 마비'] },

          { h: '쫄 소환 = 절대왕의 시종 먼저 → 무적 해제 · 흡혈의 손길', cast: '흡혈의 손길',
            cap: '절대왕의 시종이 보스와 연결되면 보스 무적 · 묘소 거미전갈 유충과 해골 병사도 소환 · 시종을 우선 처치',
            d: [BOSS(GAL), B(IMP, P(300, 66), BC[IMP], { r: 10, sq: 1, gq: 4 }), ZC(BXY, 20, 1, 'buf', 4, { c: '#e0b040' }),
              B(MITE, P(60, 80), BC[MITE], { r: 10, sq: 2, gq: 5 }), B(SKEL, P(30, 84), BC[SKEL], { r: 10, sq: 2, gq: 5 })],
            start: HOME,
            steps: [
              '[절대왕의 시종] 등장: 시종이 보스와 연결되고, 연결되어 있는 동안 보스는 무적입니다.',
              '[묘소 거미전갈 유충 · 해골 병사] 소환: 보스가 함께 불러냅니다. T1이 붙잡아 둡니다.',
              '[절대왕의 시종] 우선 처치: D1 · D2가 시종부터 공격합니다.',
              '[무적 해제] 시종이 쓰러지면: 연결이 끊어지고 보스를 공격할 수 있습니다.',
              '[흡혈의 손길] 첫 쫄 무리 이후: T1에게 약한 추가 피해를 주고 체력을 흡수합니다. H1은 T1 체력을 관리합니다.'
            ],
            seq: [
              { s: '시종 연결', beam: { from: IMP, to: GAL, c: '#e0b040' } },
              { s: '쫄 소환', bm: { [MITE]: [20, -44], [SKEL]: [-20, -46] }, tg: { T1: MITE }, beam: { from: IMP, to: GAL, c: '#e0b040' } },
              { s: '시종 먼저', mv: { D1: P(300, 44), D2: P(270, 40) }, tg: { D1: IMP, D2: IMP }, beam: { from: IMP, to: GAL, c: '#e0b040' } },
              { s: '무적 해제', tg: { D1: GAL, D2: GAL } },
              { s: '남은 쫄', mv: { D1: P(45, 42), D2: P(300, 50) }, tg: { T1: MITE, D1: MITE, D2: SKEL } },
              { s: '흡혈의 손길', cast: '흡혈의 손길', by: GAL, mv: { D1: HOME.D1, D2: HOME.D2 }, tg: { T1: GAL } }
            ],
            seqMap: [1, 2, 3, 4, 6],
            fx: [['e', '무적', '절대왕 갈반스', '시종과 연결되어 있는 동안', '시종 처치']],
            kp: ['시종 먼저 = 무적 해제', '흡혈의 손길 = T1 힐 관리'] }
        ] }
    ]),
    SRC: [
      ['공개 위키 · 던전 문서', 'https://ffxiv.consolegameswiki.com/wiki/The_Tam-Tara_Deepcroft'],
      ['공개 위키 · 보스 문서 (보이드 영혼파쇄자)', 'https://ffxiv.consolegameswiki.com/wiki/Void_Soulcounter'],
      ['공개 위키 · 보스 문서 (절대왕 갈반스)', 'https://ffxiv.consolegameswiki.com/wiki/Galvanth_the_Dominator'],
      ['공개 위키 · 몹 문서 (절대왕의 시종)', 'https://ffxiv.consolegameswiki.com/wiki/Inconspicuous_Imp'],
      ['공개 위키 · 몹 문서 (원념의 옥타벨)', 'https://ffxiv.consolegameswiki.com/wiki/Octavel_the_Unforgiving'],
      ['게임 데이터 · 영문 몹 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/BNpcName.csv'],
      ['게임 데이터 · 영문 기술 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Action.csv'],
      ['게임 데이터 · 영문 상태 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Status.csv'],
      ['게임 데이터 · 한글 몹 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/BNpcName.csv'],
      ['게임 데이터 · 한글 기술 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Action.csv'],
      ['게임 데이터 · 한글 아이템 · 물건 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/EventItem.csv'],
      ['게임 데이터 · 한글 지명', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/PlaceName.csv'],
      ['게임 데이터 · 한글 던전 정보', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ContentFinderCondition.csv']
    ],
    audit: '공개 위키의 던전 · 보스 문서와 한섭 · 영문 게임 데이터(기술 · 몹 · 지명 이름)를 대조해 씀 · 영상은 보지 않음 · 위치 데이터가 없어 방 모양 · 자리는 예시 · 확인 못 함: 어느 제단에 어느 적 무리가 있는지 · 시종 · 유충 · 해골 병사의 수 · 사교의 보주 무력화 방법 · 힐난 · 정신파괴의 예고 표시 여부'
  });
})();
