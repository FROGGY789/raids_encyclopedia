/* raids.js — 랜딩 카드(절 목록) 관리
 *
 * - 저장소 gh-pages 의 raids.json 에서 카드 목록을 읽어서 화면의 카드 배열(window.JAM_RAIDS)을 바꿈.
 * - 관리자는 오른쪽 아래 "카드 관리"에서 이름·부제·영문·코드·페이즈 수 수정, 순서 변경, 추가, 삭제 가능.
 * - 카드 id 는 사진(raid-<id>)의 열쇠라서 한 번 만들면 바뀌지 않음.
 */
(function () {
  'use strict';
  const FILE = 'raids.json';
  // 카드 이름 자동완성 · 분류별 세부 선택. [분류, 이름, 영문, 코드, 페이즈 수]
  // 한글 이름은 커뮤니티에서 흔히 쓰는 표기. 서버 공식 명칭과 다르면 이름 칸에서 고쳐 쓰면 됨
  const KINDS = [['ult', '절'], ['ex', '토벌전 (극)'], ['raid', '레이드 (8인)'], ['ally', '연합 레이드 (24인)'], ['etc', '기타']];
  const KIND_LABEL = { ult: 'Ultimate', ex: 'Extreme', raid: 'Raid', ally: 'Alliance', etc: 'Duty' };
  const D = (k, list) => list.map(x => [k].concat(x));
  const DUTIES = [].concat(
    D('ult', [['절 바하무트', 'The Unending Coil of Bahamut', 'UCoB', 5], ['절 알테마', "The Weapon's Refrain", 'UWU', 5], ['절 알렉산더', 'The Epic of Alexander', 'TEA', 4],
      ['절 용시전쟁', "Dragonsong's Reprise", 'DSR', 7], ['절 오메가', 'The Omega Protocol', 'TOP', 6], ['절 에덴', 'Futures Rewritten', 'FRU', 5]]),
    D('ex', [
      // 신생
      ['극 이프리트', 'The Bowl of Embers (Extreme)', 'EX', 1], ['극 타이탄', 'The Navel (Extreme)', 'EX', 1], ['극 가루다', 'The Howling Eye (Extreme)', 'EX', 1],
      ['극 리바이어선', 'The Whorleater (Extreme)', 'EX', 1], ['극 라무', 'The Striking Tree (Extreme)', 'EX', 1], ['극 모그루 모그 12세', 'Thornmarch (Extreme)', 'EX', 1], ['극 시바', 'The Akh Afah Amphitheatre (Extreme)', 'EX', 1],
      // 창천
      ['극 비스마르크', 'The Limitless Blue (Extreme)', 'EX', 1], ['극 라바나', 'Thok ast Thok (Extreme)', 'EX', 1], ['극 나이츠 오브 라운드', "The Minstrel's Ballad: Thordan's Reign", 'EX', 2],
      ['극 세피로트', 'Containment Bay S1T7 (Extreme)', 'EX', 2], ['극 니드호그', "The Minstrel's Ballad: Nidhogg's Rage", 'EX', 2], ['극 소피아', 'Containment Bay P1T6 (Extreme)', 'EX', 2], ['극 주르반', 'Containment Bay Z1T9 (Extreme)', 'EX', 2],
      // 홍련
      ['극 스사노오', 'The Pool of Tribute (Extreme)', 'EX', 2], ['극 락슈미', 'Emanation (Extreme)', 'EX', 2], ['극 신룡', "The Minstrel's Ballad: Shinryu's Domain", 'EX', 3], ['극 백호', 'The Jade Stoa (Extreme)', 'EX', 2],
      ['극 리오레우스', 'The Great Hunt (Extreme)', 'EX', 2], ['극 츠쿠요미', "The Minstrel's Ballad: Tsukuyomi's Pain", 'EX', 2], ['극 주작', "Hells' Kier (Extreme)", 'EX', 2], ['극 청룡', 'The Wreath of Snakes (Extreme)', 'EX', 2],
      // 칠흑
      ['극 티타니아', 'The Dancing Plague (Extreme)', 'EX', 2], ['극 이노센스', 'The Crown of the Immaculate (Extreme)', 'EX', 2], ['극 하데스', "The Minstrel's Ballad: Hades's Elegy", 'EX', 2],
      ['극 루비 웨폰', 'Cinder Drift (Extreme)', 'EX', 2], ['극 바리스', 'Memoria Misera (Extreme)', 'EX', 2], ['극 워리어 오브 라이트', 'The Seat of Sacrifice (Extreme)', 'EX', 2],
      ['극 에메랄드 웨폰', 'Castrum Marinum (Extreme)', 'EX', 2], ['극 다이아몬드 웨폰', 'The Cloud Deck (Extreme)', 'EX', 2],
      // 효월
      ['극 조디아크', "The Minstrel's Ballad: Zodiark's Fall", 'EX', 2], ['극 하이델린', "The Minstrel's Ballad: Hydaelyn's Call", 'EX', 2], ['극 종언을 노래하는 자', "The Minstrel's Ballad: Endsinger's Aria", 'EX', 2],
      ['극 바르바리시아', "Storm's Crown (Extreme)", 'EX', 2], ['극 루비칸테', 'Mount Ordeals (Extreme)', 'EX', 2], ['극 골베자', 'The Voidcast Dais (Extreme)', 'EX', 2], ['극 제로무스', 'The Abyssal Fracture (Extreme)', 'EX', 2],
      // 황금
      ['극 발리가르만다', 'Worqor Lar Dor (Extreme)', 'EX', 2], ['극 조라쟈', 'Everkeep (Extreme)', 'EX', 2], ['극 이터널 퀸', "The Minstrel's Ballad: Sphene's Burden", 'EX', 2],
      ['극 젤레니아', 'Recollection (Extreme)', 'EX', 2], ['극 수호룡 알슈베르도', 'The Windward Wilds (Extreme)', 'EX', 2], ['극 영원한 어둠', "The Minstrel's Ballad: Necron's Embrace", 'EX', 2], ['극 글라시아 라볼라스', 'Hell on Rails (Extreme)', 'EX', 2], ['극 에누오', 'The Unmaking (Extreme)', 'EX', 2]]),
    D('raid', [
      ['대미궁 바하무트: 해후편', 'The Binding Coil of Bahamut', 'T1-T5', 5], ['대미궁 바하무트: 침공편', 'The Second Coil of Bahamut', 'T6-T9', 4], ['대미궁 바하무트: 침공편(영웅)', 'The Second Coil of Bahamut (Savage)', 'T6S-T9S', 4], ['대미궁 바하무트: 진성편', 'The Final Coil of Bahamut', 'T10-T13', 4],
      ['기공성 알렉산더: 기동편', 'Alexander: Gordias', 'A1-A4', 4], ['기공성 알렉산더: 기동편(영웅)', 'Alexander: Gordias (Savage)', 'A1S-A4S', 4], ['기공성 알렉산더: 율동편', 'Alexander: Midas', 'A5-A8', 4], ['기공성 알렉산더: 율동편(영웅)', 'Alexander: Midas (Savage)', 'A5S-A8S', 4],
      ['기공성 알렉산더: 천동편', 'Alexander: The Creator', 'A9-A12', 4], ['기공성 알렉산더: 천동편(영웅)', 'Alexander: The Creator (Savage)', 'A9S-A12S', 4],
      ['오메가 델타편', 'Omega: Deltascape', 'O1-O4', 4], ['오메가 델타편 영식', 'Omega: Deltascape (Savage)', 'O1S-O4S', 4], ['오메가 시그마편', 'Omega: Sigmascape', 'O5-O8', 4], ['오메가 시그마편 영식', 'Omega: Sigmascape (Savage)', 'O5S-O8S', 4],
      ['오메가 알파편', 'Omega: Alphascape', 'O9-O12', 4], ['오메가 알파편 영식', 'Omega: Alphascape (Savage)', 'O9S-O12S', 4],
      ['에덴 각성편', "Eden's Gate", 'E1-E4', 4], ['에덴 각성편 영식', "Eden's Gate (Savage)", 'E1S-E4S', 4], ['에덴 공명편', "Eden's Verse", 'E5-E8', 4], ['에덴 공명편 영식', "Eden's Verse (Savage)", 'E5S-E8S', 4],
      ['에덴 재생편', "Eden's Promise", 'E9-E12', 4], ['에덴 재생편 영식', "Eden's Promise (Savage)", 'E9S-E12S', 4],
      ['판데모니움 변옥편', 'Pandæmonium: Asphodelos', 'P1-P4', 4], ['판데모니움 변옥편 영식', 'Pandæmonium: Asphodelos (Savage)', 'P1S-P4S', 4], ['판데모니움 연옥편', 'Pandæmonium: Abyssos', 'P5-P8', 4], ['판데모니움 연옥편 영식', 'Pandæmonium: Abyssos (Savage)', 'P5S-P8S', 4],
      ['판데모니움 천옥편', 'Pandæmonium: Anabaseios', 'P9-P12', 4], ['판데모니움 천옥편 영식', 'Pandæmonium: Anabaseios (Savage)', 'P9S-P12S', 4],
      ['아르카디아 라이트헤비급', 'AAC Light-heavyweight', 'M1-M4', 4], ['아르카디아 라이트헤비급 영식', 'AAC Light-heavyweight (Savage)', 'M1S-M4S', 4], ['아르카디아 크루저급', 'AAC Cruiserweight', 'M5-M8', 4], ['아르카디아 크루저급 영식', 'AAC Cruiserweight (Savage)', 'M5S-M8S', 4],
      ['아르카디아 헤비급', 'AAC Heavyweight', 'M9-M12', 4], ['아르카디아 헤비급 영식', 'AAC Heavyweight (Savage)', 'M9S-M12S', 4]]),
    D('ally', [
      ['크리스탈 타워: 고대인의 미궁', 'Labyrinth of the Ancients', 'CT1', 3], ['크리스탈 타워: 시르쿠스 탑', 'Syrcus Tower', 'CT2', 3], ['크리스탈 타워: 어둠의 세계', 'The World of Darkness', 'CT3', 3],
      ['보이드의 방주', 'The Void Ark', 'MH1', 3], ['금기도시 마하', 'The Weeping City of Mhach', 'MH2', 3], ['둔 스카', 'Dun Scaith', 'MH3', 3],
      ['이발리스: 왕도 라바나스터', 'The Royal City of Rabanastre', 'IV1', 3], ['이발리스: 리돌라나 대등대', 'The Ridorana Lighthouse', 'IV2', 3], ['이발리스: 오본느 수도원', 'The Orbonne Monastery', 'IV3', 3],
      ['요르하: 복제 제조 공장', 'The Copied Factory', 'NR1', 3], ['요르하: 인형들의 군사기지', "The Puppets' Bunker", 'NR2', 3], ['요르하: 패러다임스 브리치의 탑', "The Tower at Paradigm's Breach", 'NR3', 3],
      ['신화의 세계: 아글라이아', 'Aglaia', 'MY1', 3], ['신화의 세계: 에우프로시네', 'Euphrosyne', 'MY2', 3], ['신화의 세계: 탈레이아', 'Thaleia', 'MY3', 3],
      ['바나딜: 쥬노 첫 번째 걸음', 'Jeuno: The First Walk', 'VD1', 3], ['바나딜: 산도리아 두 번째 걸음', "San d'Oria: The Second Walk", 'VD2', 3]])
  );
  // 확장팩: 랜딩 빨랫줄 위 탭으로 나눠 봄. 영문 이름으로 자동 판별 (목록에 없으면 직접 고름)
  const EXPS = [['arr', '신생', 'ARR'], ['hw', '창천', 'HW'], ['sb', '홍련', 'SB'], ['shb', '칠흑', 'ShB'], ['ew', '효월', 'EW'], ['dt', '황금', 'DT']];
  const EXP_RX = [ // 순서 중요: 'Unending Coil'(홍련)을 'Coil of Bahamut'(신생)보다, 'Epic of Alexander'(칠흑)를 'Alexander'(창천)보다 먼저
    ['sb', /Unending Coil|Weapon's Refrain|Pool of Tribute|Emanation|Shinryu|Jade Stoa|Great Hunt|Tsukuyomi|Hells' Kier|Wreath of Snakes|Omega:|Rabanastre|Ridorana|Orbonne/i],
    ['shb', /Epic of Alexander|Dancing Plague|Crown of the Immaculate|Hades|Cinder Drift|Memoria Misera|Seat of Sacrifice|Castrum Marinum|Cloud Deck|Eden|Copied Factory|Puppets|Paradigm/i],
    ['ew', /Dragonsong|Omega Protocol|Zodiark|Hydaelyn|Endsinger|Storm's Crown|Mount Ordeals|Voidcast|Abyssal Fracture|Pand.monium|Aglaia|Euphrosyne|Thaleia/i],
    ['dt', /Futures Rewritten|Worqor|Everkeep|Sphene|Windward Wilds|Necron|AAC |Jeuno|San d'Oria/i],
    ['hw', /Limitless Blue|Thok ast Thok|Thordan|S1T7|Nidhogg|P1T6|Z1T9|Alexander|Void Ark|Weeping City|Dun Scaith/i],
    ['arr', /Bowl of Embers|Navel|Howling Eye|Whorleater|Striking Tree|Thornmarch|Akh Afah|Coil of Bahamut|Labyrinth of the Ancients|Syrcus|World of Darkness/i]
  ];
  const expOf = en => { const m = EXP_RX.find(([, rx]) => rx.test(String(en || ''))); return m ? m[0] : ''; };
  window.JAM_EXPS = EXPS; window.JAM_EXP_OF = expOf;
  const A = () => window.JamAdmin || { on: false };
  const fire = () => dispatchEvent(new Event('jam-raids'));
  const clean = list => list.map((r, i) => ({
    id: String(r.id), kind: r.kind || 'ult', no: String(i + 1).padStart(2, '0'), code: String(r.code || '').trim(), name: String(r.name || '').trim() || '이름 없음',
    // 토벌전/수렵전은 이름 뒤에 자동으로 붙으니 부제에서는 뺌
    tag: (t => (r.kind === 'ex' && /^(토벌전|수렵전)$/.test(t)) ? undefined : (t || undefined))(String(r.tag || '').trim()), en: String(r.en || '').trim(), exp: EXPS.some(x => x[0] === r.exp) ? r.exp : expOf(r.en), ph: String(r.name || '').trim() + ' 사진', img: /^assets\/[\w\/.-]+\.(webp|jpg|png)$/.test(r.img || '') ? r.img : undefined, n: (() => { const st = window.JamNotes && window.JamNotes.sets.find(x => x.en.includes(String(r.en || '').trim().toLowerCase())); return st ? st.PH.length : Math.max(1, Math.min(12, +r.n || 5)); })() // 기믹 노트가 있으면 그 페이즈 수
  }));
  function apply(list) {
    const R = window.JAM_RAIDS; if (!R || !Array.isArray(list) || !list.length) return;
    R.length = 0; clean(list).forEach(r => R.push(r)); fire();
  }

  async function load() {
    let txt = null;
    try {
      if (A().on && A().get) txt = await A().get(FILE);
      else { const r = await fetch(FILE, { cache: 'no-cache' }); if (r.ok) txt = await r.text(); }
    } catch (e) {}
    if (!txt) return;
    try { apply(JSON.parse(txt)); } catch (e) {}
  }
  (function wait(n) { if (window.JAM_RAIDS) load(); else if (n < 150) setTimeout(() => wait(n + 1), 100); })(0);

})();
