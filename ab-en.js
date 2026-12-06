/* ab-en.js — 한섭 기술 이름 → 영어 이름 (게임 데이터 Action.csv 한·영을 같은 ID로 맞춤).
 * 공략 카드는 영어 음역(예: 카오틱 스트라이크)이라 로그의 한섭 이름(혼돈의 일격)과 이어 주려고 씀. 공략 카드 en 칸에 나오는 이름만 담음 */
window.JAM_AB_EN={"エーテル吸収":"Aether Drain","プレイ":"Prey","ボディスラム":"Body Slam","거룩한 십자가":"Sacred Cross","게이르스코굴":"Geirskogul","격변":"Upheaval","고드름 낙하":"Icicle Impact","고래수염 폭탄":"Baleen Bomb","공중 도약":"Skyward Leap","공포의 물결":"Dread Tide","관통산탄":"Surpanakha","광염: 발단":"Prelude to Liberation","광염: 전개":"Liberation","광염: 절정":"Swift Liberation","광염: 파멸":"Final Liberation","굳건한 신앙":"Faith Unmoving","궁극의 종말":"Ultimate End","귀무신":"Tapasya","급수":"Deep Draught","깃털비":"Feather Rain","꼬리 쓸기":"Tail End","꼬리 채찍":"Tail Whip","꼬리 휩쓸기":"Tail End","나선 관통":"Spiral Pierce","나선 찌르기":"Spiral Thrust","낙뢰":"Lightning Bolt","날카로운 돌풍":"Sharp Gust","남십자성":"Southern Cross","뇌신의 북소리":"Rolling Thunder","뇌우고기압":"Mesohigh","눈사태":"Avalanche","다이아몬드 더스트":"Diamond Dust","대 드래곤 쇠뇌":"Dragonkiller","대격진":"Upheaval","대기 폭발":"Aerial Blast","대선풍":"Great Whirlwind","대지 붕괴":"Geocrush","대지의 무게":"Weight of the Land","대폭발":"Heavy Impact","돌진":"Onrush","동장군 폭풍":"Hiemal Storm","뜨거운 꼬리":"Hot Tail","뜨거운 날개":"Hot Wing","뜨거운 바람":"Searing Wind","라촌":"Ratzon","마녀의 수레바퀴":"Wicked Wheel","마른 물갈퀴":"Dry Fin","마신의 분노":"Fiendish Rage","매서운 얼음창":"Biting Halberd","메테오":"Meteor","몸통 박기":"Body Slam","무거운 충격":"Heavy Impact","무신갑":"Warlord Shell","무신섬":"Blinding Blade","바다의 포효":"Tidal Roar","바람의 칼날":"Friction","바위 쪼개기":"Rock Buster","바위폭탄":"Bomb Boulders","반동 기류":"Slipstream","번개":"Lightning Bolt","번개 머리":"Thunderhead","번개 발생":"Lightning Bolt","번개 불꽃":"Thunderspark","번개 충격":"Shock Strike","번개 폭풍":"Thunderstorm","벌컨 버스트":"Vulcan Burst","부조화의 벌":"Dischordant Cleansing","분리":"Split","불멸혼":"Atma-Linga","불사르기":"Burn","비바람":"Rain Storm","비상":"Soar","빙설난무":"Glass Dance","빛의 이슬":"Light Dew","삭풍의 노래":"Mistral Song","삭풍의 비명":"Mistral Shriek","산 쪼개기":"Mountain Buster","산사태":"Landslide","삼중 강타":"Triple Trial","선더라":"Thunder II","성스러운 방패 강타":"Holy Shield Bash","소각":"Incinerate","소각 처분":"Incinerate","소름 끼치는 포효":"Horrid Roar","숙청":"the Purge","신념":"Conviction","신성한 검무":"Holy Bladedance","신통력":"Bloody Fuller","심판의 낙뢰":"Judgment Bolt","심판의 벼락":"Judgment Bolt","쌍둥이 영혼":"Twin Spirit","아스칼론의 광휘":"the Light of Ascalon","아인 소프":"Ein Sof","아인 소프 오르":"Ein Sof Ohr","아크 몬":"Akh Morn","압도":"Overpower","얼음 선풍":"Ciclicle","얼음검":"Icebrand","얼음불 문장":"Broken Seal","에테르 흡수":"Aether Drain","역장":"Force Field","연소":"Burn","열풍":"Searing Wind","염옥의 사슬":"Infernal Fetters","영구동토":"Permafrost","영원의 동토":"Permafrost","영적 지혜":"Gnosis","예소드 붕괴":"Yesod","옭아매기":"Tether","용암 분출":"Eruption","우박 폭풍":"Hailstorm","원한의 번개":"Bloodrage","월기탄":"Laughing Rose","이럽션":"Eruption","이행":"Execute","인두질":"Cauterize","인시너레이트":"Incinerate","일대일 결투":"Holmgang","절대영도":"Absolute Zero","죽음의 화살비":"Rain of Death","지혜의 무기":"Arms of Wisdom","진공파":"Vacuum Wave","진홍 회오리":"Crimson Cyclone","차원 파괴":"Dimensional Collapse","창천 태세":"Divine Right","천뢰장":"Heavenly Strike","천상의 불꽃":"Heavensflame","천상의 일격":"Heavenly Strike","충천격":"Pillars of Heaven","친타마니":"Cintamani","퀘이사":"Quasar","태고의 눈물":"Primal Tears","태풍의 눈":"Eye of the Storm","티르핑":"Tyrfing","폭렬 난사":"Vulcan Burst","폼폼 메테오":"Pom Meteor","푸른번개 방전":"Rolling Thunder","플레어":"Flare","하강 기류":"Downburst","하이 점프":"High Jump","할로네의 창":"Spear of the Fury","해일":"Tidal Wave","헤세드":"Chesed","혼돈의 일격":"Chaotic Strike","혼의 사슬":"Soul Tether","홀리 메테오":"Holy Meteor","회전모그마":"Moogle-Go-Round","흩뿌리기":"Scatter"};
/* 한섭에 번역이 안 된 내부 기술 이름(일본어, 예: 「透明：タイタン：岩の牢獄」)을 읽을 수 있게.
 * 「透明」 = 보이지 않는 보조 몬스터. 뒤쪽 기술 이름 + (누가) 로 바꿈 → 「화강암 감옥 (타이탄)」 */
