/* notes-<확장>-<이름>.js — <한글 공식 이름> (일반 / 영웅)
 * 열쇠 <key> · 페이즈 <id>~<id> · lv <레벨>
 * 자료: <영상 3개 이상(한섭 포함) · 위키 · 한섭 게임 데이터 이름>
 * 지형: <원형/네모 · 크기 · 낙사 여부 · 보스 위치 · 탱커 방향>
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js <key>
 * 이 파일은 틀이라 사이트에 등록되어 있지 않음 → 복사해서 notes-….js 로 만들고 index.html 에 script 추가 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { stack, chain } = H;

  // ── 도우미 ──
  const B = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 12, c }, o);
  const ZC = (xy, r, sq, k = 'bad', gq) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq } : {}, gq ? { gq } : {});   // gq = 이 장면이 끝나면 사라짐
  const PT = (deg, d) => [Math.round(Math.sin(deg * Math.PI / 180) * d), Math.round(-Math.cos(deg * Math.PI / 180) * d)];   // 0° = 북
  const R6 = ['H1', 'H2', 'D1', 'D2', 'D3', 'D4'];

  // ── 보스 · 몹 ──
  const BOSS_N = '<보스 이름>';
  const BC = { [BOSS_N]: '#6a5acd' };
  const BOSS = (xy = [0, 0], o = {}) => B(BOSS_N, xy, BC[BOSS_N], Object.assign({ r: 14 }, o));
  const HOME = Object.assign(stack([0, 26], R6, 0.6), { T1: [0, -18], T2: [12, -16] });   // 탱커 북쪽 · 나머지 남쪽 뭉침

  H.add({
    key: '<key>', raid: '<한글 공식 이름>', names: ['<한글 공식 이름>'], en: ['<english name>'], lv: 0,
    BC,
    ov: { title: '한눈에 보는 <이름>', one: '<한 줄 소개>', lines: ['<핵심 1>', '<핵심 2>'],
      flow: [['<구간>', '<기술>', '<기술>', BOSS_N]] },
    PH: chain([
      { id: '<id>a', name: '준비 · 추천 징 · <첫 기술들>', color: '#6a5acd',
        wake: '<페이즈 시작 전 한 줄: 징 · 자리 · 보스 방향>',
        cards: [
          { h: '<기술> = <핵심 한 줄>', cast: '<기술>',
            cap: '<아래 설명 한두 줄>',
            d: [BOSS(), ZC([0, 0], 20, 2, 'bad', 2)],
            start: HOME,
            steps: [
              '[<보스 기술>] 머리: 설명.',
              '[<보스 기술>] 머리: 설명.'
            ],
            seq: [
              { s: '<장면 1>', cast: '<기술>', by: BOSS_N, mk: [] },
              { s: '<장면 2>', mv: { D1: PT(90, 30) }, mvAfter: true }
            ],
            seqMap: [1, 2],
            kp: ['<외울 것>'] }
        ] }
    ]),
    SRC: [['<자료 이름>', '<주소>']],
    audit: '<무엇을 보고 썼는지 · 영상은 자막만 봄 · 확인 못 한 것>'
  });
})();