window.JamKoName = (function () {
  const W = [['透明：', ''], ['ターゲッティング/ノーマル', '일반 조준 공격'], ['ターゲッティング', '조준 공격'], ['ノーマル', '일반'], ['ギミック汎用', '기믹'], ['タイタン', '타이탄'], ['イフリート', '이프리트'], ['ガルーダ', '가루다'], ['リヴァイアサン', '리바이어선'], ['シヴァ', '시바'], ['ラムウ', '라무'], ['モーグリ', '모그리'], ['善王モグル・モグXII世', '선왕 모그루 모그 XII세'], ['アルテマウェポン', '알테마 웨폰'], ['ビスマルク', '비스마르크'], ['ラーヴァナ', '라바나'],
    ['岩の牢獄', '화강암 감옥'], ['引き寄せ', '끌어당기기'], ['炎獄の楔', '염옥의 말뚝'], ['攻撃', '공격'], ['登場', '등장'], ['ジャンプ', '점프'], ['着地', '착지'], ['召喚', '소환'], ['出現', '출현'], ['復活', '부활'], ['怒りオン', '분노'], ['角', '뿔'], ['爆発', '폭발'], ['消去', '사라짐'], ['移動', '이동'], ['ワープ', '순간이동'], ['退場', '퇴장'], ['範囲', '범위'], ['ノックバック', '넉백']];
  const JP = /[぀-ヿ一-鿿]/;
  return n => {
    if (!n || !JP.test(n)) return n;
    let s = String(n); W.forEach(([a, b]) => { s = s.split(a).join(b); });
    // 표에 없는 일본어가 남으면: 앞(누가 · 어디서) 조각은 빼고, 기술 이름 자리는 「이름 없는 기술」
    let p = s.split('：').map(x => x.trim()).filter(Boolean);
    if (p.some(x => JP.test(x))) { const last = p[p.length - 1]; p = p.slice(0, -1).filter(x => !JP.test(x)).concat(JP.test(last) ? last.replace(/^([^(]*?)(\s*\([^)]*\))?$/, (m, a, b) => (JP.test(a) ? '이름 없는 기술' : a) + (b && !JP.test(b) ? b : '')) : last); }
    return p.length > 1 ? `${p[p.length - 1]} (${p.slice(0, -1).join(' · ')})` : (p[0] || n);
  };
})();
/* 한섭 데이터에 이름이 빈 기술은 로그에 「Unknown_7A4F」(뒤는 기술 번호)로 찍힘.
 * 같은 번호를 게임 데이터(xivapi)에서 일본어 · 영어 이름으로 찾아 위 JamKoName 으로 읽히게 바꿈. 못 찾으면 「이름 없는 기술」.
 * JamUnk.fix(sum) → 전투 기록 안의 모든 글자를 한 번에 바꿔 줌 (Promise) · JamUnk.label(n) → 이미 찾아 둔 것만 바로 */
window.JamUnk = (function () {
  const KEY = 'jamkeon.unkAb', RE = /^unknown_([0-9a-f]{1,6})$/i;
  let C = {}; try { C = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { C = {}; }
  const ko = n => (window.JamKoName ? window.JamKoName(n) : n);
  const label = n => { const m = RE.exec(String(n || '').trim()); if (!m) return n; const v = C[parseInt(m[1], 16)]; return v || '이름 없는 기술'; };
  function walk(o, f, d = 0) {
    if (!o || typeof o !== 'object' || d > 6) return;
    for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { if (RE.test(v.trim())) o[k] = f(v); } else if (v && typeof v === 'object') walk(v, f, d + 1); }
  }
  const JPR = /[぀-ヿ]/;
  function jp(o, d = 0) {
    if (!o || typeof o !== 'object' || d > 6) return;
    for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { if (JPR.test(v) && !/^(name|who|real|player|by)$/.test(k)) o[k] = ko(v); } else if (v && typeof v === 'object') jp(v, d + 1); }
  }
  function ids(o, out, d = 0) {
    if (!o || typeof o !== 'object' || d > 6) return out;
    for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { const m = RE.exec(v.trim()); if (m) out.add(parseInt(m[1], 16)); } else if (v && typeof v === 'object') ids(v, out, d + 1); }
    return out;
  }
  async function fix(sum) {
    if (!sum) return sum;
    const need = [...ids(sum, new Set())].filter(x => x > 0 && x < 1e6 && !(x in C));
    for (let i = 0; i < need.length; i += 80) {
      const c = need.slice(i, i + 80);
      const get = async rows => { try { const r = await fetch(`https://v2.xivapi.com/api/sheet/Action?rows=${rows.join(',')}&fields=Name@ja,Name@en`); return r.ok ? (await r.json()).rows || [] : null; } catch (e) { return []; } };
      let rows = await get(c);
      if (rows === null) { rows = []; for (const x of c) rows.push(...((await get([x])) || [])); } // 없는 번호 하나 때문에 묶음 전체가 거절되면 하나씩
      rows.forEach(x => { const f = x.fields || {}, ja = (f['Name@ja'] || '').trim(), en = (f['Name@en'] || '').trim(), k = ja ? ko(ja) : '';
        C[x.row_id] = k && !/[぀-ヿ一-鿿]/.test(k) ? k : en || k || ''; });
      c.forEach(x => { if (!(x in C)) C[x] = ''; });
    }
    if (need.length) try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) { }
    walk(sum, label);
    jp(sum);   // 예전에 저장된 기록 안에 남은 일본어 기술 이름도 한국어로
    return sum;
  }
  return { fix, label };
})();
