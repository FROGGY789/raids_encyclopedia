/* review-fight.js — 회초리 전투 화면 (FFLogs 다시 만들기 + xivanalysis 방식 분석)
 *
 * review.js 가 window.JamFight.open(컨테이너, {code, fid, gql, cfg, back, saveNote, loadNotes}) 로 부름.
 * 탭: 개요 · 딜량 · 치유량 · 받은 피해 · 사망 · 버프·디버프 · 시전 타임라인 · 분석
 * 기술·버프 이름은 로그에 기록된 이름을 그대로 씀(한국 서버 로그 = 한국어 이름).
 */
(function () {
  'use strict';
  // 조사: 앞 글자 받침에 맞춰 은/는 · 이/가 · 을/를 · 과/와
  const JO = (w, j) => { const P = { '은': ['은', '는'], '는': ['은', '는'], '이': ['이', '가'], '가': ['이', '가'], '을': ['을', '를'], '를': ['을', '를'], '과': ['과', '와'], '와': ['과', '와'], '이라고': ['이라고', '라고'], '라고': ['이라고', '라고'], '으로': ['으로', '로'], '로': ['으로', '로'], '이다': ['이다', '다'], '이야': ['이야', '야'], '이에요': ['이에요', '예요'], '예요': ['이에요', '예요'], '이랑': ['이랑', '랑'], '랑': ['이랑', '랑'], '이나': ['이나', '나'], '나': ['이나', '나'] }[j]; if (!P) return j; const s = String(w == null ? '' : w).replace(/[\s'"」』)\]]+$/, ''), c = s.charCodeAt(s.length - 1); let has, ri = false; if (c >= 0xAC00 && c <= 0xD7A3) { const jj = (c - 0xAC00) % 28; has = jj !== 0; ri = jj === 8; } else if (/[0-9]$/.test(s)) { has = /[0136789]$/.test(s); ri = /[178]$/.test(s); } else if (/[a-z]$/i.test(s)) { has = /[lmnr]$/i.test(s); ri = /l$/i.test(s); } else return j; if (P[0] === '으로') return has && !ri ? '으로' : '로'; return has ? P[0] : P[1]; }; // 한국어 조사: 받침 따라 은/는·이/가·을/를·과/와·이라고/라고·으로/로(ㄹ받침은 로)…
  if (!window.JamJosa) window.JamJosa = JO;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const num = n => n == null || isNaN(n) ? '-' : Math.round(n).toLocaleString('ko-KR');
  const pct = (v, d = 1) => v == null || isNaN(v) ? '-' : (v * 100).toFixed(d) + '%';
  const lc = s => String(s || '').trim().toLowerCase();
  const JOB = { Paladin: ['나이트', 'T'], Warrior: ['전사', 'T'], DarkKnight: ['암흑기사', 'T'], Gunbreaker: ['건브레이커', 'T'], WhiteMage: ['백마도사', 'H'], Scholar: ['학자', 'H'], Astrologian: ['점성술사', 'H'], Sage: ['현자', 'H'],
    Monk: ['몽크', 'D'], Dragoon: ['용기사', 'D'], Ninja: ['닌자', 'D'], Samurai: ['사무라이', 'D'], Reaper: ['리퍼', 'D'], Viper: ['바이퍼', 'D'], Bard: ['음유시인', 'D'], Machinist: ['기공사', 'D'], Dancer: ['무도가', 'D'],
    BlackMage: ['흑마도사', 'D'], Summoner: ['소환사', 'D'], RedMage: ['적마도사', 'D'], Pictomancer: ['픽토맨서', 'D'], BlueMage: ['청마도사', 'D'], LimitBreak: ['리미트 브레이크', 'L'] };
  const ROLE_C = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545', L: '#8a7a3a' };
  const JAB = { Paladin: 'PLD', Warrior: 'WAR', DarkKnight: 'DRK', Gunbreaker: 'GNB', WhiteMage: 'WHM', Scholar: 'SCH', Astrologian: 'AST', Sage: 'SGE', Monk: 'MNK', Dragoon: 'DRG', Ninja: 'NIN', Samurai: 'SAM', Reaper: 'RPR', Viper: 'VPR', Bard: 'BRD', Machinist: 'MCH', Dancer: 'DNC', BlackMage: 'BLM', Summoner: 'SMN', RedMage: 'RDM', Pictomancer: 'PCT' };
  // 파티 칩: 직업 이름 대신 직업 아이콘(좁게) · 아이콘이 없으면 글자
  const jobIc = j => { const a = JAB[j] || (/^[A-Z]{3}$/.test(j || '') ? j : ''); return a ? `<img class="jic" src="./assets/jobs/r/${a}.png" alt="${esc(jobKo(j))}" title="${esc(jobKo(j))}" style="--rc:${ROLE_C[roleOf(j)]}" onerror="this.outerHTML='<i>${esc(jobKo(j))}</i>'">` : `<i style="background:${ROLE_C[roleOf(j)]}">${esc(jobKo(j))}</i>`; };
  const jobKo = j => (JOB[j] || [j || '?'])[0], roleOf = j => (JOB[j] || [0, 'D'])[1];
  const ICON = 'https://assets.rpglogs.com/img/ff/abilities/';

  /* 직업별 재사용 기술(게임 기술 ID, 재사용 초). 로그 언어와 상관없이 ID로 셈. 이름은 로그에서 가져옴 */
  const CD = {
    Paladin: [[20, 60], [7383, 60], [23, 30], [29, 30]], Warrior: [[7389, 60], [52, 60], [7387, 30]], DarkKnight: [[16472, 120], [7390, 60], [3639, 90], [3643, 60]], Gunbreaker: [[16138, 60], [16164, 120], [16146, 30], [16159, 60]],
    WhiteMage: [[136, 120], [3571, 40]], Scholar: [[7436, 120], [166, 60]], Astrologian: [[16552, 120], [3606, 60]], Sage: [[24318, 120]],
    Monk: [[7396, 120], [7395, 60], [25766, 90]], Dragoon: [[3557, 120], [85, 60], [3555, 60], [96, 120], [16478, 30], [83, 40]], Ninja: [[2248, 120], [36957, 120], [2258, 60], [36958, 60], [7403, 120], [16493, 90], [2264, 60]],
    Samurai: [[16482, 120], [16481, 60]], Reaper: [[24405, 120], [24393, 60]], Viper: [[34647, 120]], Bard: [[118, 120], [25785, 110], [101, 120], [107, 120], [3562, 60]], Machinist: [[2878, 120], [7414, 120], [2876, 55], [25788, 60]],
    Dancer: [[15998, 120], [16011, 120], [15997, 30], [16013, 60]], BlackMage: [[3573, 120], [25796, 120], [158, 100]], Summoner: [[25801, 120], [16508, 60]], RedMage: [[7520, 120], [7521, 110], [7517, 25]], Pictomancer: [[34675, 120]]
  };
  // 상위 기술로 바뀌는 재사용 기술: 그 레벨이면 아래 것은 「배웠는데 안 씀」으로 안 셈 (닌자 강탈 → 독무리 · 기습 → 쿠나이의 재앙)
  const CD_UP = { 2248: 36957, 2258: 36958 };
  // 부활 기술(백마 레이즈 · 소환·학자 부활 · 점성 어센드 · 현자 에게이로 · 적마 베르레이즈 · 청마 천사의 속삭임): 시전 시간은 GCD를 쓴 것으로 셈
  const RAISE = new Set([125, 173, 3603, 24287, 7523, 18317]);
  // 시전 타임라인: 막대에 마우스를 올리면 아이콘 + 기술 이름 + 시각(·시전 시간)
  (function tlTip() {
    let tip = null;
    const hide = () => { if (tip) tip.style.display = 'none'; };
    document.addEventListener('mouseover', e => {
      const r = e.target && e.target.closest && e.target.closest('.tl rect[data-tn]'); if (!r) { hide(); return; }
      if (!tip) { tip = document.createElement('div'); tip.className = 'jf-tlt'; }
      const host = [...document.querySelectorAll('dialog[open]')].pop() || document.fullscreenElement || document.body; if (tip.parentNode !== host) host.appendChild(tip);
      const d = r.dataset, E = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      tip.innerHTML = `${d.ti ? `<img alt="" src="${E(d.ti)}" onerror="this.remove()">` : ''}<div><b>${E(d.tn)}</b><small>${E(d.tt)} · ${E(d.tk)}${d.tc ? ` · 시전 ${E(d.tc)}초` : ''}</small></div>`;
      tip.style.display = 'flex'; const b = r.getBoundingClientRect(), w = tip.offsetWidth;
      tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, b.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = Math.max(6, b.top - tip.offsetHeight - 8) + 'px';
    });
    addEventListener('scroll', hide, true);
  })();
  const BURST = new Set([16472, 16164, 136, 7436, 16552, 24318, 7396, 3557, 2248, 36957, 7403, 16482, 24405, 34647, 118, 25785, 101, 2878, 7414, 15998, 16011, 3573, 25796, 25801, 7520, 7521, 34675]);
  // 파티 시너지(다른 사람 딜을 올려 주는 기술)
  const RAID = [3557, 7396, 7436, 16552, 118, 25785, 16196, 16004, 7520, 25801, 24405, 34675, 2248, 36957];
  // 항상 능력(oGCD)인 것: 직업 재사용 기술(일부 GCD 제외) + 공통 역할 기술
  const GCD_CD = new Set([15997, 15998, 16146, 16153]);
  const OGCD = new Set([...Object.values(CD).flat().map(x => x[0]).filter(g => !GCD_CD.has(g)),
    7561, 7562, 7559, 7560, 3, 7531, 7535, 7548, 7549, 7546, 7541, 7542, 7551, 7557, 7538, 7533, 7537, 7540, 7571, 7554, 7553]);
  const HEALER = /^(WhiteMage|Scholar|Astrologian|Sage)$/;
  const POT = /(Gemdraught|Tincture|Draught|Potion|탕약|강화약|각성약|의약품)/i;
  const VULN = /(받는\s*피해(량)?\s*증가|주는\s*피해(량)?\s*감소|Vulnerability Up|Damage Down|선고|Doom)/i;

  const Q_BASE = `query($c:String,$f:[Int],$st:Float,$et:Float){reportData{report(code:$c){code title startTime zone{name}
    masterData{actors{id name type subType server petOwner} abilities{gameID name icon type}}
    fights(fightIDs:$f){id name kill fightPercentage bossPercentage startTime endTime friendlyPlayers gameZone{name} enemyNPCs{id gameID}}
    playerDetails(fightIDs:$f,startTime:$st,endTime:$et)
    dmg:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageDone) heal:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Healing)
    taken:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageTaken,viewBy:Ability) takenBy:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageTaken)
    deaths:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Deaths) enemyDebuffs:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Debuffs,hostilityType:Enemies)
    rankings(fightIDs:$f)
    raid:events(fightIDs:$f,startTime:$st,endTime:$et,dataType:Casts,filterExpression:"ability.id in (${RAID.join(',')})",limit:2000){data}}}}`;
  const Q_P = `query($c:String,$f:[Int],$p:Int,$st:Float,$et:Float){reportData{report(code:$c){
    dmgAb:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageDone,viewBy:Ability,sourceID:$p) healAb:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Healing,viewBy:Ability,sourceID:$p)
    takenAb:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageTaken,viewBy:Ability,sourceID:$p) buffs:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Buffs,sourceID:$p)
    debuffs:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Debuffs,hostilityType:Friendlies,sourceID:$p) graph:graph(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageDone,sourceID:$p)}}}`;
  // 시간 정보: 파티 딜 그래프(아무도 못 친 구간 = 칠 수 없는 구간) + 적이 받은 피해 그래프(보스별 등장 구간)
  // 보스 선택 가능/불가 기록(가장 정확한 '칠 수 없는 구간')
  const Q_TU = `query($c:String,$f:[Int],$st:Float,$et:Float){reportData{report(code:$c){events(fightIDs:$f,startTime:$st,endTime:$et,hostilityType:Enemies,filterExpression:"type = \\"targetabilityupdate\\"",limit:2000){data}}}}`;
  const DOWN_KEY = 'jamkeon.review.down';
  const downOn = () => { try { return localStorage.getItem(DOWN_KEY) !== '0'; } catch (e) { return true; } };
  const Q_TIME = `query($c:String,$f:[Int],$st:Float,$et:Float){reportData{report(code:$c){pg:graph(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageDone) eg:graph(fightIDs:$f,dataType:DamageTaken,hostilityType:Enemies)}}}`;
  // 시전 기록: 전투 전체(파티 모두)를 받아서 사람별로 나눔. 사람 하나로 걸러 받으면 비는 경우가 있어서
  const Q_CASTS = `query($c:String,$f:[Int],$st:Float,$et:Float){reportData{report(code:$c){events(fightIDs:$f,dataType:Casts,startTime:$st,endTime:$et,limit:10000){data nextPageTimestamp}}}}`;
  const srcOf = e => e.sourceID != null ? e.sourceID : (e.source && e.source.id);
  const abOf = e => e.abilityGameID != null ? e.abilityGameID : (e.ability && (e.ability.guid || e.ability.gameID));

  const tdata = t => (t && t.data) || t || {};
  const entries = t => { const d = tdata(t); return d.entries || d.auras || d.damageTaken || d.playerDetails || []; };

  /* ================= 화면 ================= */
  const css = `
.jf{--bar:#8b6cff;max-width:1400px;margin:0 auto;color:#1b1420;background:none;padding:6px 0 30px}
.rv:has(.jf),dialog.rv:has(.jf){background:radial-gradient(60% 50% at 0% 0%,#dfe7ff 0%,transparent 70%),radial-gradient(50% 45% at 100% 0%,#efe2ff 0%,transparent 70%),radial-gradient(60% 55% at 85% 100%,#ffe4ee 0%,transparent 70%),radial-gradient(55% 50% at 0% 100%,#dff6ee 0%,transparent 70%),#f4f3fa fixed!important;color:#1b1420}
.rv:has(.jf) .rv-hd{border-bottom-color:#ffffffaa}
.rv:has(.jf) .rv-hd .tabs button:not([aria-pressed=true]){background:#ffffff8c}
.jf section{background:#ffffffd9!important;border:1px solid #fff!important;border-radius:26px!important;box-shadow:0 18px 44px -30px #2a2a6a66}
.jf section>h3{font-weight:800;color:#3b2e40}.jf section>h3 small,.jf .meta{color:#7d6f80}
.jf .card{background:#ffffffc8!important;border:1px solid #fff;border-radius:22px!important;box-shadow:0 14px 34px -26px #7a3a5a77}
.jf .tabs{border-bottom:0!important;background:#ffffff99;border-radius:999px;padding:4px;display:inline-flex!important;gap:2px;margin:14px 0 16px!important;max-width:100%}
.jf .tabs button{border:0!important;border-radius:999px!important;padding:8.5px 14px 7.5px!important;color:#7d6f80!important}
.jf .tabs button{transition:background .3s,color .3s}.jf .tabs button[aria-selected=true]{background:#221d3d!important;color:#fff!important;box-shadow:0 8px 18px -10px #221d3d}
.jf .pl{background:#ffffffb0!important;border-color:#fff!important;color:#1b1420!important}.jf .pl[aria-pressed=true]{background:#1b1420!important;border-color:#1b1420!important;color:#fff!important;box-shadow:0 6px 16px -8px #1b142088}
.jf .rlg{margin:0 0 14px}.jf .rlg svg{width:100%;height:auto;max-height:200px;display:block;overflow:visible}.jf .rlg .gl{stroke:#e6e2ef;stroke-width:1;vector-effect:non-scaling-stroke}.jf .rlg svg text{font-family:inherit;font-variant-numeric:tabular-nums;letter-spacing:0}.jf .rlg .gt,.jf .rlg .xt{font-size:11.5px;font-weight:600;fill:#9a93aa}.jf .rlg .ln{fill:none;stroke-width:2.5;stroke-linejoin:round;vector-effect:non-scaling-stroke}.jf .rlg .rp{cursor:pointer;outline:none}.jf .rlg .hit{fill:transparent}.jf .rlg .rp:hover .hit,.jf .rlg .rp:focus-visible .hit{fill:#7b6cf014}.jf .rlg .bt{font-size:11px;font-weight:800;opacity:.75}
.jf .rlg .d{fill:#fff;stroke:var(--c,#7b6cf0);stroke-width:2.5;vector-effect:non-scaling-stroke;transition:r .2s}.jf .rlg .d.k{fill:#ffd65a;stroke:#e0a100}.jf .rlg .rp:hover .d{r:8}.jf .rlg .rp.on .d{fill:var(--c);stroke:#fff;stroke-width:3}.jf .rlg .rp.on .xt{fill:#221d3d}.jf .rlg .vt{font-size:12px;font-weight:700;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}.jf .rlg .vt.on,.jf .rlg .vt.best{font-size:13.5px;font-weight:800}
.jf .rlg .rp:hover .vt{font-size:13.5px}
.jf .rlg .dn{fill:#ddd8e8}.jf .rlg .rp.na{cursor:progress}
.jf .cob{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-bottom:14px}
.jf .cob>div{display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:16px;min-width:0}
.jf .cob>div span{flex:none;font-size:12.5px;font-weight:800;line-height:1}
.jf .cob>div b{font-size:15px;font-weight:900;line-height:1.35;min-width:0}
.jf .cob .g{background:#e8f6ee;color:#17663c}.jf .cob .t{background:#efeafe;color:#3a2a8a}
.jf .cogrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;margin-bottom:14px}
.jf .cog2>section,.jf .cogrid>section{margin:0}
.jf .cok{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}@media(max-width:600px){.jf .cok{grid-template-columns:repeat(2,minmax(0,1fr))}}
.jf .cok>div{padding:10px 12px;border-radius:12px;background:#f7f6fb;min-width:0}
.jf .cok span{display:block;font-size:12px;font-weight:700;color:#6f6c78}
.jf .cok b{display:block;font-size:20px;font-weight:900;margin:3px 0 2px;color:#221d3d}
.jf .cod{display:block;font-size:11.5px;font-weight:700;color:#8a8f9c}
.jf .cod.up,.jf .coin .up,.jf .cobt td.up{color:#1a8a4a}.jf .cod.dn,.jf .coin .dn,.jf .cobt td.dn{color:#c0344d}
.jf .coin{margin:8px 0 0;font-size:13px;color:#4d4766;line-height:1.5}
.jf .cobt table{width:100%;border-collapse:collapse;font-size:13px}
.jf .cobt th{font-size:11.5px;font-weight:800;color:#6f6c78;text-align:right;padding:6px 8px;border-bottom:1px solid #0000000f}
.jf .cobt th:first-child,.jf .cobt td:first-child{text-align:left}
.jf .cobt td{padding:7px 8px;text-align:right;font-weight:700;border-bottom:1px solid #0000000a}
.jf .cothb{display:grid;gap:8px}
.jf .cothb>div{display:grid;grid-template-columns:118px minmax(0,1fr) 44px;gap:4px 10px;align-items:center;padding:6px 8px;border-radius:10px}
.jf .cothb>div.weak{background:#fdecef}
.jf .cothb span{font-size:13px;font-weight:800}.jf .cothb span small{display:block;font-size:11px;color:#8a8f9c;font-weight:600}
.jf .cothb u,.jf .cor u{display:block;height:10px;border-radius:6px;background:#eceaf3;overflow:hidden}
.jf .cothb u i{display:block;height:100%;background:#4b3bd6;border-radius:6px}
.jf .cothb b{font-size:13px;font-weight:900;text-align:right}
.jf .cothb em{grid-column:2/4;font-style:normal;font-size:11.5px;font-weight:700;color:#c0344d}
.jf .cothb em:empty{display:none}
.jf .cor{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr) auto;gap:10px;align-items:center;padding:5px 0}
.jf .cor .n{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jf .cor .n img{width:20px;height:20px;border-radius:5px;flex:none}
.jf .cor u i{display:block;height:100%;background:#e0782f;border-radius:6px}
.jf .cor b{font-size:12.5px;font-weight:800;color:#4d4766;white-space:nowrap}
.jf .cor .pips{display:flex;flex-wrap:wrap;gap:3px}
.jf .cor .pips i{width:11px;height:11px;border-radius:3px;border:1.5px dashed #c9c4d8;box-sizing:border-box}
.jf .cor .pips i.on{background:#1f9d55;border:0}
.jf .comg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.jf .comg>span{display:grid;grid-template-columns:22px minmax(0,1fr);gap:0 8px;align-items:center;padding:8px 10px;border-radius:12px;min-width:0}
.jf .comg>span.ok{background:#e8f6ee}.jf .comg>span.no{background:#fdecef}
.jf .comg i{grid-row:1/3;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;font-style:normal;font-size:12px;font-weight:900;line-height:22px;color:#fff}
.jf .comg .ok i{background:#1f9d55}.jf .comg .no i{background:#d0294a}
.jf .comg b{font-size:12.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jf .comg small{font-size:11px;color:#8a8f9c;font-weight:600}
.jf .dsub{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:#f1eff8;margin:0 0 14px;flex-wrap:wrap}
.jf .dsub button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 14px;border-radius:999px;font-size:13px;font-weight:800;line-height:30px;color:#5d5a78;cursor:pointer;transition:background .2s,color .2s}
.jf .dsub button:hover{background:#e6e2f4}
.jf .dsub button[aria-selected=true]{background:#221d3d;color:#fff}
@media(max-width:600px){.jf .cothb>div{grid-template-columns:92px minmax(0,1fr) 40px}.jf .cor{grid-template-columns:minmax(0,110px) minmax(0,1fr) auto}}
.jf .hero{display:grid;grid-template-columns:minmax(320px,420px) minmax(0,1fr);gap:16px;margin-bottom:14px}
@media(max-width:900px){.jf .hero{grid-template-columns:minmax(0,1fr)}}
@media(max-width:480px){.jf .hero .ringc{flex-wrap:wrap;justify-content:center}.jf .hero .ringc svg{width:160px;height:160px}.jf .hero .ringc .leg{flex:1 1 200px;min-width:0}}
.jf .hero .ringc{display:flex;align-items:center;gap:16px;margin:0}
.jf .hero .leg{display:grid;gap:10px;font-size:13px;flex:1}.jf .hero .leg div{display:grid;grid-template-columns:12px 1fr auto;gap:8px;align-items:center}.jf .hero .leg i{width:12px;height:12px;border-radius:50%}.jf .hero .leg b{font-size:19px;font-weight:900}
.jf .hero .leg .dtog{justify-self:start;font-size:11px;padding:5px 9px 4px;line-height:normal;border-radius:999px;border:1px solid #eadde3;background:#fff;color:#7d6f80;cursor:pointer}
.jf .hero .story{margin:0}.jf .hero .story h2{margin:2px 0 8px;font-size:clamp(20px,2.2vw,28px);line-height:1.3;letter-spacing:-.03em}.jf .hero .story p{margin:0;color:#5d5161;font-size:14px;line-height:1.6}
.jf .hero .leg span small{font-size:11px;font-weight:700;color:#8a8796}
.jf .hero .leg>div.prog>span,.jf .hero .leg>div.prog>b{white-space:nowrap}.jf .hero .leg>div.prog>b{grid-column:2;grid-row:1}.jf .hero .leg>div.prog>u{grid-column:1/-1;grid-row:2}.jf .hero .leg>div.prog{display:grid;grid-template-columns:1fr auto;gap:5px 8px;align-items:center;font-size:12.5px;color:#6f6c78}.jf .hero .leg>div.prog small{font-size:11px;color:#9a97a5}
.jf .hero .leg>div.prog u{display:block;height:7px;border-radius:9px;background:#ecebf1;overflow:hidden}.jf .hero .leg>div.prog u i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#7b6cf0,#4b3bd6)}.jf .hero .leg>div.prog b{font-size:12.5px;color:var(--ink,#16151a)}
.jf details.scx{margin:0 0 14px;border-radius:26px;background:#ffffffd9;border:1px solid #fff;box-shadow:0 18px 44px -30px #2a2a6a66}
.jf details.scx>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;font-weight:800;font-size:14px}.jf details.scx>summary::-webkit-details-marker{display:none}
.jf details.scx>summary::before{content:'';width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);transition:transform .15s;margin-right:2px}.jf details.scx[open]>summary::before{transform:rotate(45deg)}
.jf details.scx>summary small{font-weight:600;color:var(--sub,#6f6c78);font-size:12.5px}
.jf .scx .scg{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:0 16px 16px}@media(max-width:760px){.jf .scx .scg{grid-template-columns:1fr}}
.jf .scx .box{background:color-mix(in srgb,var(--line,#e4e2ea) 28%,transparent);border-radius:16px;padding:14px 16px}.jf .scx h4{margin:0 0 10px;font-size:14px;display:flex;justify-content:space-between;gap:8px}.jf .scx h4 small{color:var(--sub,#6f6c78);font-weight:600}
.jf .scx .it{display:grid;grid-template-columns:118px minmax(0,1fr) 34px;gap:10px;align-items:center;font-size:13px;margin:7px 0}.jf .scx .it small{color:var(--sub,#6f6c78)}.jf .scx .it u{display:block;height:7px;border-radius:9px;background:#ecebf1;overflow:hidden}.jf .scx .it u i{display:block;height:100%;border-radius:9px}.jf .scx .it b{text-align:right}
.jf .scx .ev{display:flex;gap:10px;align-items:flex-start;font-size:13px;padding:7px 0;border-top:1px solid var(--line,#e4e2ea)}.jf .scx .ev:first-of-type{border-top:0}
.jf .scx .ev .d{flex:none;box-sizing:border-box;min-width:44px;height:22px;padding:0 6px 0;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;line-height:22px;color:#fff;background:#c0392b;font-variant-numeric:tabular-nums}
.jf .scx .ev .d.z{background:#b9b5c6}.jf .scx .ev .d.q{background:#e7a93a}.jf .scx .ev b{font-size:13px}.jf .scx .ev small{display:block;color:var(--sub,#6f6c78);font-size:12px;margin-top:2px;line-height:1.45}
.jf .scx .note{font-size:12px;line-height:1.45;color:var(--sub,#6f6c78);margin:10px 0 0}
.jf .hero .chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.jf .hero .chips span{background:#fff;border-radius:999px;padding:calc(7.5px + .14em) 12px calc(6.5px + .14em);line-height:normal;font-size:12.5px;font-weight:700;box-shadow:0 4px 14px -8px #7a3a5a66}
.jf section.whip{background:#fff6f6d8!important;border:1px solid #ffd9dd!important}
.jf .chip{border-radius:999px}
.jf .jmode{position:relative;display:inline-flex;gap:4px;margin:16px 0 18px;flex-wrap:wrap;padding:5px;border-radius:24px;background:#ffffff59;border:1px solid #ffffffc0;-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);box-shadow:0 16px 40px -28px #2a2a6a88,inset 0 1px 0 #fff}
.jf .jmode button{position:relative;z-index:1;display:flex;align-items:center;gap:8px;padding:11.5px 18px 10.5px!important;border-radius:19px!important;font-size:15px!important;font-weight:900!important;background:transparent!important;color:#6b6480!important;border:0!important;transition:color .35s ease}
.jf .jmode button:hover{color:#221d3d!important}
.jf .jpick{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:12px 0 0}
.jf .jpick .jp-r{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:16px;background:#ffffff59;border:1px solid #ffffffc0;box-shadow:0 10px 26px -22px #2a2a6a88,inset 0 1px 0 #fff}
.jf .jpick .jp-r button{display:inline-flex;align-items:baseline;gap:5px;border:0;border-radius:12px;padding:6px 11px;font:inherit;font-size:13px;cursor:pointer;background:transparent;color:inherit}
.jf .jpick .jp-r button small{font-size:11px;opacity:.65;font-weight:700}.jf .jpick .jp-r button i{font-style:normal;font-size:10.5px;font-weight:900;color:#1f9d55}
.jf .jpick .jp-r button[aria-pressed=true]{background:#221d3d;color:#fff}.jf .jpick .jp-r button[aria-pressed=true] i{color:#7ee2a8}
.jf .gdph{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.jf .gdph button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:18px;background:#fff;border:1px solid #e6e3ee;border-left:6px solid var(--c);box-shadow:0 10px 24px -20px rgba(40,30,80,.5);transition:transform .15s,box-shadow .15s}
.jf .gdph button:hover{transform:translateY(-2px);box-shadow:0 16px 30px -20px rgba(40,30,80,.6)}.jf .gdph button:focus-visible{outline:2px solid #2a6fd0;outline-offset:2px}.jf .gdph button[disabled]{opacity:.5;cursor:default}
.jf .gdph .no{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--c);color:#fff;font-weight:900;font-size:13px;line-height:30px}.jf .gdph .t{min-width:0}.jf .gdph b{display:block;font-size:15px;font-weight:800;word-break:keep-all}.jf .gdph i{display:block;font-style:normal;font-size:12px;color:#55516a;font-weight:600;margin-top:2px;line-height:1.45;word-break:keep-all}.jf .gdph small{display:block;font-size:12px;color:#6f6c78;font-weight:600;margin-top:2px}
@media(prefers-color-scheme:dark){.jf .gdph button{background:#1f1d28;border-color:#2e2b3a;border-left-color:var(--c)}}
.jf .jpick .jp-t{display:inline-flex;align-items:center;gap:4px}
.jf .jpick .jp-t button{width:30px;height:30px;border-radius:50%;border:1px solid #dddbe2;background:#fff;font:inherit;font-size:17px;font-weight:900;line-height:1;cursor:pointer;color:#221d3d}.jf .jpick .jp-t button:disabled{opacity:.3;cursor:default}
.jf .jpick .jp-t select{font:inherit;font-size:13.5px;font-weight:800;padding:5px 8px;border-radius:10px;border:1px solid #dddbe2;background:#fff;color:#16151a;max-width:220px}
.jf .jpick .jp-t .meta{margin-left:4px;font-size:12px}
.jf .hrow{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap}.jf .hrow .party{margin:14px 0 4px;gap:4px}
.hrow .pgsub{margin:0}.jf .hrow.coach{flex-wrap:nowrap}.jf .hrow.coach .jmode{flex:none}.jf .hrow.coach .jmode button small{display:none}
@media(max-width:700px){.jf .hrow.coach{flex-wrap:wrap}.jf .hrow.coach .jmode{flex:0 1 auto;max-width:100%;box-sizing:border-box;overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none}.jf .hrow.coach .jmode::-webkit-scrollbar{display:none}.jf .hrow.coach .jmode button{flex:none;white-space:nowrap}}.jf .hrow.coach .jmode button{padding:9px 14px!important;font-size:14px!important}.jf .hrow.coach .party{flex-wrap:wrap;min-width:0}@media (max-width:900px){.jf .hrow.coach{flex-wrap:wrap}}.jf .party .pl .jic{width:24px;height:24px;border-radius:50%;flex:none;display:block;object-fit:cover;box-shadow:0 0 0 2px var(--rc,#888);margin-right:6px;vertical-align:middle}.jf .hrow .party .pl{padding:4.5px 10px 3.5px 5px;font-size:13px}@media(min-resolution:1.9dppx){.jf .hrow .party .pl{padding-top:4px;padding-bottom:4px}}.jf .hrow .tabs{margin:14px 0 16px!important}.jf .hrow .turow{margin:14px 0 16px}
.jf .turow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 14px}.jf .turow .tusub{margin:0}.jf .tuppt{margin-left:0;display:inline-flex;align-items:center;gap:6px;width:auto!important;border:0!important;border-radius:14px!important;padding:11px 18px!important;background:linear-gradient(135deg,#d6113f,#7b4fd6)!important;color:#fff!important;font-size:14px!important;font-weight:900!important;line-height:1.2;cursor:pointer;box-shadow:0 6px 18px rgba(123,79,214,.3);transition:transform .15s,box-shadow .15s}.jf .tuppt:hover{transform:translateY(-1px);box-shadow:0 8px 22px rgba(123,79,214,.4)}
.jf .tusub{display:inline-flex;gap:4px;padding:4px;margin:0 0 14px;border-radius:16px;background:#f3effc;border:1px solid #e4dcf7;max-width:100%;flex-wrap:wrap}.jf .tusub button{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 16px!important;border:0!important;border-radius:12px!important;background:transparent!important;color:#6b6480!important;font-size:14px!important;font-weight:900!important;line-height:1.2;cursor:pointer;transition:background .25s,color .25s}.jf .tusub button small{font-size:11px;font-weight:700;opacity:.7}.jf .tusub button:hover{color:#221d3d!important}.jf .tusub button[aria-selected=true]{background:#7b4fd6!important;color:#fff!important;box-shadow:0 8px 18px -10px #7b4fd6}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .jf .tusub{background:#262233;border-color:#3a3450}}:root[data-theme=dark] .jf .tusub{background:#262233;border-color:#3a3450}
.jf .jmode button small{font-size:11.5px;font-weight:700;opacity:.75}
.jf .jmode button[aria-pressed=true]{color:#fff!important}
.jf .jmode .jind{position:absolute;z-index:0;left:0;top:0;border-radius:19px;pointer-events:none;background:linear-gradient(135deg,#3b3170f0,#221d3df0);box-shadow:0 12px 28px -12px #221d3daa,inset 0 1px 0 #ffffff40;transition:transform .5s cubic-bezier(.2,.9,.25,1.05),width .5s cubic-bezier(.2,.9,.25,1.05),height .5s;will-change:transform}
.jf .jmode:not(:has(.jind)) button[aria-pressed=true]{background:#221d3d!important}
.jf .hrow .tabs{position:relative}.jf .hrow .tabs>button{position:relative;z-index:1}.jf .hrow .tabs>.tind{position:absolute;z-index:0;left:0;top:0;border-radius:999px;pointer-events:none;background:#221d3d;box-shadow:0 8px 18px -10px #221d3d;transition:transform .42s cubic-bezier(.2,.9,.25,1.05),width .42s cubic-bezier(.2,.9,.25,1.05),height .42s}.jf .hrow .tabs.has-tind>button[aria-selected=true]{background:transparent!important;box-shadow:none!important}
.jf .jbody{transition:opacity .16s ease,transform .16s ease}
.jf .jbody.jout{opacity:0;transform:translateY(6px)}
.jf .jbody.jin{animation:jfIn .45s cubic-bezier(.2,.8,.2,1) both}
@keyframes jfIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jf .top .jppt{margin-left:auto;display:inline-flex;align-items:center;gap:6px;border:0!important;border-radius:999px!important;padding:9px 16px!important;font-weight:900!important;font-size:14px!important;color:#fff!important;background:linear-gradient(120deg,#ff7a59,#e8457c 50%,#8a5cff)!important;box-shadow:0 12px 26px -12px #e8457c;cursor:pointer}
.jf .top .jppt[hidden]{display:none!important}
.jf .top .jshr{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 16px;border-radius:999px;border:1px solid #ffffffa0;background:#ffffffb3;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 6px 16px -8px #2a215033;font:inherit;font-size:14px;font-weight:800;line-height:38px;color:#221d3d;cursor:pointer;transition:transform .15s}.jf .top .jshr:hover{transform:translateY(-1px)}.jf .top .jshr[hidden]{display:none}.jf .top .jrf.jrf{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:26px;line-height:26px;padding:1px 12px 0 10px;border-radius:999px;border:1.5px solid var(--line,#dddbe2);background:var(--card,#fff);color:var(--ink,#221d3d);font:inherit;font-size:12.5px;font-weight:800;white-space:nowrap;word-break:keep-all;cursor:pointer;transition:border-color .15s,transform .15s}@media(min-resolution:1.9dppx){.jf .top .jrf.jrf{padding-top:.25px}}.jf .top .jrf:hover{border-color:var(--ink,#221d3d);transform:translateY(-1px)}.jf .top .jrf .ic{display:inline-block;font-size:12.5px;line-height:1}.jf .top .jrf.on .ic{animation:jrfspin 1s linear infinite}.jf .top .jrf:disabled{cursor:default;opacity:.75;transform:none}@keyframes jrfspin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.jf .top .jrf.on .ic{animation:none}}.jf .top .jshr:not([hidden])+.jppt{margin-left:8px}.jf .top .jppt:hover{filter:brightness(1.06);transform:translateY(-1px)}
.jf .pgrid1{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:14px;margin-bottom:14px}.jf .pgrid1>section{margin:0}
.jf .pgrid3{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:14px;margin-bottom:14px}.jf .pgrid3>section{margin:0}
@media(max-width:1000px){.jf .pgrid1,.jf .pgrid3{grid-template-columns:1fr}}
.jf .rbadge{display:inline-flex;align-items:center;gap:7px;margin-top:6px;padding:6px 14px 6px 6px;border-radius:999px;font-size:14px;font-weight:900;letter-spacing:-.01em;color:#fff;box-shadow:0 10px 24px -12px currentColor}
.jf .rbadge i{display:grid;place-items:center;width:24px;height:24px;line-height:24px;border-radius:50%;background:#ffffff38;font-style:normal;font-size:13px}
.jf .rbadge.nail{background:linear-gradient(120deg,#16a36a,#3ccf8e 55%,#8be3b9)}
.jf .rbadge.ok{background:linear-gradient(120deg,#2f6fe4,#5f9bff)}
.jf .rbadge.close{background:linear-gradient(120deg,#e07b12,#f6ac4a)}
.jf .rbadge.wipe{background:linear-gradient(120deg,#d6334b,#f0687c)}
.jf .rnum{display:flex;align-items:baseline;gap:8px;margin-top:12px;font:800 40px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.03em;font-variant-numeric:tabular-nums}.jf .rnum small{font-size:13px;font-weight:700;color:#7d6f80;letter-spacing:0}
.jf .rbar{height:8px;border-radius:99px;background:#eef0f6;margin-top:10px;overflow:hidden}.jf .rbar u{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#f0687c,#d6334b)}
.jf .rchips{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.jf .rchips span{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:26px;line-height:26px;background:#f4f6fb;border-radius:999px;padding:1px 10px 0;font-size:12px;font-weight:700;color:#4d5568}.jf .rchips b{color:#1b1420}
.jf .story h2{margin:2px 0 8px;font-size:clamp(19px,2vw,25px);line-height:1.3;letter-spacing:-.03em}.jf .story p{margin:0;color:#4d5568;font-size:14px;line-height:1.6}
.jf .chain{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.jf .chain span{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;height:32px;background:#fff;border-radius:12px;padding:1.5px 11px 0;line-height:32px;font-size:12.5px;font-weight:700;white-space:nowrap;box-shadow:0 4px 14px -8px #3a2a5a55}
.jf .chain b{line-height:1}.jf .chain b{color:#e5484d}
.jf .pleg{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.jf .pleg button{display:inline-flex;align-items:center;gap:6px;font-size:12.5px!important;font-weight:800!important;padding:5.75px 10px 4.25px!important;border-radius:999px!important;background:#fff!important;border:1px solid #eef0f6!important;color:#1b1420!important}
.jf .pleg button[aria-pressed=true]{outline:2px solid #1b1420}.jf .pleg i,.jf i.sw{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:middle}
.jf .pgr polyline{transition:opacity .15s,stroke-width .15s}
.jf .drows{display:grid;gap:2px}.jf .drow{display:grid;grid-template-columns:44px minmax(110px,auto) auto 1fr;gap:8px;align-items:center;padding:7px 4px;border-top:1px solid #eef0f6;font-size:13px;cursor:pointer;border-radius:8px}.jf .drow:first-child{border:0}.jf .drow:hover{background:#00000006}.jf .drow .dtm{font-variant-numeric:tabular-nums;color:#c0283a}
.jf .gk{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:8px 0;border-top:1px solid #eef0f6;font-size:13.5px;align-items:center}.jf .gkn{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}.jf .gkn button,.jf .gkn a{width:auto!important;flex:none;padding:1px 8px!important;font-size:11px!important;margin:0!important}.jf .gkc{display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap}.jf .gk:first-of-type{border:0}.jf .gk small{grid-column:1/-1;color:#7d6f80;font-size:12px}
.jf .sy{display:grid;grid-template-columns:48px 1fr;gap:10px;align-items:center;padding:6px 0;font-size:12.5px;border-bottom:1px dashed color-mix(in srgb,var(--line,#dddbe2) 70%,transparent)}.jf .sy:last-of-type{border-bottom:0}.jf .sy>b{margin:0;font-size:14px;line-height:24px;font-variant-numeric:tabular-nums}.jf .sy .row{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:0}.jf .sy .row span{line-height:18px}.jf .sy .row span{border-radius:8px;padding:3px 7px;font-weight:800;font-size:11.5px;background:#e6f7ee;color:#167a4a}.jf .sy .row span.late{background:#ffe7e9;color:#c0283a}
.jf td.go{font-size:12px;font-weight:800;color:#7a5cff;white-space:nowrap}
.jf .bwin{display:block;padding:14px 0;border-top:1px solid #eef0f6}.jf .bwin:first-of-type{border:0}.jf .bwhd{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.jf .bwhd .up{font-weight:900;font-size:13px}.jf .bwhd .up.p{color:#1f8a55}.jf .bwhd .up.m{color:#c0283a}.jf .bwhd .up small{font-weight:700;color:#7d6f80}
.jf .bwchips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.jf .bu{display:inline-flex;align-items:center;gap:5px;background:#e6f7ee;color:#14532d;border-radius:10px;padding:4px 9px;font-size:12.5px;font-weight:800}.jf .bu img{width:18px;height:18px;border-radius:4px}.jf .bu small{font-weight:700;opacity:.75}.jf .bu.late{background:#fff1e0;color:#9a3412}.jf .bu.miss{background:#ffe7e9;color:#c0283a}
.jf table.bwtop{margin-top:8px;max-width:720px}.jf table.bwtop td{padding:4px 6px;font-size:12.5px}
.jf .bus{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.jf .bu{display:inline-flex;align-items:center;gap:5px;background:#e6f7ee;color:#14532d;border-radius:10px;padding:4px 9px;font-size:12.5px;font-weight:800}.jf .bu img{width:18px;height:18px;border-radius:4px}.jf .bu small{font-weight:700;opacity:.75}.jf .bu.late{background:#fff1e0;color:#9a3412}.jf .bu.miss{background:#ffe7e9;color:#c0283a}
.jf .btop{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:4px 18px;margin-top:10px}.jf .btop>div{display:grid;grid-template-columns:150px 1fr 60px;gap:8px;align-items:center;font-size:12.5px}.jf .btop b{text-align:right;font-variant-numeric:tabular-nums}
.jf .top{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}
.jf .top>button.back{line-height:normal;padding:calc(8px + .14em) 12px}
.jf .top h2{margin:0;font-size:24px;font-weight:900;letter-spacing:-.02em}
.jf .chip{display:inline-flex;align-items:center;gap:5px;padding:5px 9px 4px;line-height:normal;border-radius:999px;font-size:12px;font-weight:800;color:#fff;background:#8a8796;white-space:nowrap}.dcl{white-space:nowrap}.dclr{display:flex;align-items:center;gap:8px;height:24px}.dclr+.dclr{margin-top:3px}.dclr>b{display:inline-block;width:34px;text-align:left;color:#c0283a;font-variant-numeric:tabular-nums;font-weight:800;font-size:12.5px}.dclr .chip{height:22px;padding:0 10px;line-height:1;justify-content:center;box-sizing:border-box}
.jf .chip.kill{background:#2e9e55}.jf .chip.wipe{background:#d24545}
.jf .meta{color:var(--sub,#6f6c78);font-size:12.5px}
.jf .party{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 4px}
.jf .pl{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--line,#dddbe2);background:var(--bg,#f6f5f8);border-radius:999px;padding:4px 10px 4px 4px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:inherit}
.jf .pl i{font-style:normal;font-size:10.5px;color:#fff;border-radius:999px;padding:2px 6px}
.jf .party.bw .pl{padding:6px 12px}.jf .party.bw .pl .meta{font-size:11px;margin-left:4px}
.jf .pl[aria-pressed=true]{border-color:var(--ink,#16151a);box-shadow:0 0 0 2px var(--ink,#16151a) inset}
.jf .tabs{display:flex;gap:2px;border-bottom:1px solid var(--line,#dddbe2);margin:14px 0 16px;overflow-x:auto;scrollbar-width:none}
.jf .tabs button{background:none;border:0;border-bottom:3px solid transparent;border-radius:0;padding:10px 14px;font:inherit;font-weight:800;color:var(--sub,#6f6c78);cursor:pointer;white-space:nowrap}
.jf .tabs button[aria-selected=true]{color:var(--ink,#16151a);border-bottom-color:var(--bar)}
.jf .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.jf .card{border-radius:16px;padding:14px;background:var(--card,#ececef)}
.jf .card b{display:block;font-size:24px;font-weight:900;letter-spacing:-.02em;line-height:1.1}
.jf .card span{font-size:12px;color:var(--sub,#6f6c78);font-weight:700}
.jf .card small{display:block;font-size:11.5px;color:var(--sub,#6f6c78);margin-top:3px}
.jf section{border:1px solid var(--line,#dddbe2);border-radius:18px;padding:16px 18px;margin-bottom:14px;background:color-mix(in srgb,var(--card,#ececef) 35%,transparent)}
.jf section>h3{margin:0 0 10px;font-size:16px;font-weight:900;display:flex;gap:8px;align-items:baseline}
.jf section>h3 small{font-size:12px;color:var(--sub,#6f6c78);font-weight:600}
.jf .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media(max-width:900px){.jf .two{grid-template-columns:1fr}}
.jf table{width:100%;border-collapse:collapse;font-size:13px}
.jf th{font-size:11.5px;color:var(--sub,#6f6c78);font-weight:800;text-align:left;padding:6px 8px;border-bottom:1px solid var(--line,#dddbe2);white-space:nowrap}
.jf td{padding:6px 8px;border-bottom:1px solid color-mix(in srgb,var(--line,#dddbe2) 60%,transparent);vertical-align:middle}
.jf td.n,.jf th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.jf tr.me td{background:color-mix(in srgb,var(--bar) 14%,transparent)}
.jf tr.click{cursor:pointer}.jf tr.click:hover td{background:color-mix(in srgb,var(--bar) 10%,transparent)}
.jf .bar{position:relative;height:16px;border-radius:5px;background:color-mix(in srgb,var(--line,#dddbe2) 70%,transparent);min-width:90px;overflow:hidden}
.jf .bar>u{position:absolute;inset:0 auto 0 0;border-radius:5px;background:var(--bar)}
.jf .ab{display:inline-flex;align-items:center;gap:7px}
.jf .ab img{width:20px;height:20px;border-radius:4px;flex:none}.jf img[data-ic]{object-fit:contain}
.jf .job{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:18px;line-height:18px;font-size:10.5px;font-weight:800;color:#fff;border-radius:5px;padding:1px 6px 0;margin-right:6px}
.jf .ck{border:1px solid var(--line,#dddbe2);border-radius:14px;margin-bottom:8px;background:var(--bg,#f6f5f8)}
.jf .ck>summary{display:grid;grid-template-columns:22px minmax(0,1fr) 64px minmax(80px,200px);gap:10px;align-items:center;padding:12px 14px;cursor:pointer;list-style:none;font-weight:800}
.jf .ck>summary::-webkit-details-marker{display:none}
.jf .ck .ic{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:12px}
.jf .ck .v{text-align:right;font-variant-numeric:tabular-nums}
.jf .ck .bd{padding:0 14px 14px 46px;font-size:13.5px}
.jf .ck .bd p{margin:0 0 8px;color:var(--sub,#6f6c78)}
.jf .ck .bd ul{margin:0;padding-left:18px}.jf .ck .bd li{margin:3px 0}
.jf .ok{--c:#2e9e55}.jf .warn{--c:#e58a00}.jf .bad{--c:#d6113f}
.jf .ck .ic{background:var(--c)}.jf .ck .v{color:var(--c)}.jf .ck .bar>u{background:var(--c)}
.jf .sg{display:grid;grid-template-columns:34px minmax(0,1fr);gap:12px;padding:12px 0;border-bottom:1px solid var(--line,#dddbe2)}
.jf .sg:last-child{border-bottom:0}
.jf .sg .im{width:34px;height:34px;border-radius:8px;background:var(--card,#ececef);display:grid;place-items:center;overflow:hidden;font-size:16px}
.jf .sg .im img{width:100%;height:100%}
.jf .sg p{margin:0 0 6px;font-size:14px;line-height:1.55}
.jf .sev{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:800;color:#fff;border-radius:6px;padding:calc(3px + .14em) 8px;line-height:normal;margin-right:8px}
.jf .sev.s3{background:#d6113f}.jf .sev.s2{background:#e58a00}.jf .sev.s1{background:#3f7fd6}
.jf .sg .why{font-size:12.5px;color:var(--sub,#6f6c78)}
.jf .tl{overflow-x:auto;border:1px solid var(--line,#dddbe2);border-radius:12px;background:var(--bg,#f6f5f8)}
.jf .tl svg{display:block}
.jf-tlt{position:fixed;z-index:2147483000;pointer-events:none;display:flex;align-items:center;gap:9px;padding:7px 11px 7px 8px;border-radius:11px;background:rgba(22,21,26,.94);color:#fff;font:600 13px/1.3 "Pretendard Variable",Pretendard,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);white-space:nowrap}
.jf-tlt img{width:32px;height:32px;border-radius:7px;flex:none}.jf-tlt small{display:block;font-size:11.5px;font-weight:600;opacity:.72}
.jf .tl text{font:600 11px "Pretendard Variable",Pretendard,system-ui,sans-serif;fill:var(--sub,#6f6c78)}
.jf .graph svg{width:100%;height:auto;display:block}
.jf .graph text{font:600 11px "Pretendard Variable",Pretendard,system-ui,sans-serif;fill:var(--sub,#6f6c78)}
.jf .legend{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--sub,#6f6c78);margin-top:6px}
.jf .legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
.jf .loading{padding:40px 0;text-align:center;color:var(--sub,#6f6c78)}
.jf textarea{width:100%;min-height:110px;box-sizing:border-box}
.jf details.diag{margin-top:10px}.jf details.diag textarea{width:100%;min-height:160px;font:12px/1.4 ui-monospace,monospace;margin-top:6px}
.jf table.ptab{width:100%;border-collapse:collapse;font-size:13px}.jf table.ptab th{font-size:11.5px;color:var(--sub,#6f6c78);font-weight:800;padding:6px 8px;border-bottom:1px solid var(--line,#dddbe2);white-space:nowrap;text-align:left}.jf table.ptab td{padding:7px 8px;border-bottom:1px solid color-mix(in srgb,var(--line,#dddbe2) 60%,transparent);white-space:nowrap}.jf table.ptab th.n,.jf table.ptab td.n{text-align:center!important;font-variant-numeric:tabular-nums}
.jf .psb{display:inline-block;min-width:52px;text-align:center;border-radius:999px;padding:2px 8px;color:#fff;font-weight:800;background:var(--c,#8a8796)}
.jf section.whip{border:2px solid #d6113f;background:color-mix(in srgb,#fff3f5 70%,var(--bg,#f6f5f8));padding:20px 22px}
.jf section.whip.ok{border-color:#2e9e55;background:color-mix(in srgb,#effaf3 70%,var(--bg,#f6f5f8))}
.jf .whip .wh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.jf .whip .wtag{font-family:"Noto Serif KR",Georgia,serif;font-weight:700;font-size:15px;color:#fff;background:#d6113f;border-radius:999px;padding:3px 14px}
.jf .whip.ok .wtag{background:#2e9e55}
.jf .whip .whead{margin:12px 0 6px;font-family:"Noto Serif KR",Georgia,serif;font-size:clamp(22px,2.6vw,30px);font-weight:700;letter-spacing:-.01em;line-height:1.3;display:block}
.jf .whip .wlead{margin:0 0 12px;font-size:15px;line-height:1.6;max-width:900px}
.jf .whip .wline{margin:8px 0 12px}.jf .whip .wline svg{width:100%;height:34px;display:block}.jf .whip .wax{display:flex;justify-content:space-between;font-size:11.5px;color:var(--sub,#6f6c78)}
.jf .whip .wtab{width:100%;border-collapse:collapse;font-size:14px;margin:4px 0 10px}.jf .whip .wtab td{padding:7px 8px;border-bottom:1px solid color-mix(in srgb,#d6113f 18%,transparent)}.jf .whip .wtab td:first-child{font-weight:800;white-space:nowrap}
.jf .whip .wtab td:nth-child(2){white-space:nowrap;word-break:keep-all}
.jf .whip .wsub{display:block;margin-top:6px;font-size:14px}
.jf .whip .wtodo{margin-top:10px;padding:12px 14px;border-radius:12px;background:var(--bg,#f6f5f8)}.jf .whip .wtodo b{font-size:14px}.jf .whip .wtodo ol{margin:6px 0 0;padding-left:20px}.jf .whip .wtodo li{margin:4px 0;font-size:14px;line-height:1.55}
.jf .whip .wrest{margin:10px 0 0}
@media(prefers-color-scheme:dark){.jf section.whip{background:color-mix(in srgb,#3a1820 60%,var(--bg))}.jf section.whip.ok{background:color-mix(in srgb,#16301f 60%,var(--bg))}}
.jf section.score{display:grid;grid-template-columns:130px minmax(0,1fr);gap:8px 22px;align-items:center}
.jf section.score .big{grid-row:span 2;width:120px;height:120px;border-radius:50%;display:grid;place-items:center;align-content:center;background:conic-gradient(var(--c) calc(var(--v)*1%),color-mix(in srgb,var(--line,#dddbe2) 80%,transparent) 0);position:relative}
.jf section.score .big::before{content:'';position:absolute;inset:10px;border-radius:50%;background:var(--bg,#f6f5f8)}
.jf section.score .big b,.jf section.score .big span{position:relative;line-height:1}.jf section.score .big b{font-size:40px;font-weight:900}.jf section.score .big span{font-size:14px;font-weight:900;color:var(--c);margin-top:4px}
.jf .g-S{--c:#7b4fd6}.jf .g-A{--c:#2e9e55}.jf .g-B{--c:#3f7fd6}.jf .g-C{--c:#e58a00}.jf .g-D{--c:#d6113f}
.jf section.score .parts{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px 18px}
.jf section.score .parts>div{display:grid;grid-template-columns:110px minmax(0,1fr) 30px;gap:8px;align-items:center;font-size:13px;font-weight:700}
.jf section.score .parts small{color:var(--sub,#6f6c78);font-weight:600}.jf section.score .parts b{text-align:right}
.jf section.score>p{grid-column:2;margin:0}
@media(max-width:700px){.jf section.score{grid-template-columns:1fr}.jf section.score>p{grid-column:1}}
.jf section.why .wt td{padding:8px;vertical-align:top}.jf section.why .wt td:first-child{white-space:nowrap;width:1%}.jf section.why .wt td.n{width:1%}.jf section.why .wt .meta{margin-top:2px}
.jf details.jmore{margin:0 0 14px}.jf details.jmore>summary{cursor:pointer;font-size:13px;font-weight:800;color:var(--sub,#6f6c78);padding:6px 2px}.jf details.jmore[open]>summary{margin-bottom:8px}
.jf .empty{color:var(--sub,#6f6c78);font-size:13px;margin:0}
`;
  let cssOn = false;

  function open(root, opt) {
    if (!cssOn) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); cssOn = true; }
    const coach0 = !!(opt.cfg && opt.cfg.name && opt.meName && opt.cfg.name !== opt.meName);
    const m0 = opt.mode === 'coach' || opt.mode === 'party' || opt.mode === 'fb' || (opt.mode === 'prog' && opt.pick && window.JamProg) ? opt.mode : (coach0 ? 'coach' : 'party');
    const S = { opt, code: opt.code, fid: opt.fid, mode: m0, tab: m0 === 'coach' ? 'sum' : m0 === 'fb' ? 'fbp' : m0 === 'prog' ? 'prog' : 'ps', pc: new Map(), target: null, diag: {}, party: opt.src === 'act' ? {} : null };
    root.innerHTML = '<div class="jf"><p class="loading">전투 기록 불러오는 중…</p></div>';
    const el = root.firstChild;
    loadBase(S).then(() => loadTime(S, true)).then(() => { pick(S, S.meId); }).catch(e => {
      el.innerHTML = `<button type="button" class="back">← 기록으로</button><p class="err">${esc(e.message === 'NEED_LOGIN' ? 'FFLogs 연결이 필요함 → 설정 탭' : e.message === 'RATE' ? 'FFLogs 사용량 한도(1시간 단위)를 다 썼음. 1시간 안에 풀림.' : '불러오기 실패: ' + e.message)}</p>`;
      el.querySelector('.back').addEventListener('click', opt.back);
    });
    S.el = el;
  }

  async function loadBase(S) {
    const W = S.win ? { st: S.win.s, et: S.win.e } : {};
    const R = (await S.opt.gql(Q_BASE, Object.assign({ c: S.code, f: [S.fid] }, W))).reportData.report;
    S.R = R; S.fight = R.fights[0]; S.t0 = S.win ? S.win.s : S.fight.startTime; S.dur = (S.win ? S.win.e : S.fight.endTime) - S.t0;
    S.ab = new Map(((R.masterData && R.masterData.abilities) || []).map(a => [a.gameID, a]));
    const actors = (R.masterData && R.masterData.actors) || [];
    S.actor = new Map(actors.map(a => [a.id, a]));
    // 파티: playerDetails → 없으면 friendlyPlayers
    let pl = [];
    const pd = tdata(R.playerDetails); const det = (pd.playerDetails || pd.data && pd.data.playerDetails) || pd;
    ['tanks', 'healers', 'dps'].forEach(k => (det[k] || []).forEach(p => pl.push({ id: p.id, name: p.name, job: p.type || p.icon || '', server: p.server })));
    if (!pl.length) pl = (S.fight.friendlyPlayers || []).map(id => S.actor.get(id)).filter(Boolean).map(a => ({ id: a.id, name: a.name, job: a.subType, server: a.server }));
    const order = { T: 0, H: 1, D: 2 };
    pl.sort((a, b) => order[roleOf(a.job)] - order[roleOf(b.job)]);
    S.players = pl;
    const me = pl.find(p => lc(p.name) === lc(S.opt.cfg.name));
    S.meId = me ? me.id : (pl[0] && pl[0].id);
    // 딜 표
    const dmgTot = (tdata(R.dmg).totalTime) || S.dur;
    S.dmgRows = entries(R.dmg).filter(e => e.type !== 'Pet').map(e => ({ id: e.id, name: e.name, job: e.type || e.icon, total: e.total, dps: e.total / (dmgTot / 1000), active: e.activeTime != null ? e.activeTime / dmgTot : null }));
    // 직업: 이 전투의 딜 표 → 그 사람 캐릭터(actor) 순으로. (같은 보고서에서 직업을 바꾸면 이름이 같은 캐릭터가 여럿이라 playerDetails 가 섞일 수 있음)
    const okJob = j => !!JOB[j];
    S.players.forEach(p => { if (!S.dmgRows.some(r => r.id === p.id)) { const byName = S.dmgRows.find(r => r.name === p.name); if (byName) p.id = byName.id; } });
    if (!S.players.some(p => lc(p.name) === lc(S.opt.cfg.name) && p.id === S.meId)) { const me = S.players.find(p => lc(p.name) === lc(S.opt.cfg.name)); if (me) S.meId = me.id; }
    S.players.forEach(p => { const d = S.dmgRows.find(r => r.id === p.id), a = S.actor.get(p.id); const j = (d && okJob(d.job) && d.job) || (a && okJob(a.subType) && a.subType) || p.job; p.job = j; });
    partySort(S.players);
    const healTot = (tdata(R.heal).totalTime) || S.dur;
    S.healRows = entries(R.heal).map(e => ({ id: e.id, name: e.name, job: e.type || e.icon, total: e.total, hps: e.total / (healTot / 1000), over: e.overheal || 0 }));
    S.takenAb = entries(R.taken).map(e => ({ name: koAb(e.name), guid: e.guid, total: e.total, hits: e.hitCount || 0, icon: e.abilityIcon || e.icon }));
    S.takenBy = entries(R.takenBy).map(e => ({ id: e.id, name: e.name, job: e.type || e.icon, total: e.total }));
    S.deathsAll = null;
    S.deaths = entries(R.deaths).map(e => ({ id: e.id, name: e.name, job: e.type || e.icon, t: (e.timestamp || 0) - S.t0, by: (e.killingBlow && e.killingBlow.name) || (e.ability && e.ability.name) || '알 수 없음', near: (e.killingBlow && e.killingBlow.near) || '', icon: e.killingBlow && e.killingBlow.abilityIcon }));
    // 전멸 시점: 전멸면 파티 절반이 죽은 시각 · 셀 사망 / 전멸 뒤 사망 나누기 (deathSplit 하나로)
    S.dsp = deathSplit(S.deaths, S.players.length, S.fight.kill); S.wipeT = S.dsp.wipeT;
    S.enemyAuras = entries(R.enemyDebuffs).map(a => ({ name: a.name, guid: a.guid, up: (a.totalUptime || 0) / ((tdata(R.enemyDebuffs).totalTime) || S.dur), uses: a.totalUses, n: a.totalUses, icon: a.abilityIcon || a.icon, bands: a.bands || [] }));
    // 순위
    S.rank = new Map();
    try { const rk = tdata(R.rankings); const f0 = Array.isArray(rk) ? rk[0] : (rk.data || [])[0];
      if (f0 && f0.roles) Object.values(f0.roles).forEach(role => (role.characters || []).forEach(c => S.rank.set(lc(c.name), { pct: c.rankPercent, amount: c.amount }))); } catch (e) {}
    S.raid = ((R.raid && R.raid.data) || []).filter(e => e.type === 'cast').map(e => ({ t: e.timestamp - S.t0, id: e.abilityGameID, src: e.sourceID }));
  }

  async function allCasts(S) {
    if (S.allCasts) return S.allCasts;
    let out = [], st = S.t0, raw = null;
    for (let k = 0; k < 20 && st != null; k++) {
      const q = (await S.opt.gql(Q_CASTS, { c: S.code, f: [S.fid], st, et: S.t0 + S.dur })).reportData.report.events;
      const d = Array.isArray(q.data) ? q.data : (q.data && q.data.events) || [];
      if (!raw) raw = d.slice(0, 3);
      out = out.concat(d); st = q.nextPageTimestamp;
    }
    out.forEach(e => { e.sourceID = srcOf(e); e.abilityGameID = abOf(e); });
    S.diag.castsRaw = raw; S.diag.castsN = out.length;
    // 파티 시너지는 시전 기록에서 다시 뽑음(위 raid 질의가 비었을 때 대비)
    if (!S.raid.length) S.raid = out.filter(e => e.type === 'cast' && RAID.includes(e.abilityGameID)).map(e => ({ t: e.timestamp - S.t0, id: e.abilityGameID, src: e.sourceID }));
    return (S.allCasts = out);
  }
  /* 칠 수 없는 구간(= 이동 시간): 파티 전원이 적에게 공격 기술을 하나도 안 쓴 시간.
   * 시전 기록 중 대상이 적(플레이어·소환수가 아닌 대상)인 것만 공격으로 셈 → 이동기·버프·힐은 자동으로 빠짐.
   * 공격과 공격 사이가 6초 넘게 비면, 앞 공격 뒤 2.5초(GCD 한 번)부터 다음 공격까지를 이동 시간으로 봄 */
  // 직업별 대표 기술(게임 기술 ID). 그 전투에서 실제로 쓴 기술로 직업을 정함
  const SIG = {
    Paladin: [9, 15, 21, 3539, 20, 7383, 16461, 25747, 7381], Warrior: [31, 37, 42, 45, 3549, 7389, 52, 7387, 16465], DarkKnight: [3617, 3623, 3632, 7392, 16470, 7390, 16472, 3643], Gunbreaker: [16137, 16139, 16145, 16146, 16162, 16138, 16164, 16153],
    WhiteMage: [119, 127, 3568, 7431, 16533, 25859, 16532, 121, 136, 3571, 16535], Scholar: [163, 3584, 7435, 16541, 25865, 16540, 185, 7436, 166, 17864], Astrologian: [3596, 7442, 16555, 25871, 3599, 16554, 16552, 3606], Sage: [24283, 24306, 24312, 24290, 24293, 24318, 24285],
    Monk: [53, 74, 54, 56, 66, 7396, 7395], Dragoon: [75, 78, 84, 88, 3557, 85, 3555], Ninja: [2240, 2242, 2255, 3563, 2248, 2258, 36957], Samurai: [7477, 7478, 7479, 7480, 7481, 16482, 7499], Reaper: [24373, 24374, 24375, 24405, 24393], Viper: [34606, 34607, 34608, 34647],
    Bard: [97, 16495, 98, 100, 118, 101, 3558], Machinist: [2866, 7411, 2868, 7412, 2878, 2876], Dancer: [15989, 15990, 15991, 15992, 15998, 16011, 15997],
    BlackMage: [141, 142, 152, 3577, 3573, 158, 7420], Summoner: [163, 25883, 25801, 7427, 16508], RedMage: [7503, 7505, 7507, 7520, 7521, 7517], Pictomancer: [34650, 34651, 34675]
  };
  // 같은 보고서에서 직업을 바꾸면 FFLogs 가 같은 사람을 직업마다 다른 캐릭터(id)로 만듦 → 표에는 예전 직업 id, 시전 기록엔 새 직업 id 가 섞일 수 있음.
  // 그래서 이름(·서버)이 같은 플레이어 id 를 전부 한 사람으로 봄
  function sameIds(S, id) {
    if (!S.sameC) S.sameC = new Map();
    if (S.sameC.has(id)) return S.sameC.get(id);
    const p = S.players.find(x => x.id === id), a = S.actor.get(id), nm0 = lc((p && p.name) || (a && a.name) || ''), sv = (a && a.server) || (p && p.server) || '';
    const set = new Set([id]);
    if (nm0) S.actor.forEach(x => { if (x.type === 'Player' && lc(x.name) === nm0 && (!sv || !x.server || x.server === sv)) set.add(x.id); });
    S.sameC.set(id, set); return set;
  }
  function inferJobs(S, all) {
    S.players.forEach(p => {
      const ids = sameIds(S, p.id);
      const mine = new Map(); all.forEach(e => { if (ids.has(e.sourceID) && e.type === 'cast') mine.set(e.abilityGameID, (mine.get(e.abilityGameID) || 0) + 1); });
      let best = null, bv = 0;
      Object.entries(SIG).forEach(([j, ids]) => { const v = ids.reduce((a, g) => a + (mine.get(g) || 0), 0); if (v > bv) { bv = v; best = j; } });
      S.diag.jobSig = (S.diag.jobSig || []).concat([[p.name, p.id, [...ids], best, bv]]);
      if (best && bv >= 3 && best !== p.job) { S.diag.jobFix = (S.diag.jobFix || []).concat([[p.name, p.job, best]]); p.job = best; }
    });
    partySort(S.players);
    [S.dmgRows, S.healRows, S.takenBy, S.deaths].forEach(L => (L || []).forEach(r => { const p = S.players.find(x => x.id === r.id); if (p) r.job = p.job; }));
  }
  async function computeDown(S) {
    if (S.downDone) return; S.downDone = 1;
    const all = await allCasts(S);
    inferJobs(S, all);
    const friendly = new Set([...S.actor.values()].filter(a => a.type === 'Player' || a.type === 'Pet' || a.petOwner).map(a => a.id));
    const party = new Set(S.players.map(p => p.id));
    const isParty = id => party.has(id) || (S.actor.get(id) && party.has(S.actor.get(id).petOwner));
    const tgOf = e => e.targetID != null ? e.targetID : (e.target && e.target.id);
    const hits = all.filter(e => e.type === 'cast' && isParty(e.sourceID) && tgOf(e) != null && tgOf(e) !== -1 && !friendly.has(tgOf(e))).map(e => e.timestamp - S.t0).filter(t => t >= 0 && t <= S.dur).sort((a, b) => a - b);
    const down = [];
    if (hits.length) {
      if (hits[0] >= 6000) down.push({ s: 0, e: hits[0] });
      for (let i = 1; i < hits.length; i++) if (hits[i] - hits[i - 1] >= 6000) down.push({ s: hits[i - 1] + 2500, e: hits[i] });
      if (S.dur - hits[hits.length - 1] >= 6000) down.push({ s: hits[hits.length - 1] + 2500, e: S.dur });
    }
    // 보스가 판에서 사라진 경우(위치 기록이 끊김 = 날아가거나 숨음) → 사라진 순간부터 칠 수 없는 구간으로
    try { const sum = S.opt.replay, bo = sum && (sum.enemies || []).find(e => e.boss), bp = bo && sum.pos && sum.pos[bo.id];
      if (bp && bp.length) down.forEach(d => { if (!d.s) return; const before = bp.filter(q => q[0] * 1000 <= d.s + 500), inside = bp.some(q => q[0] * 1000 > d.s + 500 && q[0] * 1000 < d.e - 1000);
        const last = before.length ? before[before.length - 1][0] * 1000 : null; if (!inside && last != null && last < d.s && d.s - last <= 4000) { d.s = Math.max(last + 300, d.s - 2500); d.gone = 1; } }); } catch (e) {}
    S.diag.downCasts = hits.length;
    S.down = downOn() ? down : []; S.downMs = S.down.reduce((a, d) => a + d.e - d.s, 0);
    S.downSrc = '파티 전원이 공격 기술을 안 쓴 시간(6초 이상)';
    S.diag.down = S.down.map(d => [Math.round(d.s / 1000), Math.round(d.e / 1000)]);
  }
 // 점수 계산에만 필요한 가벼운 질의(받은 피해·디버프·치유). 기술별 딜·버프·그래프는 화면에서 그 사람을 볼 때만
  const Q_PL = `query($c:String,$f:[Int],$p:Int,$st:Float,$et:Float){reportData{report(code:$c){
    healAb:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Healing,viewBy:Ability,sourceID:$p) takenAb:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageTaken,viewBy:Ability,sourceID:$p)
    debuffs:table(fightIDs:$f,startTime:$st,endTime:$et,dataType:Debuffs,hostilityType:Friendlies,sourceID:$p)}}}`;
  async function loadPlayer(S, id, light) {
    const hit = S.pc.get(id); if (hit && (light || !hit.light)) return hit;
    const vars = Object.assign({ c: S.code, f: [S.fid], p: id }, S.win ? { st: S.win.s, et: S.win.e } : {});
    let R, lightOnly = !!light;
    try { R = (await S.opt.gql(light ? Q_PL : Q_P, vars)).reportData.report; }
    catch (e) { if (light) throw e; R = (await S.opt.gql(Q_PL, vars)).reportData.report; lightOnly = true; S.diag.fullFail = e.message; } // 한도 초과면 저장된 가벼운 데이터로라도
    const ids = sameIds(S, id), casts = (await allCasts(S)).filter(e => ids.has(e.sourceID) && (e.type === 'cast' || e.type === 'begincast') && e.timestamp >= S.t0 && e.timestamp <= S.t0 + S.dur);
    S.diag['p' + id] = { casts: casts.length, graph: String(JSON.stringify(R.graph) || '').slice(0, 400), dmgAb: String(JSON.stringify(R.dmgAb) || '').slice(0, 300), buffs: String(JSON.stringify(R.buffs) || '').slice(0, 300) };
    const P = { R, casts, light: lightOnly, jail: [] };
    // 갇히는 기믹(화강암 감옥 등)에 걸린 시각: 갇혀 있는 동안은 아무것도 못 누르므로 GCD 공백에서 뺌
    const JAIL = /감옥|牢獄|gaol/i;
    for (const e of entries(R.takenAb).filter(e => JAIL.test(e.name || '') && (e.hitCount || 0) > 0)) {
      try {
        const ev = ((await S.opt.gql(Q_EV, Object.assign({}, vars, { st: S.win ? S.win.s : S.t0, et: S.win ? S.win.e : S.t0 + S.dur, x: `target.id = ${id} and ability.name = "${String(e.name).replace(/"/g, '')}"` }))).reportData.report.events || {}).data || [];
        ev.forEach(h => { const t = h.timestamp - S.t0; if (!P.jail.some(x => Math.abs(x - t) < 4000)) P.jail.push(t); });
      } catch (er) { /* 못 가져오면 그냥 안 뺌 */ }
    }
    P.jail.sort((a, b) => a - b);
    S.pc.set(id, P); return P;
  }

  /* 계정 모드 점수 가리기 (auth.js): 공대원은 내 점수만 · 공대장 · 주인은 전원. 다른 사람 개인 코칭으로 넘어가지 않게 */
  const AUF = () => (window.JamAuth && window.JamAuth.active ? window.JamAuth : null);
  const seeSc = name => { const a = AUF(); return !a || a.seeScore(name); };
  const meP = S => { const a = AUF(); return a ? S.players.find(p => a.isMe(p.name)) : null; };
  const allSc = S => !AUF() || !(S.players || []).some(p => !seeSc(p.name)); // 파티원 전원의 점수를 볼 수 있나 (주인 · 공대장)
  async function pick(S, id) {
    { const p = S.players.find(x => x.id === id); if (p && !seeSc(p.name)) { const me = meP(S); if (me) id = me.id; else if (S.mode === 'coach') { S.mode = 'party'; S.tab = 'ps'; } } }
    S.target = id;
    S.el.innerHTML = head(S) + '<p class="loading">이 사람의 기록 분석하는 중…</p>';
    bindHead(S);
    try { const r = await scorePlayer(S, id); S.P = r.P; S.A = r.A; S.SC = r.SC; if (id === S.meId && !S.win && S.opt.src !== 'act') scPut(summary(S, S.A, id)); } catch (e) { S.P = null; S.A = null; S.perr = e.message; }
    render(S);
  }

  const PTABS = [['ps', '요약'], ['pdmg', '딜·버스트'], ['death', '사망·전멸'], ['mit', '기믹·경감'], ['ppl', '파티원']];
  const FTABS = [['fbp', '🌟 칭찬스티커'], ['fbn', '📝 오답노트']];
  const CTABS = [['sum', '요약'], ['deep', '깊게 보기'], ['tutor', '1:1 과외']];
  const DEEP = [['an', '딜사이클·점검'], ['aura', '버프·디버프'], ['tl', '타임라인'], ['why', '점수 해설']];
  const TTABS = [['short', '⚡ 단기속성반', '이 트라이 한 판'], ['long', '📚 장기집중반', '그날 릴 전체']];
  const TABS = [['sum', '개요'], ['an', '분석'], ['death', '사망·전멸'], ['mit', '큰 공격·경감'], ['dmg', '딜량'], ['heal', '치유량'], ['taken', '받은 피해'], ['aura', '버프·디버프'], ['tl', '시전 타임라인']];
  function head(S) {
    const f = S.fight, R = S.R;
    if (AUF() && S.el && S.el.dataset) S.el.dataset.tme = AUF().isMe(tname(S)) ? '1' : '0'; // 지금 고른 사람이 「나」인지 (auth.js 가 1:1 과외 탭을 내 것일 때만 보여 줌 · 사람 고르기 칸이 없는 공대원 화면에서도)
    return `<div class="top"><button type="button" class="back">← 기록으로</button>
      <h2>${esc(f.name)}</h2><span class="chip ${f.kill ? 'kill' : 'wipe'}">${f.kill ? (S.deaths.length === 0 ? '완벽 클리어' : S.deaths.length / Math.max(1, S.players.length || 8) <= 0.25 ? '무난 클리어' : '간신히 클리어') : '전멸 ' + (f.fightPercentage != null ? f.fightPercentage.toFixed(1) + '%' : '')}</span>
      <span class="meta">${esc(((n) => window.JamZoneKo && S.opt.src !== 'act' ? window.JamZoneKo(n, f.name) : n)((f.gameZone && f.gameZone.name) || (R.zone && R.zone.name) || ''))} · ${mmss(S.dur)} · ${new Date(R.startTime + f.startTime).toLocaleString('ko-KR')}</span>
      ${S.opt.src === 'act' ? `<span class="chip" style="background:#d0547a">ACT 실시간 기록</span>${S.opt.refresh ? '<button type="button" class="jrf" title="새로 끝난 트라이까지 다시 불러와요 · 새 판이 있으면 그 판으로 넘어가요 (새로고침 안 해도 돼요)"><span class="ic" aria-hidden="true">🔄</span><span class="tx">새 트라이</span></button>' : ''}${window.JamShare && window.JamFB ? `<button type="button" class="jshr"${S.mode === 'fb' || S.mode === 'coach' ? '' : ' hidden'} title="공유용 페이지로 정리해요 · 링크 복사, HTML 저장, PDF 저장" data-jsm="공유하기">🔗 공유하기</button>` : ''}${window.JamFB ? `<button type="button" class="jppt"${S.mode === 'fb' ? '' : ' hidden'} title="오늘 릴의 칭찬스티커·오답노트를 발표용 슬라이드로">🎞 종합 피드백</button>` : ''}</div>${S.opt.note ? `<p class="meta" style="margin:8px 0 0">${esc(S.opt.note)}</p>` : ''}` : `<span style="margin-left:auto;display:flex;gap:6px"><a href="https://www.fflogs.com/reports/${esc(S.code)}#fight=${S.fid}" target="_blank" rel="noopener"><button type="button">FFLogs 원본</button></a>
      <a href="https://xivanalysis.com/fflogs/${esc(S.code)}/${S.fid}/${S.target || ''}" target="_blank" rel="noopener"><button type="button">xivanalysis</button></a></span></div>`}
      ${S.bossWins && S.bossWins.length > 1 ? `<div class="party bw" role="group" aria-label="보스별로 보기"><span class="meta" style="align-self:center;margin-right:4px">보스별</span><button type="button" class="pl" data-w="-1" aria-pressed="${!S.win}">전체</button>${S.bossWins.map((w, i) => `<button type="button" class="pl" data-w="${i}" aria-pressed="${!!S.win && S.win.i === i}">${esc(w.name)} <span class="meta">${mmss(w.s - S.fight.startTime)}~${mmss(w.e - S.fight.startTime)}</span></button>`).join('')}</div>` : ''}
      ${S.opt.pick ? pickRow(S) : ''}
      <div class="hrow${S.mode === 'coach' ? ' coach' : ''}"><div class="jmode" role="group" aria-label="보기">${S.opt.cmpSquad ? '<button type="button" class="jcmp" aria-pressed="false">📊 트라이 비교<small>공격대에 담은 판만</small></button>' : ''}${window.JamFB ? `<button type="button" data-mode="fb" aria-pressed="${S.mode === 'fb'}">🏫 파티 피드백<small>칭찬스티커 · 오답노트</small></button>` : ''}<button type="button" data-mode="party" aria-pressed="${S.mode === 'party'}">🛡 전투 리포트<small>파티 전체</small></button>${seeSc(tname(S)) ? `<button type="button" data-mode="coach" aria-pressed="${S.mode === 'coach'}">🎯 개인 코칭<small>당신을 위한 피드백</small></button>` : ''}${S.opt.pick && window.JamProg ? `<button type="button" data-mode="prog" aria-pressed="${S.mode === 'prog'}">📈 공대 발전노트<small>여러 날 성장 흐름</small></button>` : ''}</div>${S.mode === 'prog' && S.opt.pick && window.JamProg && window.JamProg.subBar ? window.JamProg.subBar(S) : ''}
      ${S.mode === 'coach' && S.players.filter(p => seeSc(p.name)).length > 1 ? `<div class="party" role="group" aria-label="분석할 사람">${S.players.filter(p => seeSc(p.name)).map(p => `<button type="button" class="pl" data-p="${p.id}" aria-pressed="${p.id === S.target}">${jobIc(p.job)}${esc(p.name)}${(AUF() ? AUF().isMe(p.name) : S.opt.meName ? p.name === S.opt.meName : p.id === S.meId) ? ' (나)' : ''}</button>`).join('')}</div>` : ''}</div>
      <div class="hrow"${S.mode === 'prog' ? ' style="display:none"' : ''}><div class="tabs" role="tablist">${(S.mode === 'prog' ? [] : S.mode === 'fb' ? FTABS : S.mode === 'party' ? PTABS.concat(S.opt.replay && S.opt.replay.pos && Object.keys(S.opt.replay.pos).length ? [['rp', '리플레이']] : []).concat(gdSet(S) ? [['gd', '📖 공략 보기']] : []) : CTABS).map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${n}</button>`).join('')}</div>${S.tab === 'tutor' ? tuRow(S) : ''}</div>`;
  }
  // 릴 · 트라이 고르기 (ACT 묶음): 릴 칩 + ‹ 트라이 고르기 › — 고르면 지금 보던 보기(파티 피드백·전투 리포트·개인 코칭) 그대로 그 판으로
  function pickRow(S) {
    const P = S.opt.pick, R = P.R, same = x => String(x.id) === String(P.cur), ri = Math.max(0, R.findIndex(g => g.list.some(same))), L = R[ri].list, k = L.findIndex(same);
    const lab = x => `${x.n != null ? x.n + '트' : ''} · ${x.kill ? '클리어' : x.pct != null ? Math.round(x.pct * 10) / 10 + '%' : '-'}${x.dur ? ' · ' + mmss(x.dur) : ''}`;
    // 트라이는 왼쪽 서랍에서 고름 · 여기엔 릴 칩만 (릴이 2개 이상일 때)
    if (R.length < 2) return '';
    return `<div class="jpick" role="group" aria-label="공략 일차 고르기">${R.length >= 2 ? `<div class="jp-r">${R.map((r, i) => `<button type="button" data-pr="${i}" aria-pressed="${i === ri}" title="${esc(r.day)} · ${r.list.length}트 · 그 일차 마지막 트라이로"><b>${esc(r.lab || (i + 1) + '릴')}</b><small>${esc(r.day.replace(/\.\s*\(/, ' (').replace(/\.$/, ''))}</small>${r.list.some(x => x.kill) ? '<i>클리어</i>' : ''}</button>`).join('')}</div>` : ''}
      </div>`;
  }
  function bindPick(S) {
    const P = S.opt.pick, w = S.el.querySelector('.jpick'); if (!P || !w) return;
    const same = x => String(x.id) === String(P.cur), ri = Math.max(0, P.R.findIndex(g => g.list.some(same))), L = P.R[ri].list;
    const who = () => { const p = S.mode === 'coach' && S.players.find(q => q.id === S.target); return p ? p.name : null; };
    const to = x => x && P.go(x.id, x.m, S.mode, who());
    w.querySelectorAll('[data-pr]').forEach(b => b.addEventListener('click', () => { const g = P.R[+b.dataset.pr]; if (g && +b.dataset.pr !== ri) to(g.list[g.list.length - 1]); }));
    w.querySelectorAll('[data-pt]').forEach(b => b.addEventListener('click', () => to(L[+b.dataset.pt])));
    { const sl = w.querySelector('select'); if (sl) sl.addEventListener('change', () => to(L[+sl.value])); }
  }
  // 1:1 과외 탭 오른쪽에 붙는 단기속성반 | 장기집중반 | 한눈에 보기 (헤더 줄을 줄이려고 탭 줄 안에 둠)
  const tuRow = S => `<div class="turow"><div class="tusub" role="tablist" aria-label="1:1 과외">${TTABS.map(([k, n, d]) => `<button type="button" role="tab" data-tusub="${k}" aria-selected="${S.tuSub === k}">${n}<small>${d}</small></button>`).join('')}</div><button type="button" class="tuppt" data-tuppt title="슬라이드로 보기">🎞 한눈에 보기</button></div>`;
  function bindHead(S) {
    S.el.querySelector('.back').addEventListener('click', S.opt.back);
    bindPick(S); bindReelLine(S);
    S.el.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => pick(S, +b.dataset.p)));
    S.el.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', async () => {
      const i = +b.dataset.w, w = S.bossWins[i];
      S.win = i < 0 ? null : { s: w.s, e: w.e, i };
      S.pc = new Map(); S.allCasts = null; S.raid = []; S._bw = null; S.downDone = 0; S.party = S.party ? {} : null; S.dc = null; // 피격·사망 묶음도 이 구간 것으로 다시
      S.el.innerHTML = '<p class="loading">이 보스 구간만 다시 불러오는 중…</p>';
      try { await loadBase(S); await loadTime(S, false); } catch (e) { S.perr = e.message; }
      pick(S, S.target);
    }));
    S.el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { if (S.tab === b.dataset.tab) return; S.tab = b.dataset.tab; swap(S); }));
    { const pb = S.el.querySelector('.jppt'); if (pb) pb.addEventListener('click', () => window.JamFB.ppt(S, fbApi)); }
    { const rb = S.el.querySelector('.jrf'); if (rb && S.opt.refresh) rb.addEventListener('click', async () => {
      if (rb.disabled) return; rb.disabled = true; rb.classList.add('on'); const tx = rb.querySelector('.tx'); tx.textContent = '불러오는 중';
      let r = null; try { r = await S.opt.refresh(); } catch (e) { r = { err: 1 }; }
      if (!rb.isConnected) return; rb.disabled = false; rb.classList.remove('on');
      tx.textContent = r && r.err ? '못 불러옴' : r && r.n > 0 ? `새 판 ${r.n}개 (목록에 추가)` : '새 판 없음';
      setTimeout(() => { if (rb.isConnected) tx.textContent = '새 트라이'; }, 2500); }); }
    { const sb = S.el.querySelector('.jshr'); if (sb) sb.addEventListener('click', () => window.JamShare.open(S, fbApi, S.mode === 'coach' ? 'me' : 'party')); }
    { const cb = S.el.querySelector('.jcmp'); if (cb) cb.addEventListener('click', () => { const q = c => S.el.querySelector(c), jm = q('.hrow .jmode'); window.JamFight.cmpHead = { id: S.opt.pick ? S.opt.pick.cur : null, top: q('.top') ? q('.top').outerHTML : '', pick: q('.jpick') ? q('.jpick').outerHTML : '', mode: jm ? jm.outerHTML : '', P: S.opt.pick }; S.opt.cmpSquad(); }); }
    S.el.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { const m = b.dataset.mode; if (m === S.mode) return; S.el.querySelectorAll('.jmode button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); S.mode = m; { const pb = S.el.querySelector('.jppt'); if (pb) pb.hidden = m !== 'fb'; const sb = S.el.querySelector('.jshr'); if (sb) sb.hidden = !(m === 'fb' || m === 'coach'); } S.tab = m === 'party' ? 'ps' : m === 'fb' ? 'fbp' : m === 'prog' ? 'prog' : 'sum'; glassMove(S.el.querySelector('.jmode'), b); { const o = S.el.querySelector('.hrow .pgsub'); if (o) o.remove(); const jm = S.el.querySelector('.hrow .jmode'); if (m === 'prog' && jm && S.opt.pick && window.JamProg && window.JamProg.subBar) jm.insertAdjacentHTML('afterend', window.JamProg.subBar(S)); } swap(S); }));
  }
  // 모드·탭 바꿀 때: 지금 내용을 살짝 흐리게 빼고 → 새 내용을 부드럽게 (뚝 끊기지 않게)
  function swap(S) {
    const jb = S.el.querySelector('.jbody'); S._anim = 1;
    if (!jb || matchMedia('(prefers-reduced-motion: reduce)').matches) { render(S); return; }
    jb.classList.add('jout'); clearTimeout(S._swT); S._swT = setTimeout(() => render(S), 150);
  }
  // 파티원 순서: 공대에서 정한 자리(T1·T2·H1·H2·D1~D4)가 있으면 그 순서, 없으면 탱 → 힐 → 딜
  function partySort(L) { const order = { T: 0, H: 1, D: 2, L: 3 }, SO = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
    let SM = null; try { SM = window.JamLive && window.JamLive.slotMap ? window.JamLive.slotMap(L.map(p => String(p.name || ''))) : null; } catch (e) {}
    const k = p => { const r = order[roleOf(p.job)]; const sl = SM && SM[p.name]; const i = sl ? SO.indexOf(sl) : -1; return r * 100 + (i >= 0 && sl[0] === 'THD'[r] ? i : 50); };
    L.sort((a, b) => k(a) - k(b)); return L; }
  // 유리 알약: 눌린 버튼 뒤로 미끄러져 감. 화면을 새로 그려도 직전 자리에서 이어서 움직임
  // 줄마다 따로 기억 (위 줄 요약/깊게 보기와 아래 줄 세부 탭이 서로의 자리에서 출발하면 번쩍 튐)
  const lastInds = new Map(), gKey = g => [...g.querySelectorAll('button')].map(b => b.textContent.trim()).join('|');
  function glassMove(g, btn) {
    if (!g || !btn) return; let ind = g.querySelector('.jind'); if (!ind) return;
    const gr = g.getBoundingClientRect(), r = btn.getBoundingClientRect(), x = r.left - gr.left - g.clientLeft, y = r.top - gr.top - g.clientTop;
    ind.style.width = r.width + 'px'; ind.style.height = r.height + 'px'; ind.style.transform = `translate(${x}px,${y}px)`;
    lastInds.set(gKey(g), { x, y, w: r.width, h: r.height });
  }
  function glass(g) {
    if (!g) return; const btn = g.querySelector('button[aria-pressed=true]'); if (!btn) return;
    const ind = document.createElement('i'); ind.className = 'jind'; g.prepend(ind); const lastInd = lastInds.get(gKey(g));
    if (lastInd) { ind.style.transition = 'none'; ind.style.width = lastInd.w + 'px'; ind.style.height = lastInd.h + 'px'; ind.style.transform = `translate(${lastInd.x}px,${lastInd.y}px)`; void ind.offsetWidth; ind.style.transition = ''; }
    requestAnimationFrame(() => glassMove(g, btn));
  }
  // 아래 탭 줄(칭찬스티커 · 오답노트 등): 검은 알약이 직전 탭에서 새 탭으로 미끄러짐
  function tabGlide(S) {
    const g = S.el.querySelector('.hrow .tabs'), on = g && g.querySelector('button[aria-selected=true]'); if (!on) { S._tabInd = null; return; }
    const ind = document.createElement('i'); ind.className = 'tind'; g.prepend(ind); g.classList.add('has-tind');
    const at = b => { ind.style.width = b.offsetWidth + 'px'; ind.style.height = b.offsetHeight + 'px'; ind.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; };
    const prev = S._tabInd && S._tabInd.mode === S.mode && g.querySelector(`[data-tab="${S._tabInd.tab}"]`); S._tabInd = { mode: S.mode, tab: S.tab };
    if (prev && prev !== on) { ind.style.transition = 'none'; at(prev); void ind.offsetWidth; ind.style.transition = ''; requestAnimationFrame(() => at(on)); } else at(on);
  }
  // 점수를 못 보는 사람의 줄: 「개인 코칭 →」으로 못 넘어가게 (누르는 칸 · 안내 글자 없앰)
  function hidePP(S, root) {
    if (!AUF()) return;
    root.querySelectorAll('[data-pp]').forEach(el => { const p = S.players.find(x => x.id === +el.dataset.pp); if (p && seeSc(p.name)) return; el.removeAttribute('data-pp'); el.classList.remove('click'); el.querySelectorAll('.go').forEach(g => { g.textContent = ''; }); });
  }
  function render(S) {
    if (S._rpOff) { S._rpOff(); S._rpOff = null; }
    // 1:1 과외 = 단기속성반(tutor) · 장기집중반(reel) 두 탭짜리 모드. 다른 곳에서 탭만 바꿔 들어와도 모드를 맞춤
    // 1:1 과외 탭(개인 코칭 안) = 단기속성반(이 판) · 장기집중반(그날 릴) 두 칸
    if (S.tab === 'reel') { S.tab = 'tutor'; S.tuSub = 'long'; } if (S.tab === 'tutor') S.mode = 'coach'; if (!S.tuSub) S.tuSub = 'short';
    if (window.JamAuth && window.JamAuth.active) window.JamAuth.fixFight(S); // 계정 모드: 숨긴 보기 · 탭이면 볼 수 있는 쪽으로
    if (S.mode === 'coach' && DEEP.some(d => d[0] === S.tab)) { S.dSub = S.tab; S.tab = 'deep'; }
    const FB = S.tab === 'fbp' || S.tab === 'fbn';
    const PG = S.tab === 'prog' && window.JamProg && S.opt.pick;
    if (S.tab === 'prog' && !PG) { S.mode = 'party'; S.tab = 'ps'; }
    const body = PG ? window.JamProg.view(S, fbApi) : FB ? (window.JamFB ? window.JamFB.view(S, fbApi) : '') : S.tab === 'rp' ? '<section><h3>리플레이 <small>위에서 내려다본 판 · 반투명 원 = 그 순간 보스 기술에 맞는 공략 카드의 자리</small></h3><div class="rp-host"></div></section>' : { deep: S => { const d = DEEP.some(x => x[0] === S.dSub) ? S.dSub : 'an'; return `<div class="dsub" role="tablist">${DEEP.map(([k, t]) => `<button type="button" role="tab" data-dsub="${k}" aria-selected="${k === d}">${t}</button>`).join('')}</div>` + { an: vAn, aura: vAura, tl: vTl, why: vWhy }[d](S); }, tutor: S => (S.tuSub === 'long' ? (window.JamReel ? window.JamReel.view(S, tuApi) : '<p class="empty">장기집중반을 불러오지 못함</p>') : (window.JamTutor ? window.JamTutor.view(S, tuApi) : '<p class="empty">1:1 과외를 불러오지 못함</p>')), gd: vGd, ps: vPS, pdmg: vPDmg, ppl: vPpl, why: vWhy, sum: vSum, an: vAn, dmg: vDmg, heal: vHeal, taken: vTaken, death: vDeath, mit: vMit, aura: vAura, tl: vTl }[S.tab](S);
    S.el.classList.toggle('pmode', S.mode === 'party');
    S.el.innerHTML = head(S) + `<div class="jbody${S._anim ? ' jin' : ''}">` + (S.perr && !S.P ? `<p class="err">이 사람 기록을 못 읽음: ${esc(S.perr)}</p>` : '') + body + '</div>';
    S._anim = 0;
    bindHead(S); glass(S.el.querySelector('.jmode')); tabGlide(S);
    if (FB && window.JamFB) window.JamFB.bind(S, fbApi);
    if (PG) window.JamProg.bind(S, fbApi);
    if (S.tab === 'tutor') { if (S.tuSub === 'long') { if (window.JamReel) window.JamReel.bind(S, tuApi); } else if (window.JamTutor) window.JamTutor.bind(S, tuApi);
      S.el.querySelectorAll('[data-tusub]').forEach(b => b.addEventListener('click', () => { if (S.tuSub === b.dataset.tusub) return; S.tuSub = b.dataset.tusub; swap(S); }));
      { const pb = S.el.querySelector('[data-tuppt]'); if (pb) pb.addEventListener('click', () => { if (S.tuSub === 'long') { if (window.JamReel && window.JamReel.ppt) window.JamReel.ppt(S); } else if (window.JamTutor && window.JamTutor.open) window.JamTutor.open(S, tuApi); }); } }
    S.el.querySelectorAll('img[data-ic]').forEach(im => im.addEventListener('error', () => im.remove()));
    S.el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { S.tab = b.dataset.go; swap(S); }));
    S.el.querySelectorAll('[data-dsub]').forEach(b => b.addEventListener('click', () => { if (S.dSub === b.dataset.dsub) return; S.dSub = b.dataset.dsub; swap(S); }));
    if (window.JamNoteLink) window.JamNoteLink.bind(S.el);
    S.el.querySelectorAll('[data-gph]').forEach(b => b.addEventListener('click', () => { const G = gdSet(S), ph = G.set.PH[+b.dataset.gph], ci = (ph.cards || []).findIndex(c => c.d); if (ci < 0) return; const c = ph.cards[ci]; window.JamNoteLink.open3d({ set: G.set, ph, ci, card: c, title: gdTxt(c.h) }); }));
    S.el.querySelectorAll('[data-g3]').forEach(b => b.addEventListener('click', () => { const G = gdSet(S), [pi, ci] = b.dataset.g3.split(':').map(Number), ph = G.set.PH[pi], c = ph.cards[ci]; window.JamNoteLink.open3d({ set: G.set, ph, ci, card: c, title: gdTxt(c.h) }); }));
    S.el.querySelectorAll('[data-gopen]').forEach(b => b.addEventListener('click', () => window.JamNoteLink.open(gdSet(S).r)));
    if (S.tab === 'rp' && window.JamReplay) { if (!S.dc && !S.dcBusy && S.deaths.length) loadDC(S).then(() => { if (S.tab === 'rp') render(S); }); S._rpOff = window.JamReplay.mount(S.el.querySelector('.rp-host'), S.opt.replay, { zone: zoneOf(S), t0: S.rpT || 0, onTime: t => { S.rpT = t; }, causes: S.dc && !S.dc.err ? S.dc.D.map(x => ({ t: x.d.t, id: x.id, name: x.name, why: String(x.s || x.why || '').replace(/\s*\(감점 없음\)/g, ''), sk: x.kb ? abName(S, x.kb.g) : x.d.by })) : null }); }
    S.el.querySelectorAll('[data-rp]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (window.JamFB && window.JamFB.popReplay && S.opt.replay) { window.JamFB.popReplay(S.opt.replay, +b.dataset.rp, zoneOf(S)); return; } S.rpT = Math.max(0, +b.dataset.rp - 6000); S.tab = 'rp'; render(S); }));
    hidePP(S, S.el);
    S.el.querySelectorAll('[data-pp]').forEach(tr => tr.addEventListener('click', () => { if (S.mode === 'party') { S.mode = 'coach'; S.tab = 'sum'; } pick(S, +tr.dataset.pp); }));
    S.el.querySelectorAll('.pleg [data-hl]').forEach(b => b.addEventListener('click', () => { const sv = S.el.querySelector('.pgr svg'); const on = b.getAttribute('aria-pressed') !== 'true'; S.el.querySelectorAll('.pleg [data-hl]').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(on)); sv.querySelectorAll('[data-ln]').forEach(l => { const me = l.dataset.ln === b.dataset.hl; l.style.opacity = !on || me ? '' : '.12'; l.style.strokeWidth = on && me ? '3.2' : ''; }); }));
    if (S.tab === 'sum') { bindMemo(S); whipFill(S); }
    if (S.tab === 'ppl') { if (S.party) partyScores(S); const pr = S.el.querySelector('.prun'); if (pr) pr.addEventListener('click', () => { S.party = {}; partyScores(S); }); }
    const sx = S.el.querySelector('details.scx'); if (sx) sx.addEventListener('toggle', () => { S._scxOpen = sx.open; });
    const tg = S.el.querySelector('.dtog');
    if (tg) tg.addEventListener('click', async () => { try { localStorage.setItem(DOWN_KEY, downOn() ? '0' : '1'); } catch (e) {} tg.disabled = true; S.downDone = 0; S.party = S.party ? {} : null; pick(S, S.target); });
  }

  /* ================= 전투 리포트 (파티 전체) =================
   * 누구를 골랐는지와 상관없는 이야기: 결과 · 사망과 원인 · 사람별 딜 흐름 · 시너지(버스트) 구간 · 큰 공격 */
  const PCOL = ['#3d7bff', '#7a5cff', '#20a86a', '#12a5a5', '#e5484d', '#ff8a3d', '#d4a017', '#c2410c', '#db2777', '#0ea5e9'];
  // 사람별 1초 칸 딜 (S.pg: 사람별 딜 그래프)
  function serOf(S) {
    if (S._ser && S._ser.pg === S.pg) return S._ser.v;
    const N = Math.max(1, Math.ceil(S.dur / 1000)), byName = new Map(S.players.map(p => [p.name, p]));
    const order = S.dmgRows.slice().sort((a, b) => b.total - a.total).map(r => r.id);
    const v = (S.pg || []).map(x => {
      const p = byName.get(x.name); if (!p) return null;
      const pts = points(S, x).sort((a, b) => a.t - b.t); if (!pts.length) return null;
      const df = []; for (let i = 1; i < pts.length; i++) df.push(pts[i].t - pts[i - 1].t); df.sort((a, b) => a - b);
      const iv = Math.max(250, df.length ? df[Math.floor(df.length / 2)] : 1000), sec = new Float64Array(N);
      pts.forEach(q => { const g = Math.floor(q.t / 1000); if (g >= 0 && g < N) sec[g] += q.v * iv / 1000; });
      return { p, sec };
    }).filter(Boolean).sort((a, b) => order.indexOf(a.p.id) - order.indexOf(b.p.id));
    v.forEach((x, i) => { x.c = PCOL[i % PCOL.length]; });
    S._ser = { pg: S.pg, v }; return v;
  }
  const secSum = (sec, a, b) => { let t = 0; for (let g = Math.max(0, Math.floor(a / 1000)); g < Math.min(sec.length, Math.ceil(b / 1000)); g++) t += sec[g]; return t; };
  // 파티 시너지 사용을 '버스트 구간'으로 묶기: 앞 사용에서 15초 안이면 같은 구간
  function bursts(S) {
    const R = (S.raid || []).slice().sort((a, b) => a.t - b.t), W = [];
    R.forEach(r => { const d = ((RBUF[r.id] || [0, 20])[1]) * 1000, w = W[W.length - 1]; if (w && r.t - w.s <= 15000) { w.u.push(r); w.e = Math.max(w.e, r.t + d); } else W.push({ s: r.t, e: r.t + d, u: [r] }); });
    const owners = new Map(); R.forEach(r => { const k = r.src + ':' + r.id; owners.set(k, r); });
    W.forEach(w => { w.e = Math.min(w.e, S.dur); const got = new Set(w.u.map(r => r.src + ':' + r.id)); w.miss = [...owners.entries()].filter(([k]) => !got.has(k)).map(([, r]) => r); });
    return W;
  }
  const pnm = (S, id) => (S.players.find(p => p.id === id) || {}).name || '?';
  const dcOf = (S, d) => S.dc && !S.dc.err ? S.dc.D.find(x => x.d === d || (x.id === d.id && Math.abs(x.d.t - d.t) < 50)) : null;
  // 사람별 딜 흐름 그래프 (5초 평균) + 버스트 구간 + 칠 수 없는 구간 + 사망
  function partyGraph(S, opt) {
    opt = opt || {};
    const SR = serOf(S); if (!SR.length) return '<p class="empty">사람별 딜 그래프 데이터가 없음.</p>';
    const W = 1000, L = 52, B = 26, N = SR[0].sec.length, K = 8;
    // 사망 이름표가 겹치지 않게 줄을 나눔
    const Xr = t => L + (t / S.dur) * (W - L - 8), rowEnd = [], lab = S.deaths.slice().sort((a, b) => a.t - b.t).map(d => { const w = String(d.name).length * 11 + 18, x = Xr(d.t); let r = 0; while (r < 5 && rowEnd[r] != null && rowEnd[r] > x - w / 2) r++; rowEnd[r] = x + w / 2; return { d, r }; });
    const T = 16 + (rowEnd.length || 1) * 14, H = (opt.h || 300) + T - 30;
    const sm = sec => { const o = new Float64Array(sec.length); let a = 0; for (let i = 0; i < sec.length; i++) { a += sec[i]; if (i >= K) a -= sec[i - K]; o[i] = a / Math.min(K, i + 1); } return o; };
    const lines = SR.map(x => ({ x, v: sm(x.sec) })), tot = sm(SR.reduce((acc, x) => { x.sec.forEach((v, i) => { acc[i] += v; }); return acc; }, new Float64Array(N)));
    const max = Math.max(1, ...lines.map(l => Math.max(...l.v))) * 1.08;
    const X = t => L + (t / S.dur) * (W - L - 8), Y = v => H - B - (v / max) * (H - B - T);
    let g = '';
    (S.down || []).forEach(d => { g += `<rect x="${X(d.s)}" y="${T}" width="${Math.max(1, X(d.e) - X(d.s))}" height="${H - B - T}" fill="#8a8796" opacity=".14"><title>칠 수 없는 구간 ${mmss(d.s)}~${mmss(d.e)}</title></rect>`; });
    bursts(S).forEach((w, i) => { g += `<rect x="${X(w.s)}" y="${T}" width="${Math.max(2, X(w.e) - X(w.s))}" height="${H - B - T}" fill="#ffc83d" opacity=".22"><title>버스트 ${i + 1} · ${mmss(w.s)}~${mmss(w.e)}</title></rect><text x="${X(w.s) + 4}" y="${T + 12}" style="font-size:11px;font-weight:800;fill:#a16207">버스트 ${i + 1}</text>`; });
    for (let t = 0; t <= S.dur; t += 30000) g += `<line x1="${X(t)}" x2="${X(t)}" y1="${T}" y2="${H - B}" stroke="currentColor" opacity="${t % 60000 ? .04 : .1}"/>${t % 60000 ? '' : `<text x="${X(t)}" y="${H - 8}" text-anchor="${S.dur - t < 30000 ? 'end' : 'middle'}">${mmss(t)}</text>`}`;
    for (let q = 1; q <= 3; q++) { const v = max / 4 * q; g += `<text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text><line x1="${L}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".05"/>`; }
    const pl = arr => Array.from(arr, (v, i) => `${X(i * 1000 + 500).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    if (opt.total) { const mt = Math.max(1, ...tot) * 1.08, Yt = v => H - B - (v / mt) * (H - B - T); g += `<polyline points="${L},${H - B} ${Array.from(tot, (v, i) => `${X(i * 1000 + 500).toFixed(1)},${Yt(v).toFixed(1)}`).join(' ')} ${X(S.dur)},${H - B}" fill="#3d7bff14" stroke="none"/>`; }
    lines.forEach(l => { g += `<polyline data-ln="${l.x.p.id}" points="${pl(l.v)}" fill="none" stroke="${l.x.c}" stroke-width="1.8" stroke-linejoin="round" opacity=".9"><title>${esc(l.x.p.name)}</title></polyline>`; });
    // 사망: 그 사람 선 위에 ✕ + 이름
    lab.forEach(({ d, r }) => {
      const l = lines.find(z => z.x.p.id === d.id), gi = Math.max(0, Math.min(N - 1, Math.floor(d.t / 1000))), y = l ? Y(l.v[Math.max(0, gi - 1)]) : H - B - 6, c = dcOf(S, d), ty = 13 + r * 14;
      g += `<g><line x1="${X(d.t)}" x2="${X(d.t)}" y1="${ty + 3}" y2="${H - B}" stroke="#e5484d" stroke-dasharray="3 3" opacity=".5"/><circle cx="${X(d.t)}" cy="${y}" r="5.5" fill="#e5484d" stroke="#fff" stroke-width="2"/><text x="${X(d.t)}" y="${ty}" text-anchor="middle" style="font-size:11px;font-weight:900;fill:#c0283a">✕ ${esc(d.name)}</text><title>${mmss(d.t)} ${esc(d.name)} 사망 · ${esc(c ? c.why : d.by)}</title></g>`;
    });
    const leg = SR.map(x => `<button type="button" data-hl="${x.p.id}" aria-pressed="false"><i style="background:${x.c}"></i>${esc(x.p.name)}</button>`).join('');
    return `<div class="pgr graph"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="사람별 딜 그래프">${g}</svg></div><div class="pleg">${leg}<span class="meta">8초 평균 DPS · 이름을 누르면 그 사람 선만 강조 · 노란 칸 = 파티 시너지(버스트) · 회색 = 칠 수 없는 구간 · ✕ = 사망</span></div>`;
  }
  // 사망 목록 (시간 · 누구 · 원인 분류 · 이유)
  function deathRows(S, max) {
    if (!S.deaths.length) return '<p class="empty" style="margin:0">아무도 안 죽음 👍</p>';
    if (!S.dc) { if (!S.dcBusy) loadDC(S).then(() => { if (DCT.has(S.tab)) render(S); }); }
    const D = S.dc && !S.dc.err ? S.dc.D : S.deaths.map(d => ({ d, name: d.name, id: d.id, job: (S.players.find(p => p.id === d.id) || {}).job, cat: null, why: '「' + d.by + '」에 맞고 사망' }));
    return `<div class="drows">${D.slice(0, max || 99).map(x => `<div class="drow" data-pp="${x.id}"><b class="dtm">${mmss(x.d.t)}</b><span>${jobTag(x.job)}${esc(x.name)}</span><span>${x.cat ? tag(x.cat) : ''}</span><span class="meta">${esc(x.s || x.why)}</span></div>`).join('')}${!S.dc ? '<p class="meta" style="margin:4px 0 0">원인 분석하는 중…</p>' : ''}</div>`;
  }
  // 버스트 구간 표
  function burstTable(S, full) {
    const W = bursts(S), SR = serOf(S); if (!W.length) return '<p class="empty" style="margin:0">파티 시너지 사용 기록이 없음.</p>';
    const totAll = SR.reduce((a, x) => a + x.sec.reduce((p, v) => p + v, 0), 0), avg = totAll / Math.max(1, S.dur / 1000 - (S.downMs || 0) / 1000);
    return W.map((w, i) => {
      const t0 = w.u[0].t, dmg = SR.reduce((a, x) => a + secSum(x.sec, w.s, w.e), 0), dps = dmg / Math.max(1, (w.e - w.s) / 1000), up = avg ? dps / avg - 1 : 0;
      const top = SR.map(x => ({ x, d: secSum(x.sec, w.s, w.e) })).sort((a, b) => b.d - a.d).slice(0, full ? 8 : 3), dd = S.deaths.filter(d => d.t >= w.s - 5000 && d.t <= w.e);
      const u = w.u.map(r => { const late = Math.round((r.t - t0) / 1000); return `<span class="bu${late > 4 ? ' late' : ''}">${icon(S, r.id)}${esc(abName(S, r.id))} <small>${esc(pnm(S, r.src))}${late > 0 ? ` +${late}초` : ''}</small></span>`; }).join('');
      const miss = w.miss.map(r => `<span class="bu miss">${esc(abName(S, r.id))} <small>${esc(pnm(S, r.src))} 안 씀</small></span>`).join('');
      return `<div class="bwin"><div class="bwhd"><b>버스트 ${i + 1}</b><span class="meta">${mmss(w.s)} ~ ${mmss(w.e)}</span><span class="up ${up >= 0 ? 'p' : 'm'}">파티 DPS ${up >= 0 ? '+' : ''}${Math.round(up * 100)}% <small>평소 대비</small></span>${dd.length ? `<span class="chip" style="background:#e5484d">사망 ${dd.map(d => esc(d.name)).join('·')}</span>` : ''}</div>
        <div class="bwchips">${u}${miss}</div>
        ${full ? `<table class="bwtop">${top.map(q => `<tr><td>${jobTag(q.x.p.job)}${esc(q.x.p.name)}${S.deaths.some(d => d.id === q.x.p.id && d.t < w.s) ? ' <span class="meta" style="color:#c0283a">✕ 이미 사망</span>' : ''}</td><td style="width:55%">${bar(q.d, top[0].d, q.x.c)}</td><td class="n">${num(q.d / Math.max(1, (w.e - w.s) / 1000))}</td></tr>`).join('')}</table>` : `<p class="meta" style="margin:6px 0 0">많이 넣은 사람: ${top.map(q => `${esc(q.x.p.name)} ${num(q.d / Math.max(1, (w.e - w.s) / 1000))}`).join(' · ')}</p>`}</div>`;
    }).join('');
  }
  /* 공략 보기: 이 레이드 공략일지 카드를 페이즈 순서대로 · 카드마다 3D */
  const gdTxt = h => { const d = document.createElement('div'); d.innerHTML = String(h || ''); return d.textContent.replace(/\s+/g, ' ').trim(); };
  function gdSet(S) { const L = window.JamNoteLink, r = L && window.JamNotes && L.raidOf(zoneOf(S)), set = r && window.JamNotes.forRaid(r); return set && set.PH && set.PH.length ? { r, set } : null; }
  // 공략 보기: 큰 페이즈만 버튼으로 · 누르면 그 페이즈 첫 기믹부터 3D 창 (창 안 ‹ › 로 다음 기믹)
  function vGd(S) {
    const G = gdSet(S); if (!G) return '<p class="empty">이 지역 공략일지가 아직 없음</p>';
    const n3 = ph => (ph.cards || []).filter(c => c.d).length;
    return `<section><h3>공략 보기 <small><button type="button" data-gopen="1" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:22px;line-height:22px;padding:.5px 8px 0;font-size:12px">공략일지에서 열기 →</button></small></h3><p class="meta" style="margin:0 0 12px">페이즈를 누르면 그 페이즈 기믹을 3D로 바로 보여줘요</p>
      <div class="gdph">${G.set.PH.map((ph, pi) => { const k = n3(ph), on = k && window.Arena3D; return `<button type="button"${on ? ` data-gph="${pi}"` : ' disabled'} style="--c:${esc(ph.color || '#6a5ad6')}"><span class="no">${pi + 1}</span><span class="t">${(() => { const nm = gdTxt(ph.name).split(' · '); return `<b>${esc(nm[0])}</b>${nm.length > 1 ? `<i>${esc(nm.slice(1).join(' · '))}</i>` : ''}`; })()}<small>기믹 ${(ph.cards || []).length}개${on ? ' · ▶ 3D로 보기' : ' · 3D 없음'}</small></span></button>`; }).join('')}</div></section>`;
  }
  /* 뼈아픈 기믹: 이 판에서 사람을 죽였거나, 피할 수 있었는데 (1~2명만) 맞은 공격 순 */
  function painful(S) {
    const dc = S.dc; if (!dc || dc.err || !dc.CL) return [];
    const role = new Map(S.players.map(p => [p.id, roleOf(p.job)])), nm = new Map(S.players.map(p => [p.id, p.name]));
    const G = new Map();
    const AUTO = /^(공격|사격|attack|shot|auto-?attack|평타|combined dots|지속 피해.*)$/i; // 평타·도트 틱은 기믹이 아님
    dc.CL.forEach(c => {
      if (AUTO.test(c.n)) return;
      const g = G.get(c.n) || G.set(c.n, { n: c.n, casts: 0, deaths: 0, miss: 0, hit: 0, who: new Map(), dead: [], first: null, tot: 0 }).get(c.n);
      g.casts++; g.hit += c.tg.size; g.tot += c.tot;
      const mi = missIds(c, id => role.get(id));
      if (mi.length) { g.miss += mi.length; mi.forEach(id => g.who.set(nm.get(id), (g.who.get(nm.get(id)) || 0) + 1)); if (g.first == null) g.first = c.t; }
    });
    dc.D.forEach(x => { if (!x.kb) return; const c = dc.CL.find(c => c.ev.includes(x.kb)); if (!c || AUTO.test(c.n)) return; const g = G.get(c.n); g.deaths++; g.dead.push(x); g.who.set(x.name, (g.who.get(x.name) || 0) + 1); if (g.first == null || x.d.t < g.first) g.first = x.d.t; });
    return [...G.values()].map(g => Object.assign(g, { pain: g.deaths * 3 + g.miss })).filter(g => g.pain > 0).sort((a, b) => b.pain - a.pain || b.tot - a.tot);
  }
  function painHtml(S, max) {
    const L = painful(S).slice(0, max || 5);
    if (!L.length) return '<p class="empty" style="margin:0">사망도 실수 피격도 없음 👍</p>';
    const KN = n => (window.JamKoName ? window.JamKoName(n) : n);
    return L.map(g => `<div class="gk"><span class="gkn"><b>${esc(KN(g.n))}</b></span><span class="gkc">${g.deaths ? `<span class="chip" style="background:#e5484d">사망 ${g.deaths}</span>` : ''}${g.miss ? `<span class="chip" style="background:#e58a00">피격 ${g.miss}</span>` : ''}</span>
      <small>${g.first != null ? `처음 ${mmss(g.first)} · ` : ''}${g.casts}번 나옴${g.who.size ? ' · ' + [...g.who].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, v]) => `${esc(n)} ${v}`).join(' · ') : ''}</small></div>`).join('') + '<p class="meta" style="margin:6px 0 0">사망 × 3 + 피격 수 순 · 피격 = 1~2명만 맞은 공격(탱버 제외)</p>';
  }
  /* 이번 판을 속보 기사 단신처럼: 기록에서 나온 사실만, 개인 이름 없이, 정중한 요체로 (판마다 문장은 고정 — 같은 판은 늘 같은 글) */
  function newsHtml(S, dc, f, head, sub) {
    const w0 = dc && dc.wipe, seed = [S.code, S.fid, Math.round(S.dur || 0), S.deaths.length, w0 ? w0.first.d.t : 0].join(':'); let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const pk = a => { h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; return a[h % a.length]; };
    const nm = n => String(n || '').replace(/'$/, ''), zn = String(zoneOf(S) || '').replace(/\s*(토벌전|섬멸전|파괴작전|수렵전)$/, '') || '전투', boss = nm(f.name || '보스');
    const left = f.fightPercentage != null ? (+f.fightPercentage).toFixed(1) : null, nd = S.deaths.length, J = JO, dur = mmss(S.dur);
    let kick = '속보', hl = '', body = '';
    if (w0) {
      const sk0 = w0.first.kb ? abName(S, w0.first.kb.g) : w0.first.d.by, sk = /^(공격|attack|auto-?attack|평타)$/i.test(String(sk0 || '')) ? '보스의 일반 공격' : sk0, n = w0.chain.length, T = mmss(w0.first.d.t), q = sk === sk0 ? `「${sk}」` : sk;
      kick = pk(['속보', '현장', '분석']);
      hl = pk([n > 1 ? `${T} ${q} 직후 ${n}명 연쇄 사망… 결국 전멸` : `${T} ${q} 직후 전멸`, `${q}의 벽, 이번에도 넘지 못했다`, left != null ? `${boss}, 체력 ${left}% 남기고 건재` : `${boss} 전, 이번 트라이는 여기까지`, `${boss} 전 최대 과제는 ${q}`, n > 1 ? `${q} 한 번에 무너진 파티… 연쇄 사망 ${n}명` : `${q} 한 번에 무너진 파티`]);
      const lede = pk([`${T}, ${esc(q)}${J(sk, '이')} 떨어진 직후 첫 사망자가 나왔다.`, `첫 사망자는 ${T} ${esc(q)}에서 발생했다.`, `이번 트라이의 첫 사망은 ${T}, ${esc(q)} 직후였다.`]);
      const mid = (n > 1 ? pk([`이후 ${n}명이 잇따라 쓰러졌고`, `연쇄 사망은 ${n}명까지 번졌고`, `불과 몇 초 만에 ${n}명이 차례로 쓰러졌고`]) : '파티는 끝내 버티지 못했고') + (left != null ? `, ${esc(boss)}${J(boss, '은')} 체력 ${left}%를 남긴 채 전투가 끝났다.` : ', 파티는 전멸했다.');
      const end = pk(['회초리 통신은 "이 구간의 자리와 경감 순서를 다시 맞춰야 한다"고 분석했다.', '한 관계자는 "다음 트라이의 관건은 이 구간을 넘기는 것"이라고 전했다.', '같은 장면이 되풀이된다면 공략 카드로 처리법을 다시 확인할 필요가 있다는 지적이다.', '자세한 사망 경위는 아래 사망·전멸 화면에서 확인할 수 있다.']);
      body = `【${esc(zn)}】 ${lede} ${mid} ${end}`;
    } else if (f.kill && !nd) {
      kick = pk(['경축', '호외']);
      hl = pk([`${boss}, 사망자 0명으로 토벌… "완벽했다"`, `${dur} 만에 ${boss} 격파`, `파티 전원 생존, ${boss} 토벌 성공`, `무결점 클리어… ${boss} 무릎 꿇어`]);
      body = `【${esc(zn)}】 파티가 ${dur} 만에 ${esc(boss)}${J(boss, '을')} 쓰러뜨렸다. 쓰러진 공대원은 단 한 명도 없었다. ` + pk(['현장에서는 "모두 수고 많았다"는 반응이 이어졌다.', '이번 판의 자리와 순서가 다음 트라이의 교과서가 될 전망이다.', '오늘의 좋은 흐름이 다음 트라이로 이어질지 주목된다.']);
    } else if (f.kill) {
      kick = '경축';
      hl = pk([`사망 ${nd}번 딛고 ${boss} 토벌 성공`, `${dur} 접전 끝에 ${boss} 격파`, `${boss} 클리어… 복기할 장면은 ${nd}건`]);
      body = `【${esc(zn)}】 파티가 ${dur} 만에 ${esc(boss)} 토벌에 성공했다. 그 과정에서 사망은 ${nd}번 기록됐다. ` + pk(['이긴 판도 복기하면 다음 트라이가 수월해진다는 게 회초리 통신의 설명이다.', '사망 원인은 아래 목록에서 확인할 수 있다.', '현장에서는 "모두 수고 많았다"는 반응이 나왔다.']);
    } else {
      kick = '현장';
      hl = nd ? pk([`사망 ${nd}번 끝에 ${boss} 전 종료`, `${boss} 전, 사망 ${nd}번으로 마무리`]) : `${boss} 전, 사망 없이 중단`;
      body = `【${esc(zn)}】 ` + (nd ? `파티는 사망 ${nd}번을 기록한 채 전투를 마쳤다.` : '사망자 없이 전투가 종료됐다. 시간이 다 됐거나 도중에 중단된 것으로 보인다.') + (left != null ? ` ${esc(boss)}의 남은 체력은 ${left}%였다.` : '');
    }
    return `<div style="display:flex;align-items:center;gap:8px;margin:2px 0 6px"><span style="display:inline-flex;align-items:center;justify-content:center;background:${kick === '경축' || kick === '호외' ? '#1f9d55' : '#d6113f'};color:#fff;font-weight:900;font-size:12px;line-height:normal;letter-spacing:.08em;border-radius:4px;padding:3px 7px 2px 8px">${kick}</span><span class="meta" style="font-size:12px">회초리 통신 · ${esc(new Date(S.R && S.R.startTime ? S.R.startTime + (f.startTime || 0) : Date.now()).toLocaleDateString('ko-KR'))}</span></div>
      <h2 style="font-family:var(--serif,serif)">${esc(hl)}</h2><p style="line-height:1.8">${body.replace(/([요다])([.?!])\s+/g, '$1$2<br>')}</p><p class="meta" style="margin:6px 0 0;font-size:11.5px;text-align:right">— 회초리 통신 · 전투 기록으로 자동 작성한 기사입니다</p>`;
  }
  /* 요약 */
  function vPS(S) {
    const f = S.fight, dc = S.dc && !S.dc.err ? S.dc : null; if (!S.dc && !S.dcBusy && S.deaths.length) loadDC(S).then(() => { if (DCT.has(S.tab)) render(S); });
    const totD = S.dmgRows.reduce((a, r) => a + r.total, 0), W = bursts(S);
    // 결과 칸: 클리어면 등급 배지 + 클리어 시간, 전멸이면 보스를 얼마나 깎았는지 막대
    const nd = S.deaths.length, grade = nd === 0 ? ['완벽 클리어', 'nail', '✦'] : nd / Math.max(1, S.players.length || 8) <= 0.25 ? ['무난 클리어', 'ok', '✓'] : ['간신히 클리어', 'close', '!'];
    const left = f.fightPercentage != null ? +f.fightPercentage : null;
    const res = f.kill
      ? `<span class="rbadge ${grade[1]}"><i>${grade[2]}</i>${grade[0]}</span><div class="rnum">${mmss(S.dur)}<small>클리어 시간</small></div>`
      : `<span class="rbadge wipe"><i>✕</i>전멸</span><div class="rnum">${left != null ? left.toFixed(1) + '%' : '-'}<small>보스 남은 HP</small></div>${left != null ? `<div class="rbar"><u style="width:${Math.max(0, Math.min(100, 100 - left)).toFixed(1)}%"></u></div><div class="meta" style="margin-top:4px">${(100 - left).toFixed(1)}% 깎음</div>` : ''}`;
    let head = '', sub = '';
    if (dc && dc.wipe) { const w = dc.wipe; head = `${mmss(w.first.d.t)} ${w.first.name}의 「${w.first.kb ? abName(S, w.first.kb.g) : w.first.d.by}」에서 시작해 ${w.chain.length}명이 연달아 쓰러지며 전멸`; sub = w.first.why; }
    else if (S.deaths.length) { head = `사망이 ${S.deaths.length}번 있었어요${f.kill ? ' · 그래도 클리어했어요' : ''}`; sub = '원인은 아래 사망 목록에서 확인할 수 있어요.'; }
    else head = f.kill ? '사망 없이 클리어했어요' : '사망 없이 시간이 끝났거나 중단됐어요';
    const chain = dc && dc.wipe ? `<div class="chain">${dc.wipe.chain.map((x, i) => `<span>${i ? '→ ' : ''}${mmss(x.d.t)} ${esc(x.name)} <b>✕</b> ${esc(x.kb ? abName(S, x.kb.g) : x.d.by)}</span>`).join('')}<span>→ 전멸</span></div>` : '';
    const rows = S.dmgRows.slice().sort((a, b) => b.total - a.total), mx = Math.max(1, ...rows.map(r => r.dps));
    return `<div class="pgrid1"><section class="pres"><h3>결과</h3>${res}<div class="rchips">${f.kill ? '' : `<span>⏱ ${mmss(S.dur)}</span>`}<span>⚔ 파티 DPS <b>${num(totD / (S.dur / 1000))}</b></span><span>☠ 사망 <b>${nd}</b></span><span>✨ 버스트 <b>${W.length}</b></span></div></section>
      <section class="story news"><h3>${dc && dc.wipe ? '전멸 요약' : '이번 판'} <small><button type="button" data-go="death" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:22px;line-height:22px;padding:.5px 8px 0;font-size:12px">사망·전멸 자세히 →</button></small></h3>${newsHtml(S, dc, f, head, sub)}${chain}</section></div>
      <section><h3>딜 흐름 · 버스트 · 사망 <small><button type="button" data-go="pdmg" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:22px;line-height:22px;padding:.5px 8px 0;font-size:12px">딜·버스트 자세히 →</button></small></h3>${partyGraph(S, { h: 240, total: 1 })}</section>
      <div class="pgrid3"><section><h3>사망과 원인</h3>${deathRows(S, 6)}</section>
        <section><h3>뼈아픈 기믹 <small><button type="button" data-go="mit" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:22px;line-height:22px;padding:.5px 8px 0;font-size:12px">기믹·경감 →</button></small></h3>${dc ? painHtml(S, 5) : '<p class="loading" style="margin:0">분석하는 중…</p>'}</section>
        <section><h3>시너지 타이밍</h3>${W.length ? (() => { const ORD = []; W.forEach(w => w.u.concat(w.miss).forEach(r => { if (!ORD.includes(r.id)) ORD.push(r.id); })); ORD.sort((a, b) => String(abName(S, a)).localeCompare(String(abName(S, b)), 'ko'));
          return W.map(w => `<div class="sy"><b>${mmss(w.s)}</b><div class="row">${w.u.map(r => { const l = Math.round((r.t - w.u[0].t) / 1000); return [r.id, `<span class="${l > 4 ? 'late' : ''}">${esc(abName(S, r.id))}${l > 4 ? ` +${l}초` : ''}</span>`]; }).concat(w.miss.map(r => [r.id, `<span class="late">${esc(abName(S, r.id))} 안 씀</span>`])).sort((a, b) => ORD.indexOf(a[0]) - ORD.indexOf(b[0])).map(x => x[1]).join('')}</div></div>`).join(''); })() + `<p class="meta" style="margin:6px 0 0">${W.length}번 중 <b>${W.filter(w => !w.miss.length && w.u.every(r => r.t - w.u[0].t <= 4000)).length}번</b> 다 같이 맞음</p>` : '<p class="empty" style="margin:0">시너지 기록 없음</p>'}</section></div>
      <section><h3>파티원 <small>이름을 누르면 그 사람 개인 코칭으로</small></h3><table><tr><th>이름</th><th>DPS</th><th></th><th class="n">딜 비중</th><th class="n">받은 피해</th><th>사망</th><th></th></tr>
        ${rows.map(r => { const tk = S.takenBy.find(x => x.id === r.id), md = S.deaths.filter(d => d.id === r.id); return `<tr class="click" data-pp="${r.id}"><td>${jobTag(r.job)}${esc(r.name)}</td><td class="n">${num(r.dps)}</td><td style="width:26%">${bar(r.dps, mx, ROLE_C[roleOf(r.job)])}</td><td class="n">${pct(r.total / Math.max(1, totD), 1)}</td><td class="n">${tk ? num(tk.total) : '-'}</td><td>${md.length ? md.map(d => `<b style="color:#c0283a">${mmss(d.t)}</b>`).join(' ') : '-'}</td><td class="go">개인 코칭 →</td></tr>`; }).join('')}</table></section>`;
  }
  /* 딜·버스트: 사람별 딜 흐름을 크게 + 버스트 구간별 · 사람별 표 · 사망 */
  function vPDmg(S) {
    const SR = serOf(S), W = bursts(S), rows = S.dmgRows.slice().sort((a, b) => b.total - a.total), totD = rows.reduce((a, r) => a + r.total, 0), C = contrib(S);
    const inB = (sec, f) => W.reduce((a, w) => a + secSum(sec, w.s, w.e), 0), bMs = W.reduce((a, w) => a + (w.e - w.s), 0), live = Math.max(1, S.dur - (S.downMs || 0));
    const mx = Math.max(1, ...rows.map(r => r.dps));
    const tbl = rows.map(r => {
      const x = SR.find(z => z.p.id === r.id), b = x ? inB(x.sec) : null, bd = b != null && bMs ? b / (bMs / 1000) : null, od = b != null ? (r.total - b) / Math.max(1, (live - bMs) / 1000) : null;
      const md = S.deaths.filter(d => d.id === r.id), cc = C && C.find(q => q.r.id === r.id);
      return `<tr class="click" data-pp="${r.id}"><td>${x ? `<i class="sw" style="background:${x.c}"></i>` : ''}${jobTag(r.job)}${esc(r.name)}</td><td class="n">${num(r.total)}</td><td style="width:20%">${bar(r.dps, mx, x ? x.c : ROLE_C[roleOf(r.job)])}</td><td class="n">${num(r.dps)}</td><td class="n">${pct(r.total / Math.max(1, totD), 1)}</td>
        <td class="n">${b != null && r.total ? pct(b / r.total, 0) : '-'}</td><td class="n">${bd != null && od ? `<b style="color:${bd / od >= 1.15 ? '#1f8a55' : '#b86b00'}">×${(bd / od).toFixed(2)}</b>` : '-'}</td><td class="n">${cc && cc.g ? '+' + num(cc.g / (S.dur / 1000)) : '-'}</td>
        <td class="dcl">${md.length ? md.map(d => { const c = dcOf(S, d); return `<div class="dclr"><b>${mmss(d.t)}</b>${c ? tag(c.cat) : ''}</div>`; }).join('') : '-'}</td></tr>`;
    }).join('');
    return `<section><h3>사람별 딜 흐름 <small>이름을 눌러서 한 사람씩 보면 편함</small></h3>${partyGraph(S, { h: 340 })}</section>
      <section><h3>사람별 딜 <small>버스트 비중 = 버스트 구간 안에서 넣은 딜 비율 · 버스트 배율 = 버스트 안 DPS ÷ 평소 DPS (1.15배 이상이면 초록) · 시너지 기여 = 내 시너지로 남들이 더 넣은 딜(초당, 추정)</small></h3>
        <div style="overflow-x:auto"><table><tr><th>이름</th><th class="n">총 피해</th><th></th><th class="n">DPS</th><th class="n">비중</th><th class="n">버스트 비중</th><th class="n">버스트 배율</th><th class="n">시너지 기여</th><th>사망</th></tr>${tbl}</table></div></section>
      <section><h3>버스트 구간 ${W.length}번 <small>누가 언제 시너지를 눌렀나 · +초 = 첫 시너지보다 늦게 씀(4초 넘으면 빨강) · 안 씀 = 다른 구간엔 썼는데 여기선 빠짐</small></h3>${burstTable(S, true)}</section>
      <section><h3>사망 시점과 원인${allSc(S) ? ' <small>행을 누르면 그 사람 개인 코칭</small>' : ''}</h3>${deathRows(S)}</section>`;
  }
  /* 파티원: 점수 · 딜 · 치유 · 받은 피해 표 */
  function vPpl(S) {
    return `<section><h3>파티 점수 <small>파티원 모두 같은 기준(100점) · ${allSc(S) ? '행을 누르면 그 사람 개인 코칭' : '공대원은 파티 평균과 내 점수만 볼 수 있어요'}</small></h3><div class="pscores">${S.party ? '<p class="meta">파티원 기록 분석하는 중…</p>' : '<button type="button" class="prun">파티원 8명 점수 계산하기</button>'}</div></section>
      ${vDmg(S, 1)}${vHeal(S, 1)}${vTaken(S, 1)}`;
  }
  /* 개인 코칭: 점수 해설 탭 */
  function vWhy(S) { return S.A && S.SC ? `<section><h3>점수 해설 <small>${esc(tname(S))} · 항목별 근거·계산식</small></h3>${scoreWhy(S, S.A, S.SC)}</section>` : '<p class="empty">점수 없음</p>'; }
  // 개인 코칭 성적표: 그 사람 사망만
  function myDeaths(S) {
    const md = S.deaths.filter(d => d.id === S.target); if (!md.length) return '';
    if (!S.dc && !S.dcBusy) loadDC(S).then(() => { if (DCT.has(S.tab)) render(S); });
    return `<section><h3>사망 ${md.length}번</h3>${md.map(d => { const c = dcOf(S, d); return `<p style="margin:0 0 4px"><b>${mmss(d.t)}</b> ${c ? tag(c.cat) : ''} <span class="meta">${esc(c ? (c.s || c.why) : '「' + d.by + '」에 맞고 사망')}</span></p>`; }).join('')}</section>`;
  }

  /* ---------- 공통 조각 ---------- */
  // 아이콘: FFLogs 가 준 것 → 없으면(ACT 기록) 게임 데이터 아이콘(xivapi). 100만 이상은 상태(버프·디버프)
  const gIcon = guid => window.JamIcon ? (guid >= 1e6 ? window.JamIcon(guid - 1e6, true) : window.JamIcon(guid)) : null;
  const icon = (S, guid, ic) => { const a = S.ab.get(guid); const f = ic || (a && a.icon); if (f) return `<img data-ic onerror="window.JamIconErr&&JamIconErr(this)" src="${ICON}${esc(f)}" alt="" loading="lazy">`; const g = guid != null && gIcon(+guid); return g ? `<img data-ic onerror="window.JamIconErr&&JamIconErr(this)" src="${esc(g)}" alt="" loading="lazy">` : ''; };
  const auraImg = a => a.icon ? `<img data-ic onerror="window.JamIconErr&&JamIconErr(this)" src="${ICON}${esc(a.icon)}" alt="">` : (a.guid && gIcon(a.guid < 1e6 ? a.guid + 1e6 : a.guid) ? `<img data-ic onerror="window.JamIconErr&&JamIconErr(this)" src="${esc(gIcon(a.guid < 1e6 ? a.guid + 1e6 : a.guid))}" alt="">` : '');
  // FFLogs 가 붙이는 영어 묶음 이름은 한국어로
  const FF_KO = { 'combined dots': '지속 피해(도트 합계)', 'combined hots': '지속 회복(합계)', 'attack': '공격', 'melee': '공격', 'shot': '사격' };
  const koAb = n => { const k = FF_KO[String(n || '').trim().toLowerCase()]; return k || (window.JamKoName ? window.JamKoName(n) : n); };
  const abName = (S, guid, fallback) => { const a = S.ab.get(guid); return koAb((a && a.name) || fallback || ('#' + guid)); };
  const bar = (v, max, color) => `<div class="bar"><u style="width:${Math.max(0, Math.min(100, max ? v / max * 100 : 0)).toFixed(1)}%${color ? ';background:' + color : ''}"></u></div>`;
  const jobTag = j => `<span class="job" style="background:${ROLE_C[roleOf(j)]}">${esc(jobKo(j))}</span>`;
  const card = (v, k, s) => `<div class="card"><b>${v}</b><span>${k}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  const tname = S => (S.players.find(p => p.id === S.target) || {}).name || '';
  const tjob = S => (S.players.find(p => p.id === S.target) || {}).job || '';

  /* ---------- 개요 ---------- */
  /* ---------- 개인 코칭 요약 새 칸 (잘한 것·목표 · 한눈에 · 최근 흐름 · 구간별 · 베스트 비교 · 기믹 중 손해 · 쿨기 · 경감표) ---------- */
  // 같은 던전 다른 트라이 기록: 발전노트와 같은 요약 저장소(파티 피드백 요약)를 같이 씀. 공대원은 본인 이름만
  function coHist(S) {
    const P = S.opt && S.opt.pick; if (!P || !window.JamProg || !window.JamProg.loadFor) return null;
    const nm = tname(S); if (window.JamAuth && window.JamAuth.active && window.JamAuth.seeScore && !window.JamAuth.seeScore(nm)) return null;
    const st = window.JamProg.loadFor(S, fbApi); if (!st) return null;
    if (!st.F) { if (st.p && !st._coW) { st._coW = 1; st.p.then(() => { if (S.el && S.el.isConnected && S.mode === 'coach' && S.tab === 'sum') render(S); }); } return { wait: 1, n: st.n, k: st.S2 && st.S2.fb ? st.S2.fb.k : 0 }; }
    const DM = new Map(); st.F.D.forEach(d => DM.set(d.n + '|' + d.start, d));
    const L = []; st.all.forEach((x, i) => { const d = DM.get(x.n + '|' + x.start); const p = d && d.players ? d.players.find(q => q.name === nm) : null; if (p) L.push({ i, id: x.id, n: x.n, ri: x.ri, start: x.start, kill: !!x.kill, score: p.score, deaths: p.deaths || 0, mist: p.mist || 0, up: p.up, cur: x.id === P.cur }); });
    return { L, cur: L.find(x => x.cur) || null };
  }
  const coDl = (now, was, good, fmt) => { if (now == null || was == null) return '<small class="cod">지난 판 기록 없음</small>'; const d = now - was; if (Math.abs(d) < 1e-9) return '<small class="cod">지난 판과 같음</small>'; const up = d > 0; return `<small class="cod ${up === good ? 'up' : 'dn'}">${up ? '▲' : '▼'} 지난 판 ${fmt(was)}</small>`; };
  function coBanner(S) {
    const sc = S.SC, pk = whipPick(S); if (!sc || !sc.parts || !sc.parts.length) return '';
    const best = sc.parts.slice().sort((a, b) => b.v - a.v)[0], md = S.deaths.filter(d => d.id === S.target).length;
    const good = md === 0 && S.fight && S.fight.kill ? '한 번도 안 쓰러지고 클리어' : best && best.v >= 80 ? `「${best.k}」 ${Math.round(best.v)}점` : md === 0 ? '한 번도 안 쓰러짐' : '';
    const goal = pk && pk.top && pk.top.pts >= 2 ? `「${pk.top.k}」 챙기기 (약 +${Math.round(pk.top.pts)}점)` : '';
    if (!good && !goal) return '';
    return `<div class="cob">${good ? `<div class="g"><span>👍 잘한 것</span><b>${esc(good)}</b></div>` : ''}${goal ? `<div class="t"><span>🎯 다음 판 목표</span><b>${esc(goal)}</b></div>` : ''}</div>`;
  }
  function coGlance(S, H) {
    if (!H) return '';
    if (H.wait) return `<section class="cog"><h3>지난 판과 비교</h3><p class="empty">같은 던전 다른 트라이 정리하는 중… ${H.k || 0} / ${H.n || 0}</p></section>`;
    const L = H.L, c = H.cur; if (!c || L.length < 2) return '';
    const ci = L.indexOf(c), pv = ci > 0 ? L[ci - 1] : null;
    const k4 = [['점수', c.score, pv && pv.score, true, v => Math.round(v) + '점'], ['GCD 적용', c.up != null ? c.up * 100 : null, pv && pv.up != null ? pv.up * 100 : null, true, v => v.toFixed(1) + '%'], ['기믹 피격', c.mist, pv && pv.mist, false, v => v + '번'], ['쓰러짐', c.deaths, pv && pv.deaths, false, v => v + '번']];
    const av = L.reduce((a, x) => a + x.score, 0) / L.length, bs = Math.max(...L.map(x => x.score)), dA = c.score - av;
    return `<section class="cog"><h3>지난 판과 비교 <small>${pv ? `${pv.ri + 1}릴 ${pv.n}트 → 이번 ${c.ri + 1}릴 ${c.n}트` : '이번이 첫 트라이'} · 쓰러짐·기믹 피격은 전멸 전까지</small></h3>
      <div class="cok">${k4.map(([t, v, w, g, f]) => `<div><span>${t}</span><b>${v == null ? '-' : f(v)}</b>${pv ? coDl(v, w, g, f) : '<small class="cod">첫 트라이</small>'}</div>`).join('')}</div>
      <p class="coin">같은 던전 ${L.length}판 중 내 평균 ${Math.round(av)}점 · 이번 판은 평균보다 <b class="${dA >= 0 ? 'up' : 'dn'}">${dA >= 0 ? '+' : '−'}${Math.abs(Math.round(dA))}점</b> · 내 최고 기록 <b>${bs}점</b>${c.score >= bs ? ' (이번 판!)' : ''}</p></section>`;
  }
  function coBest(S, H) {
    if (!H || H.wait || !H.cur || H.L.length < 2) return '';
    const c = H.cur, b = H.L.slice().sort((x, y) => y.score - x.score || x.deaths - y.deaths)[0]; if (b === c) return `<section class="cobt"><h3>내 베스트 판과 비교</h3><p class="empty">이번 판이 같은 던전 기록 중 내 최고 점수예요 (${c.score}점) 🎉</p></section>`;
    const R = [['점수', b.score, c.score, true, v => v + '점'], ['GCD 적용', b.up != null ? b.up * 100 : null, c.up != null ? c.up * 100 : null, true, v => v.toFixed(1) + '%'], ['기믹 피격', b.mist, c.mist, false, v => v + '번'], ['쓰러짐', b.deaths, c.deaths, false, v => v + '번']];
    const gap = R.slice(1).map(([t, bv, cv, g]) => ({ t, d: bv == null || cv == null ? 0 : (g ? bv - cv : cv - bv) / (t === 'GCD 적용' ? 5 : 1) })).sort((x, y) => y.d - x.d)[0];
    return `<section class="cobt"><h3>내 베스트 판과 비교 <small>베스트 = ${b.ri + 1}릴 ${b.n}트 · 잘 됐던 판과 뭐가 달랐는지</small></h3>
      <table><tr><th></th><th>베스트 ${b.ri + 1}릴 ${b.n}트</th><th>이번 ${c.ri + 1}릴 ${c.n}트</th></tr>${R.map(([t, bv, cv, g, f]) => `<tr><td>${t}</td><td>${bv == null ? '-' : f(bv)}</td><td class="${bv == null || cv == null || bv === cv ? '' : (cv > bv) === g ? 'up' : 'dn'}">${cv == null ? '-' : f(cv)}</td></tr>`).join('')}</table>
      ${gap && gap.d > 0 ? `<p class="coin">가장 큰 차이: <b>${esc(gap.t)}</b></p>` : ''}</section>`;
  }
  // 구간별: 로그에 페이즈 표시가 없어서 전투 시간을 셋으로 나눠 봄
  function coThirds(S) {
    const A = S.A; if (!A || !S.dur || S.dur < 90000) return '';
    const T = S.dur, seg = [0, T / 3, T * 2 / 3, T], gaps = A.abc.gaps || [];
    const mistT = (A.mech || []).map(m => m.t).filter(t => t != null), md = S.deaths.filter(d => d.id === S.target).map(d => d.t);
    const R = [0, 1, 2].map(i => { const a = seg[i], b = seg[i + 1], idle = gaps.reduce((s, g) => s + Math.max(0, Math.min(b, g.t + g.d) - Math.max(a, g.t)), 0);
      return { nm: ['초반', '중반', '후반'][i], a, b, up: Math.max(0, Math.min(1, 1 - idle / (b - a))), idle, mi: mistT.filter(t => t >= a && t < b).length, de: md.filter(t => t >= a && t < b).length }; });
    const w = R.slice().sort((x, y) => (x.up - x.mi * .05 - x.de * .1) - (y.up - y.mi * .05 - y.de * .1))[0];
    return `<section class="coth"><h3>구간별 성적 <small>로그에 페이즈 표시가 없어 전투 시간을 셋으로 나눠 봐요 · 막대 = GCD 쉬지 않은 비율</small></h3>
      <div class="cothb">${R.map(r => `<div class="${r === w && (r.up < .9 || r.mi || r.de) ? 'weak' : ''}"><span>${r.nm} <small>${mmss(r.a)}~${mmss(r.b)}</small></span><u><i style="width:${(r.up * 100).toFixed(1)}%"></i></u><b>${(r.up * 100).toFixed(0)}%</b><em>${r.mi ? `기믹 피격 ${r.mi}` : ''}${r.mi && r.de ? ' · ' : ''}${r.de ? `쓰러짐 ${r.de}` : ''}</em></div>`).join('')}</div>
      ${w && (w.up < .9 || w.mi || w.de) ? `<p class="coin">가장 약한 구간은 <b>${w.nm}</b>: GCD 빈 시간 ${Math.round(w.idle / 1000)}초${w.mi ? ` · 기믹 피격 ${w.mi}번` : ''}${w.de ? ` · 쓰러짐 ${w.de}번` : ''}</p>` : ''}</section>`;
  }
  // 기믹 중 손해: GCD가 빈 시간을 그때 보스가 쓴 기술에 붙여서 합침
  function coMechLoss(S) {
    const A = S.A, dc = S.dc && !S.dc.err ? S.dc : null; if (!A || !dc || !dc.CL) return '';
    const gcd = A.abc.gcd || 2500, M = new Map();
    (A.abc.gaps || []).filter(g => !g.start).forEach(g => { const c = dc.CL.filter(x => x.n && !/^(공격|attack|unknown_|#)/i.test(String(x.n).trim()) && x.t >= g.t - 4000 && x.t <= g.t + g.d + 1000).sort((x, y) => Math.abs(x.t - g.t) - Math.abs(y.t - g.t))[0]; if (!c) return;
      const k = String(c.n).trim(), o = M.get(k) || { n: k, ms: 0, c: 0 }; o.ms += g.d; o.c++; M.set(k, o); });
    const L = [...M.values()].filter(o => o.ms >= gcd).sort((a, b) => b.ms - a.ms).slice(0, 5); if (!L.length) return '';
    const mx = L[0].ms;
    return `<section class="coml"><h3>기믹 중 손해 <small>GCD가 빈 시간을 그때 보스가 쓴 기술에 붙여 합쳤어요 · 이동이 길었던 기믹</small></h3>
      ${L.map(o => `<div class="cor"><span class="n">${esc(o.n)}</span><u><i style="width:${(o.ms / mx * 100).toFixed(1)}%"></i></u><b>GCD 약 ${(o.ms / gcd).toFixed(1)}번</b></div>`).join('')}
      <p class="coin">이동이 긴 기믹은 순간 이동기·즉발 기술을 미리 남겨 두면 손해가 줄어요.</p></section>`;
  }
  // 쿨기 놀린 시간: 쓸 수 있던 횟수 대비 실제 사용 + 돌아오고도 늦게 쓴 시간 합계
  function coCds(S) {
    const A = S.A; if (!A || !A.cds || !A.cds.length) return '';
    const L = A.cds.filter(c => c.max >= 1).sort((a, b) => (b.max - b.uses) - (a.max - a.uses) || b.drift - a.drift).slice(0, 6); if (!L.length) return '';
    const miss = L.reduce((s, c) => s + Math.max(0, c.max - c.uses), 0);
    return `<section class="cocd"><h3>쿨기 놀린 시간 <small>■ = 쓴 횟수 · □ = 쓸 수 있었는데 안 쓴 횟수 (칠 수 없는 구간은 빼고 셈)</small></h3>
      ${L.map(c => `<div class="cor"><span class="n">${icon(S, c.g) || ''}${esc(abName(S, c.g))}</span><span class="pips">${'<i class="on"></i>'.repeat(Math.min(c.uses, 12))}${'<i></i>'.repeat(Math.max(0, Math.min(12, c.max) - Math.min(c.uses, 12)))}</span><b>${c.uses}/${c.max}번</b></div>`).join('')}
      ${miss ? `<p class="coin">돌아왔는데 안 쓴 쿨기 <b>${miss}번</b> · 쿨이 돌면 바로 쓰는 습관이 가장 쉬운 점수예요.</p>` : '<p class="coin">쓸 수 있던 만큼 다 썼어요 👍</p>'}</section>`;
  }
  // 큰 공격 경감 체크표 (탱커·힐러): 탱버는 내 경감, 전체 공격은 내가 15초 안에 쓴 경감·보호막
  function coMit(S) {
    const A = S.A, dc = S.dc && !S.dc.err ? S.dc : null, r = roleOf(tjob(S)); if (!A || !dc || !dc.big || (r !== 'T' && r !== 'H')) return '';
    const me = tname(S), MN = dc.mitN || new Map(), mine = t => (A.acts || []).filter(a => !a.gcd && a.t <= t && a.t >= t - 15000 && MN.has(abName(S, a.g))).map(a => abName(S, a.g));
    const L = dc.big.filter(b => b.raid || (r === 'T' && b.tankMit && b.tankMit.some(x => x.who === me))).slice(0, 24); if (!L.length) return '';
    const R = L.map(b => { const tb = !b.raid, on = tb ? (b.tankMit.find(x => x.who === me) || { on: [] }).on : [...new Set(mine(b.t))]; return { b, tb, on }; });
    const ok = R.filter(x => x.on.length).length;
    if (!ok && r === 'H') return ''; // 레벨 싱크 등으로 쓸 경감이 없던 판은 빈칸만 늘어놓지 않음
    return `<section class="comit"><h3>큰 공격 경감 체크 <small>${r === 'T' ? '탱버 = 맞을 때 켜 둔 내 경감 · ' : ''}전체 공격 = 맞기 15초 안에 내가 쓴 경감·보호막 · ${ok}/${R.length}</small></h3>
      <div class="comg">${R.map(x => `<span class="${x.on.length ? 'ok' : 'no'}" title="${mmss(x.b.t)} ${esc(x.b.n)}${x.on.length ? ' · ' + esc(x.on.join(', ')) : ' · 경감 없음'}"><i>${x.on.length ? '✓' : '✕'}</i><b>${esc(x.b.n)}</b><small>${mmss(x.b.t)} · ${x.tb ? '탱버' : '전체'}</small></span>`).join('')}</div></section>`;
  }
  // 근딜 측후방 칸 (방위판 + 시간 띠 · review-pos.js)
  function posBlock(S) {
    const A = S.A; if (!A || !A.posi || !window.JamPos) return '';
    const t0 = S.t0 || 0, tn = (S.P && S.P.R.buffs ? entries(S.P.R.buffs) : []).filter(a => ((a.guid || 0) % 1e6) === 1250).flatMap(a => (a.bands || []).map(x => [x.startTime - t0, x.endTime - t0]));
    const q = ((S.SC && S.SC.parts) || []).find(p => p.k === '측후방');
    return window.JamPos.html({ posi: A.posi, dur: S.dur, nm: g => abName(S, g), icon: g => icon(S, g), tn, rw: q && q.rw, rp: !!(S.opt.replay && S.opt.replay.pos) });
  }
  function vSum(S) {
    const A = S.A, me = S.dmgRows.find(r => r.id === S.target), rk = S.rank.get(lc(tname(S)));
    const hr = S.healRows.find(r => r.id === S.target), tk = S.takenBy.find(r => r.id === S.target);
    const md = S.deaths.filter(d => d.id === S.target);
    const top = A ? A.sugg.slice(0, 5) : [];
    const maxD = Math.max(1, ...S.dmgRows.map(r => r.dps));
    // 실전투 DPS: 보스를 칠 수 없던 구간만 빼고(쓰러져 있던 시간은 안 뺌 — 사망도 딜 손해라서)
    const eff = Math.max(1000, S.dur - (A ? A.abc.downMs || 0 : 0)), realDps = me ? me.total / (eff / 1000) : null, sc = S.SC;
    if (A && !S.dc && !S.dcBusy) loadDC(S).then(() => { if (S.tab === 'sum' && S.el && S.el.isConnected) render(S); });
    const H = coHist(S);
    return `${coBanner(S)}${hero(S)}
    ${coGlance(S, H)}
    ${myDeaths(S)}
    ${whip(S)}
    ${jobBlock(S)}
    ${posBlock(S)}
    ${A && A.loss ? `<section><h3>딜 손해 추정 <small>이 실수들만 없었으면 약 ${num(A.loss.total)} 더 (지금 총 피해의 ${pct(A.loss.total / A.loss.tot, 0)})</small></h3><table>${A.loss.rows.map(r => `<tr><td><b>${esc(r[0])}</b></td><td style="width:34%">${bar(r[1], A.loss.rows[0][1], '#d6113f')}</td><td class="n">${num(r[1])}</td><td class="meta">${esc(r[2])}</td></tr>`).join('')}</table><p class="meta" style="margin:6px 0 0">기술 1번 평균 피해로 단순 계산한 추정치. 버프 기술(직접 피해 없음)은 빠짐.</p></section>` : ''}
    <div class="cards">
      ${card(realDps != null ? num(realDps) : '-', '실전투 DPS', rk ? 'rDPS ' + num(rk.amount) + ' · 전체 시간 DPS ' + num(me && me.dps) : me ? '전체 시간 DPS ' + num(me.dps) : '')}
      ${card(rk && rk.pct != null ? Math.round(rk.pct) + '%' : '-', '순위', rk ? '같은 직업 중 백분위' : '순위 없음(공개 순위 없는 전투)')}
      ${card(A ? pct(A.abc.up) : '-', 'GCD 적용 시간', A ? `GCD ${A.abc.n}번 · 평균 ${(A.abc.gcd / 1000).toFixed(2)}초${A.abc.downMs ? ` · 칠 수 없는 ${Math.round(A.abc.downMs / 1000)}초 제외` : ''}${A.abc.jailMs ? ` · 감옥 ${Math.round(A.abc.jailMs / 1000)}초 제외` : ''}` : '')}
      ${card(md.length, '사망', md.length ? md.map(d => mmss(d.t)).join(', ') : '사망 없음')}
      ${card(tk ? num(tk.total) : '-', '받은 피해', A ? `혼자 맞은 공격 ${A.onlyMe.reduce((a, x) => a + x.hits, 0)}번` : '')}
      ${card(hr ? num(hr.hps) : '-', '초당 치유', hr && hr.total ? '오버힐 ' + pct(hr.over / (hr.over + hr.total)) : '')}
    </div>
    <section><h3>딜 그래프 <small>${esc(tname(S))} · 5초 평균 · 세로선 = 파티 시너지 / 빨간 점 = 사망</small></h3>${graph(S)}</section>
      <section><h3>고칠 것 TOP 3 <small><button type="button" data-go="an" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:22px;line-height:22px;padding:.5px 8px 0;font-size:12px">분석 전체 보기 →</button></small></h3>
        ${top.length ? top.slice(0, 3).map(sgHtml(S)).join('') : '<p class="empty">눈에 띄는 문제 없음.</p>'}</section>
    <div class="cogrid">${coThirds(S)}${coBest(S, H)}</div>
    <div class="cogrid">${coMechLoss(S)}${coCds(S)}</div>
    ${coMit(S)}
    <details class="jmore"><summary>내 딜 구성 · 많이 누른 기술 · 많이 맞은 공격 · 버프 유지율 더 보기</summary>${more(S)}</details>
    ${'' /* 반성 메모 칸은 뺌 */}${true ? '' : `<section><h3>반성 메모 <small>요약과 같이 반성노트에 저장</small></h3><textarea class="memo" placeholder="다음 트라이에서 고칠 것"></textarea>
      <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><button type="button" class="pri savebtn">반성노트에 저장</button><span class="meta svmsg"></span></div></section>`}
    <details class="diag"><summary class="meta">데이터 확인 (분석이 이상하면 이걸 복사해서 보내줘)</summary><textarea readonly>${esc(JSON.stringify({ fight: S.fight && { id: S.fight.id, s: S.fight.startTime, e: S.fight.endTime }, target: S.target, players: S.players.map(p => [p.id, p.name, p.job]), raid: S.raid.length, diag: S.diag, analyze: S.A ? { acts: S.A.acts.length, gcd: S.A.abc.n } : null }, null, 1))}</textarea></details>`;
  }
  // 개요 아래쪽: 내 딜 구성 · 많이 맞은 공격 · 버프 유지율 · 사망 기록
  function more(S) {
    const P = S.P; if (!P) return '';
    const ab = entries(P.R.dmgAb).slice().sort((a, b) => (b.total || 0) - (a.total || 0)), abT = ab.reduce((t, x) => t + (x.total || 0), 0), abM = Math.max(1, ...ab.map(x => x.total || 0));
    const tk = S.A ? S.A.mine.slice().sort((a, b) => b.total - a.total).slice(0, 7) : [], tkM = Math.max(1, ...tk.map(x => x.total));
    const tt = tdata(P.R.buffs).totalTime || S.dur;
    const bf = entries(P.R.buffs).map(a => ({ name: a.name, guid: a.guid, icon: a.abilityIcon || a.icon, up: (a.totalUptime || 0) / tt })).sort((a, b) => b.up - a.up).slice(0, 7);
    const cnt = S.A ? [...new Set(S.A.acts.map(a => a.g))].map(g => ({ g, n: S.A.acts.filter(a => a.g === g).length })).sort((a, b) => b.n - a.n).slice(0, 7) : [], cM = Math.max(1, ...cnt.map(c => c.n));
    const row = (ic, name, w, color, right) => `<tr><td><span class="ab">${ic}${esc(name)}</span></td><td style="width:38%"><div class="bar"><u style="width:${Math.max(0, Math.min(100, w * 100)).toFixed(1)}%;background:${color}"></u></div></td><td class="n">${right}</td></tr>`;
    return `<div class="two">
      <section><h3>내 딜 구성 <small>기술별 피해 비율</small></h3>${ab.length ? `<table>${ab.slice(0, 7).map(x => row(icon(S, x.guid, x.abilityIcon), x.name, (x.total || 0) / abM, '#7b68d6', pct((x.total || 0) / abT))).join('')}</table>` : '<p class="empty">기록 없음</p>'}</section>
      <section><h3>많이 누른 기술 <small>시전 횟수</small></h3>${cnt.length ? `<table>${cnt.map(c => row(icon(S, c.g), abName(S, c.g), c.n / cM, S.A.gcdSet.has(c.g) ? '#7b68d6' : '#3f7fd6', c.n + '번')).join('')}</table>` : '<p class="empty">시전 기록 없음</p>'}</section>
      <section><h3>많이 맞은 공격 <small>${esc(tname(S))}</small></h3>${tk.length ? `<table>${tk.map(x => row(icon(S, x.guid), x.name, x.total / tkM, '#d24545', num(x.total) + ` <span class="meta">${x.hits}번</span>`)).join('')}</table>` : '<p class="empty">기록 없음</p>'}</section>
      <section><h3>버프 유지율</h3>${bf.length ? `<table>${bf.map(a => row(auraImg(a), a.name, a.up, '#2e9e55', pct(a.up))).join('')}</table>` : '<p class="empty">기록 없음</p>'}</section>
    </div>
    ${S.deaths.length ? `<section><h3>사망 기록 <small>파티 ${S.deaths.length}번</small></h3><table>${S.deaths.slice().sort((a, b) => a.t - b.t).map(d => `<tr class="click${d.id === S.target ? ' me' : ''}" data-pp="${d.id}"><td class="n" style="width:60px">${mmss(d.t)}</td><td>${jobTag(d.job)}${esc(d.name)}</td><td>${esc(d.by)}</td></tr>`).join('')}</table></section>` : ''}`;
  }
  function bindMemo(S) {
    const id = S.code + ':' + S.fid, ta = S.el.querySelector('.memo'), f = S.fight; if (!ta) return;
    S.opt.loadNotes().then(list => { const n = list.find(x => x.id === id); if (n && ta && !ta.value) ta.value = n.memo || ''; });
    S.el.querySelector('.savebtn').addEventListener('click', async e => {
      e.target.disabled = true; const rk = S.rank.get(lc(tname(S)));
      try {
        await S.opt.saveNote({ id, code: S.code, fid: S.fid, at: S.R.startTime + f.startTime, boss: f.name, kill: !!f.kill, pct: f.fightPercentage, job: jobKo(tjob(S)), who: tname(S),
          rank: rk ? rk.pct : null, uptime: S.A ? S.A.abc.up : null, deaths: S.deaths.filter(d => d.id === S.target).length,
          fb: S.A ? S.A.sugg.map(x => `[${['', '참고', '개선 필요', '중요도 높음'][x.sev]}] ${x.text}${x.why ? ' — ' + x.why : ''}`) : [], memo: ta.value.trim(), saved: Date.now() });
        S.el.querySelector('.svmsg').textContent = '저장됨';
      } catch (err) { S.el.querySelector('.svmsg').textContent = '저장 실패: ' + err.message; }
      e.target.disabled = false;
    });
  }

  /* ---------- 파티 점수: 파티원 전원을 같은 기준으로 ---------- */
  async function partyScores(S) {
    const box = S.el.querySelector('.pscores'); if (!box || !S.party) return;
    const draw = () => {
      // 점수를 못 보는 사람이 있으면 점수 순으로 줄 세우지 않음 (순위가 드러나지 않게) · 그 사람 칸은 이름 · 직업 · DPS 만
      const hide = S.players.some(p => !seeSc(p.name));
      const rows = S.players.map(p => ({ p, x: S.party[p.id], sh: seeSc(p.name) })); if (!hide) rows.sort((a, b) => (b.x ? b.x.sc.total : -1) - (a.x ? a.x.sc.total : -1));
      const keys = [...new Set(rows.flatMap(r => r.x ? r.x.sc.parts.map(q => q.k) : []))];
      const avg = rows.filter(r => r.x).reduce((a, r) => a + r.x.sc.total, 0) / Math.max(1, rows.filter(r => r.x).length);
      if (!S.el.contains(box)) return;
      box.innerHTML = `<p class="meta" style="margin:0 0 8px">파티 평균 <b style="font-size:16px;color:var(--ink,#16151a)">${rows.some(r => r.x) ? Math.round(avg) : '-'}</b>점</p><div style="overflow-x:auto"><table class="ptab"><tr><th>이름</th><th class="n">점수</th>${keys.map(k => `<th class="n">${esc(k)}</th>`).join('')}<th class="n">GCD</th><th class="n">기믹 실수</th><th class="n">실전투 DPS</th></tr>
        ${rows.map(r => { const x = r.x, d = S.dmgRows.find(q => q.id === r.p.id); return `<tr class="${r.sh ? 'click' : ''}${r.p.id === S.target ? ' me' : ''}"${r.sh ? ` data-pp="${r.p.id}"` : ''}><td>${jobTag(r.p.job)}${esc(r.p.name)}${r.p.id === S.meId && (!AUF() || AUF().isOwner() || AUF().isMe(r.p.name)) ? ' <span class="meta">(나)</span>' : ''}</td>
          ${x && !r.sh ? `<td class="n meta" colspan="${keys.length + 3}">-</td><td class="n">${d ? num(d.total / (S.dur / 1000)) : '-'}</td>` : x ? `<td class="n"><span class="psb g-${x.sc.grade}">${x.sc.total} ${x.sc.grade}</span></td>${keys.map(k => { const q = x.sc.parts.find(z => z.k === k); return `<td class="n"${q ? ` style="color:${q.v >= 80 ? '#1f8a55' : q.v >= 55 ? '#b86b00' : '#c8103a'};font-weight:700"` : ''}>${q ? q.v : '-'}</td>`; }).join('')}
            <td class="n">${pct(x.A.abc.up)}</td><td class="n">${x.A.mist}</td><td class="n">${d ? num(d.total / (S.dur / 1000)) : '-'}</td>`
            : `<td class="n meta" colspan="${keys.length + 4}">${x === null ? '못 읽음' : '분석 중…'}</td>`}</tr>`; }).join('')}</table></div>`;
      box.querySelectorAll('tr[data-pp]').forEach(tr => tr.addEventListener('click', () => pick(S, +tr.dataset.pp)));
    };
    draw();
    for (const p of S.players) {
      if (S.party[p.id] !== undefined) continue;
      try { const r = await scorePlayer(S, p.id); S.party[p.id] = { A: r.A, sc: r.SC }; } catch (e) { S.party[p.id] = null; }
      draw();
    }
  }

  /* ---------- 회초리: 가장 먼저 고칠 것 하나 ----------
   * 점수 항목 중 잃은 점수((100 - 항목 점수) × 비중)가 가장 큰 항목을 고르고, 그 항목의 근거를 시간·기술·수치로 보여 줌 */
  const Q_EV = `query($c:String,$f:[Int],$st:Float,$et:Float,$x:String){reportData{report(code:$c){events(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageTaken,filterExpression:$x,limit:400){data}}}}`;
  function whipPick(S) {
    const A = S.A, sc = S.SC; if (!A || !sc) return null;
    const W = sc.parts.reduce((a, p) => a + p.w, 0);
    const loss = sc.parts.map(p => ({ k: p.k, pts: (100 - p.v) * p.w / W })).sort((a, b) => b.pts - a.pts);
    return { top: loss[0], loss };
  }
  function whip(S) {
    const A = S.A, pk = whipPick(S); if (!pk || !S.P) return '';
    const nm = g => abName(S, g), t = pk.top, gain = Math.round(t.pts);
    if (t.pts < 3) return `<section class="whip ok"><div class="wh"><span class="wtag">회초리</span></div><h3 class="whead">이번 판은 크게 고칠 게 없음</h3><p class="wlead">모든 항목에서 잃은 점수가 3점 미만. 남은 건 직업별 딜사이클 세부(콤보·버스트 구간·핵심 버프 유지 등) — 「분석」 탭 체크리스트에서 확인.</p></section>`;
    let head = '', why = '', rows = [], marks = [], todo = [], ev = '';
    const gcdDmg = (() => { const ab = entries(S.P.R.dmgAb).filter(x => A.gcdSet.has(x.guid)); const tot = ab.reduce((a, x) => a + (x.total || 0), 0); const n = A.acts.filter(a => a.gcd).length; return n ? tot / n : 0; })();
    const mDeath = (S.SC.mev || []).filter(e => e.pts === -30);
    if (t.k === '기믹' && mDeath.length && A.deaths.length) {
      const d = A.deaths.find(x => mDeath.some(e => Math.abs(e.t - x.t) < 50)) || A.deaths[0], party = S.takenAb.find(x => x.name === d.by);
      head = `${mmss(d.t)}에 「${d.by}」 맞고 사망`;
      why = `기믹 실수로 쓰러짐 ${mDeath.length}번 → 기믹 점수 −${mDeath.length * 30}점. 쓰러진 뒤 ${mmss(S.dur - d.t)} 동안 딜·힐이 0이고, 부활 뒤에도 쇠약 때문에 약해짐.`;
      rows = A.deaths.map(x => { const p = S.takenAb.find(y => y.name === x.by); return [mmss(x.t), x.by, p ? `파티 전체가 ${p.hits}번 맞은 기술` : '']; });
      marks = A.deaths.map(x => [x.t, '사망']);
      if (party) todo.push(`「${d.by}」${JO(d.by, '는')} 이 전투에서 파티 전체가 ${party.hits}번 맞은 기술. ${party.hits <= 2 ? '거의 아무도 안 맞는 기술이라 위치·타이밍 실수일 가능성이 큼.' : '여럿이 같이 맞는 기술이면 그 순간 피가 모자랐던 것 → 경감기·힐 타이밍 문제.'}`);
      todo.push('아래 「죽기 직전 맞은 공격」에서 어떤 공격이 연달아 들어왔는지 보고, 그 기믹 카드의 내 롤 위치를 공략 노트에서 다시 확인.');
      ev = `<div class="wev" data-k="death" data-t="${d.t}"><p class="meta">죽기 직전 맞은 공격 불러오는 중…</p></div>`;
    } else if (t.k === '기믹') {
      const x = A.onlyMe.slice().sort((a, b) => b.hits - a.hits)[0], v = A.vulns[0];
      if (x) {
        head = `「${x.name}」${JO(x.name, '을')} 혼자 ${x.hits}번 맞음`;
        why = x.ev ? `이 공격이 나온 ${x.party}번 중 ${x.hits}번을 실수로 맞음(기술 성격표 판정 · 전멸 뒤는 안 셈). 이걸로 받은 피해 ${num(x.total)}.` : `이 전투에서 파티 전체가 이 공격을 맞은 횟수 ${x.party}번 중 ${x.hits}번이 나 → 다른 사람은 피한 공격. 이걸로 받은 피해 ${num(x.total)}.`;
        rows = A.onlyMe.map(y => [y.name, `${y.hits}번`, `${mtxt(y)} · 피해 ${num(y.total)}`]).concat(A.vulns.map(y => [y.name, `${y.n}번`, '기믹 실패 디버프']));
        ev = `<div class="wev" data-k="hits" data-n="${esc(x.name)}"><p class="meta">맞은 시각 불러오는 중…</p></div>`;
        todo.push(`「${x.name}」${JO(x.name, '이')} 나오는 기믹 카드를 공략 노트에서 찾아 3D로 한 번 보기. 아래 맞은 시각 직전에 어떤 시전 바가 떴는지가 핵심.`);
      } else if (v) {
        head = `기믹 실수 디버프 「${v.name}」 ${v.n}번`;
        why = '기믹을 실패했을 때만 붙는 디버프. 붙어 있는 동안 받는 피해가 늘어서 다음 공격에 위험함.';
        rows = A.vulns.map(y => [y.name, `${y.n}번`, '']);
        todo.push('버프·디버프 탭에서 디버프가 붙은 구간을 보고, 그 직전 기믹을 공략 노트에서 확인.');
      }
    } else if (t.k === 'GCD 적용') {
      const g = A.abc.gaps.slice(0, 6), lost = A.abc.idle / A.abc.gcd;
      head = `GCD가 ${(A.abc.idle / 1000).toFixed(1)}초 비었음 → 약 ${Math.round(lost)}번 덜 누름`;
      why = `GCD 적용 시간 ${pct(A.abc.up)} (실제 전투 ${mmss(A.abc.effDur)} 기준, 칠 수 없던 구간은 뺐음). GCD 1번 평균 피해 ${num(gcdDmg)} × ${Math.round(lost)}번 ≈ 피해 ${num(gcdDmg * lost)} 손해.`;
      rows = g.map(x => { const before = A.acts.filter(a => a.t <= x.t).slice(-1)[0], after = A.acts.find(a => a.t > x.t + 500); return [`${mmss(x.t)} ~ ${mmss(x.t + x.d)}`, `${(x.d / 1000).toFixed(1)}초 공백`, `${before ? nm(before.g) : '-'} → ${after ? nm(after.g) : '-'}`]; });
      marks = g.map(x => [x.t, (x.d / 1000).toFixed(0) + '초 공백']);
      todo.push('위 공백 구간마다 그때 무슨 기믹이었는지 떠올리기. 이동이 필요했다면 이동 중에 쓸 수 있는 기술(즉시 시전·도트·능력)을 그 타이밍까지 남겨 두기.');
      todo.push('캐스터·힐러는 시전 중에 걷지 않게, 다음 위치를 미리 보고 「시전 끝 → 이동 → 다음 시전」 리듬으로.');
    } else if (t.k === '재사용 기술' && A.cds.length) {
      const c = A.cds.slice().sort((a, b) => (b.max - b.uses) * (b.burst ? 2 : 1) - (a.max - a.uses) * (a.burst ? 2 : 1))[0];
      const name = nm(c.g), dmg = entries(S.P.R.dmgAb).find(x => x.guid === c.g), per = dmg && c.uses ? dmg.total / c.uses : 0;
      head = `「${name}」 ${c.uses}/${c.max}번 → ${c.max - c.uses}번 놓침`;
      const idle = []; let ready = 0;
      c.times.concat([S.dur]).forEach(u => { if (u - ready > 5000) idle.push([ready, u]); ready = u + c.cd * 1000; });
      why = `재사용 ${c.cd}초 기술. 쿨이 돌아온 뒤 안 누르고 있던 시간 합계 ${Math.round(idle.reduce((a, x) => a + x[1] - x[0], 0) / 1000)}초.${per ? ` 1번당 피해 ${num(per)} × ${c.max - c.uses}번 ≈ ${num(per * (c.max - c.uses))} 손해.` : ''}${c.burst ? ' 2분 버스트 기술이라 파티 시너지 효과까지 같이 놓침.' : ''}`;
      rows = [['사용한 시각', c.times.map(mmss).join(', ') || '없음', ''], ...idle.slice(0, 6).map(([a, b]) => ['쿨 돌아옴 → 안 누름', `${mmss(a)} ~ ${mmss(b)}`, `${((b - a) / 1000).toFixed(0)}초 대기`])];
      marks = c.times.map(x => [x, '사용']).concat(idle.slice(0, 6).map(([a]) => [a, '쿨 돌아옴']));
      todo.push(`「${name}」${JO(name, '은')} 쿨이 돌아오면 바로(${c.burst ? '파티 시너지 타이밍과 같이' : '다음 GCD 사이에'}) 누르기. 핫바에서 쿨 표시가 잘 보이는 자리로 옮기면 놓치는 일이 줄어듦.`);
    } else if (t.k === '측후방') {
      const B = A.posi.bad, SN = { r: '후방', f: '측면', front: '정면' }, fr = B.filter(r => r.tnFree);
      head = `측후방 기술 ${A.posi.n}번 중 ${B.length}번을 놓침`;
      why = '측면·후방 기술은 보스의 그 방향에서 써야 추가 위력이 붙음. 로그에 찍힌 값으로 판정했고, 기믹을 피하는 동안 놓친 건 반만 감점함.';
      rows = B.slice(0, 8).map(r => [`${mmss(r.a.t)} ${nm(r.a.g)}`, `${SN[r.need]} 기술${r.side && r.side !== r.need ? ` → ${SN[r.side]}에서 씀` : ''}`, r.mech ? `「${r.mech.n}」 피하는 중` : r.tnFree ? '진북 쓸 수 있었음' : '']);
      marks = B.slice(0, 12).map(r => [r.a.t, '놓침']);
      todo.push('바로 앞 기술을 쓰면서 다음 방향으로 먼저 움직이기.'); if (fr.length) todo.push(`못 돌 것 같으면 진북을 먼저 켜기 (${fr.slice(0, 3).map(r => mmss(r.a.t)).join(' · ')}에는 쓸 수 있었음).`);
    } else if (t.k === '시너지 맞추기') {
      const bad = A.align.filter(a => !a.ok);
      head = `2분 버스트 ${bad.length}번을 파티 시너지 없이 씀`;
      why = '파티 시너지(전투 연도·연환계·점복 등)가 켜진 20초 안에 버스트를 넣으면 같은 기술로 더 큰 피해가 나옴.';
      rows = bad.map(a => { const near = S.raid.filter(r => r.src !== S.target).sort((x, y) => Math.abs(x.t - a.t) - Math.abs(y.t - a.t))[0]; return [mmss(a.t) + ' ' + nm(a.g), near ? `가장 가까운 시너지: ${nm(near.id)} ${mmss(near.t)}` : '근처 시너지 없음', near ? `${Math.round((near.t - a.t) / 1000)}초 차이` : '']; });
      marks = bad.map(a => [a.t, '버스트']);
      todo.push('첫 버스트를 시작 후 2~3번째 GCD에 맞추고, 이후엔 2분마다 파티 시너지가 들어오는 걸 보고 같이 누르기.');
    } else if (t.k === '오버힐' && A.heal) {
      const r = A.heal.rows.filter(x => x.total + x.over > 0).sort((a, b) => b.over - a.over).slice(0, 5);
      head = `오버힐 ${pct(A.heal.over)}`;
      why = '이미 찬 피에 들어간 회복량. 그 GCD를 공격 마법으로 썼으면 파티 딜이 올라감.';
      rows = r.map(x => [x.name, `오버힐 ${pct(x.over / (x.total + x.over))}`, `낭비 ${num(x.over)}`]);
      todo.push((/^(WHM|WhiteMage)$/.test(tjob(S)) && lvOf(S) && lvOf(S) < 60) ? '피가 70% 이상이면 GCD 힐 대신 공격 (이 레벨 백마는 능력 힐이 쾌유뿐이라 힐 타이밍을 아끼는 게 핵심).' : '피가 70% 이상이면 GCD 힐 대신 공격. 능력(무료) 힐·보호막을 먼저 쓰기.');
    } else if (t.k === '도트 유지' && A.dots.length) {
      const d = A.dots.slice().sort((a, b) => a.up - b.up)[0];
      head = `「${d.name}」 유지율 ${pct(d.up)}`;
      const gaps = []; (d.bands || []).forEach((b, i, arr) => { if (i && b.startTime - arr[i - 1].endTime > 2000) gaps.push([arr[i - 1].endTime - S.t0, b.startTime - S.t0]); });
      why = '지속 피해는 끊긴 시간만큼 그대로 딜 손실.';
      rows = gaps.slice(0, 6).map(([a, b]) => ['끊긴 구간', `${mmss(a)} ~ ${mmss(b)}`, `${((b - a) / 1000).toFixed(0)}초`]);
      marks = gaps.slice(0, 6).map(([a]) => [a, '끊김']);
      todo.push('도트가 끝나기 3초 전쯤 갱신. 이동이 많은 기믹 직전에 미리 갱신해 두면 끊기지 않음.');
    }
    if (!head) return '';
    const line = marks.length ? `<div class="wline"><svg viewBox="0 0 1000 34" preserveAspectRatio="none"><rect x="0" y="14" width="1000" height="6" rx="3" fill="currentColor" opacity=".12"/>${(S.down || []).map(d => `<rect x="${d.s / S.dur * 1000}" y="10" width="${(d.e - d.s) / S.dur * 1000}" height="14" fill="#8a8796" opacity=".25"/>`).join('')}${marks.map(([x, l]) => `<g><circle cx="${Math.max(6, Math.min(994, x / S.dur * 1000))}" cy="17" r="6" fill="#d6113f"/><title>${mmss(x)} ${esc(l)}</title></g>`).join('')}</svg><div class="wax"><span>0:00</span><span>${mmss(S.dur / 2)}</span><span>${mmss(S.dur)}</span></div></div>` : '';
    return `<section class="whip"><div class="wh"><span class="wtag">회초리</span><span class="meta">가장 먼저 고칠 것 1가지 · 「${esc(t.k)}」에서 ${gain}점을 잃음 → 이것만 고쳐도 약 +${gain}점</span></div>
      <h3 class="whead">${esc(head)}</h3><p class="wlead">${esc(why)}</p>${line}
      ${rows.length ? `<table class="wtab">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="meta">${esc(r[2] || '')}</td></tr>`).join('')}</table>` : ''}${ev}
      ${todo.length ? `<div class="wtodo"><b>다음 판에 이렇게</b><ol>${todo.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}
      <p class="meta wrest">다른 항목에서 잃은 점수: ${pk.loss.slice(1).filter(x => x.pts >= 1).map(x => `${x.k} −${Math.round(x.pts)}`).join(' · ') || '거의 없음'}</p></section>`;
  }
  async function whipFill(S) {
    const box = S.el.querySelector('.wev'); if (!box || !S.target) return;
    const k = box.dataset.k, tgt = `target.id = ${S.target}`;
    try {
      if (k === 'death') {
        const td = +box.dataset.t, st = S.t0 + Math.max(0, td - 10000), et = S.t0 + td + 200;
        const d = (await S.opt.gql(Q_EV, { c: S.code, f: [S.fid], st, et, x: tgt })).reportData.report.events.data || [];
        const hits = d.filter(e => e.type === 'damage' && e.amount != null).slice(-6);
        box.innerHTML = hits.length ? `<b class="wsub">죽기 직전 10초 동안 맞은 공격</b><table class="wtab">${hits.map(e => `<tr><td>${mmss(e.timestamp - S.t0)}</td><td>${esc(abName(S, e.abilityGameID, '#' + e.abilityGameID))}</td><td>${num(e.amount)}${e.overkill ? ` <span class="meta">(넘친 피해 ${num(e.overkill)})</span>` : ''}${e.absorbed ? ` <span class="meta">보호막 ${num(e.absorbed)}</span>` : ''}</td></tr>`).join('')}</table>` : '<p class="meta">죽기 직전 맞은 공격 기록이 없음</p>';
      } else if (k === 'hits') {
        const n = box.dataset.n;
        const d = (await S.opt.gql(Q_EV, { c: S.code, f: [S.fid], st: S.t0, et: S.t0 + S.dur, x: `${tgt} and ability.name = "${n.replace(/"/g, '')}"` })).reportData.report.events.data || [];
        const hits = d.filter(e => e.type === 'damage' && e.amount != null);
        box.innerHTML = hits.length ? `<b class="wsub">「${esc(n)}」 맞은 시각</b><table class="wtab">${hits.map(e => `<tr><td>${mmss(e.timestamp - S.t0)}</td><td>${num(e.amount)}</td><td class="meta">${e.absorbed ? '보호막 ' + num(e.absorbed) : ''}</td></tr>`).join('')}</table>` : '';
      }
    } catch (e) { box.innerHTML = `<p class="meta">세부 기록을 못 불러옴: ${esc(e.message)}</p>`; }
  }

  /* ---------- 딜 그래프 ---------- */
  function graph(S) {
    const P = S.P; if (!P) return '<p class="empty">그래프 없음</p>';
    const g = tdata(P.R.graph); const ser = (g.series || []).slice().sort((a, b) => sum(b.data) - sum(a.data))[0];
    if (!ser || !ser.data || !ser.data.length) return '<p class="empty">그래프 데이터 없음</p>';
    // 점 형식: 숫자 / [시간, 값] / {x, y}. 시간 기준(보고서 기준·전투 기준·실제 시각)을 맞춤
    const val = v => Array.isArray(v) ? +v[1] : v && typeof v === 'object' ? +(v.y != null ? v.y : v.value) : +v;
    const tim = (v, i) => Array.isArray(v) ? +v[0] : v && typeof v === 'object' && v.x != null ? +v.x : (ser.pointStart || 0) + i * (ser.pointInterval || S.dur / ser.data.length);
    const fix = t => fixT(S, t);
    const ts = ser.data.map((v, i) => fix(tim(v, i))), vals = ser.data.map(val).map(v => isFinite(v) ? v : 0);
    const step = ts.length > 1 ? Math.max(1, (ts[ts.length - 1] - ts[0]) / (ts.length - 1)) : 1000, start = ts[0] || 0;
    // 5초 이동 평균
    const k = Math.max(1, Math.round(5000 / step)), sm = vals.map((_, i) => { let a = 0, n = 0; for (let j = Math.max(0, i - k + 1); j <= i; j++) { a += vals[j]; n++; } return a / n; });
    const W = 1000, H = 220, L = 46, B = 22, max = Math.max(1, ...sm) * 1.1;
    const X = t => L + (t / S.dur) * (W - L - 8), Y = v => H - B - (v / max) * (H - B - 10);
    const pts = sm.map((v, i) => `${X(ts[i]).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    let ticks = ''; for (let t = 0; t <= S.dur; t += 60000) ticks += `<line x1="${X(t)}" x2="${X(t)}" y1="10" y2="${H - B}" stroke="currentColor" opacity=".08"/><text x="${X(t)}" y="${H - 6}" text-anchor="${S.dur - t < 30000 ? 'end' : 'middle'}">${mmss(t)}</text>`;
    for (let q = 1; q <= 3; q++) { const v = max / 4 * q; ticks += `<text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text><line x1="${L}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".06"/>`; }
    const raid = S.raid.map(r => `<line x1="${X(r.t)}" x2="${X(r.t)}" y1="10" y2="${H - B}" stroke="#e5a400" stroke-width="1.5" opacity=".55"><title>${esc(abName(S, r.id))} ${mmss(r.t)}</title></line>`).join('');
    const dth = S.deaths.map(d => `<circle cx="${X(d.t)}" cy="${H - B - 4}" r="4.5" fill="#d6113f"><title>${esc(d.name)} 사망 ${mmss(d.t)} · ${esc(d.by)}</title></circle>`).join('');
    const dn = (S.down || []).map(d => `<rect x="${X(d.s)}" y="10" width="${Math.max(1, X(d.e) - X(d.s))}" height="${H - B - 10}" fill="#8a8796" opacity=".16"><title>칠 수 없는 구간 ${mmss(d.s)}~${mmss(d.e)}</title></rect>`).join('');
    return `<div class="graph"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="딜 그래프">${dn}${ticks}${raid}
      <polyline points="${L},${H - B} ${pts} ${X(ts[ts.length - 1])},${H - B}" fill="color-mix(in srgb,#a597e3 25%,transparent)" stroke="none"/>
      <polyline points="${pts}" fill="none" stroke="#7b68d6" stroke-width="2" stroke-linejoin="round"/>${dth}</svg>
      <div class="legend"><span><i style="background:#7b68d6"></i>DPS</span><span><i style="background:#e5a400"></i>파티 시너지 사용</span><span><i style="background:#d6113f;border-radius:50%"></i>사망</span>${(S.down || []).length ? '<span><i style="background:#c9c7cf"></i>칠 수 없는 구간(계산에서 뺌)</span>' : ''}</div></div>`;
  }
  // 그래프 점 시간 → 지금 보는 구간 기준(ms)
  function fixT(S, t) { const f = S.fight; if (t >= f.startTime - 10000 && t <= f.endTime + 10000) return t - S.t0; if (t > 1e12) return t - (S.R.startTime + S.t0); if (t <= (f.endTime - f.startTime) + 10000) return t + f.startTime - S.t0; return t - S.t0; }
  function points(S, ser) {
    const val = v => Array.isArray(v) ? +v[1] : v && typeof v === 'object' ? +(v.y != null ? v.y : v.value) : +v;
    const tim = (v, i) => Array.isArray(v) ? +v[0] : v && typeof v === 'object' && v.x != null ? +v.x : (ser.pointStart || 0) + i * (ser.pointInterval || 1000);
    return (ser.data || []).map((v, i) => ({ t: fixT(S, tim(v, i)), v: isFinite(val(v)) ? val(v) : 0 }));
  }
  // 칠 수 없는 구간: 파티 전원의 딜이 3.5초 넘게 0인 구간 + 보스별 등장 구간
  async function loadTime(S, first) {
    S.down = []; S.downMs = 0;
    try {
      const T = (await S.opt.gql(Q_TIME, Object.assign({ c: S.code, f: [S.fid] }, S.win ? { st: S.win.s, et: S.win.e } : {}))).reportData.report;
      const ser = (tdata(T.pg).series || []).filter(x => !/^total$/i.test(x.name || ''));
      if (first || !S.pg) S.pg = ser; // 시너지 기여 계산용(사람별 딜 그래프)
      // 1초 칸마다 '누구라도 딜을 넣었나'. 사람마다 그래프 점 간격·시각이 달라서, 점 하나가 자기 간격만큼의 시간을 덮는다고 봄
      const N = Math.ceil(S.dur / 1000), act = new Uint8Array(N + 1);
      ser.forEach(x => {
        const pts = points(S, x).sort((a, b) => a.t - b.t); if (!pts.length) return;
        const df = []; for (let i = 1; i < pts.length; i++) df.push(pts[i].t - pts[i - 1].t); df.sort((a, b) => a - b);
        const iv = Math.max(500, df.length ? df[Math.floor(df.length / 2)] : 1000);
        pts.forEach(p => { if (p.v > 0) for (let g = Math.max(0, Math.floor((p.t - iv) / 1000)); g <= Math.min(N, Math.ceil((p.t + iv) / 1000)); g++) act[g] = 1; });
      });
      let run = null;
      const close = end => { if (run != null && end - run >= 5) S.down.push({ s: run * 1000, e: Math.min(S.dur, end * 1000) }); run = null; };
      for (let g = 0; g <= N; g++) { if (!act[g]) { if (run == null) run = g; } else close(g); }
      close(N);
      // 딜 그래프로 추측한 구간은 보수적으로: 8초 이상만, 합계가 전투의 25%를 넘으면 믿지 않음
      S.down = S.down.filter(d => d.e - d.s >= 8000);
      const dsum = S.down.reduce((a, d) => a + d.e - d.s, 0);
      if (!ser.length || dsum > S.dur * 0.25) { S.diag.downIgnored = Math.round(dsum / 1000); S.down = []; }
      S.downSrc = S.down.length ? '딜 그래프(파티 전원 8초 이상 딜 0)' : '';
      // 보스 선택 불가 기록이 있으면 그걸로 대체 (xivanalysis 와 같은 방식)
      try {
        const ev = ((await S.opt.gql(Q_TU, { c: S.code, f: [S.fid], st: S.t0, et: S.t0 + S.dur })).reportData.report.events.data || []).filter(e => e.type === 'targetabilityupdate');
        if (ev.length) {
          const names = String(S.fight.name || '').split(/\s*\/\s*/).filter(Boolean);
          const bossIds = new Set([...S.actor.values()].filter(a => a.type === 'NPC' && (names.includes(a.name) || a.subType === 'Boss')).map(a => a.id));
          const evs = ev.filter(e => bossIds.size ? bossIds.has(e.sourceID) : true).sort((a, b) => a.timestamp - b.timestamp);
          if (evs.length) {
            const state = new Map(); // 보스별 선택 가능 여부. 첫 기록이 '가능'이면 그 전엔 불가였던 것
            evs.forEach(e => { if (!state.has(e.sourceID)) state.set(e.sourceID, e.targetable ? 0 : 1); });
            const tl = []; let prevAny = [...state.values()].some(v => v), cur = 0;
            const mark = t => { const any = [...state.values()].some(v => v); if (any !== prevAny) { tl.push([t, any]); prevAny = any; } };
            if (!prevAny) tl.push([0, false]);
            evs.forEach(e => { state.set(e.sourceID, e.targetable ? 1 : 0); mark(Math.max(0, e.timestamp - S.t0)); });
            const down = []; let st = null;
            tl.forEach(([t, any]) => { if (!any && st == null) st = t; if (any && st != null) { if (t - st >= 2000) down.push({ s: st, e: t }); st = null; } });
            if (st != null && S.dur - st >= 2000) down.push({ s: st, e: S.dur });
            S.down = down; S.downSrc = '보스 선택 불가 기록';
          }
        }
      } catch (e) { S.diag.tuErr = e.message; }
      if (!downOn()) { S.down = []; S.downSrc = ''; }
      S.downMs = S.down.reduce((a, d) => a + d.e - d.s, 0);
      S.diag.down = S.down.map(d => [Math.round(d.s / 1000), Math.round(d.e / 1000)]);
      if (first) {
        const names = String(S.fight.name || '').split(/\s*\/\s*/).filter(Boolean);
        const es = tdata(T.eg).series || [];
        S.bossWins = names.length > 1 ? names.map(n => {
          const pts = es.filter(x => (x.name || '') === n).flatMap(x => points(Object.assign({}, S, { t0: S.fight.startTime }), x)).filter(p => p.v > 0);
          if (!pts.length) return null;
          return { name: n, s: S.fight.startTime + Math.max(0, Math.min(...pts.map(p => p.t)) - 2000), e: S.fight.startTime + Math.max(...pts.map(p => p.t)) + 1000 };
        }).filter(Boolean) : [];
      }
    } catch (e) { S.diag.timeErr = e.message; if (first) S.bossWins = []; }
  }
  const sum = a => (a || []).reduce((s, v) => s + (+(Array.isArray(v) ? v[1] : v && typeof v === 'object' ? (v.y != null ? v.y : v.value) : v) || 0), 0);

  /* ================= 분석 (xivanalysis 방식) ================= */
  // 강제 지정 기믹: 무작위(또는 정해진) 사람에게 거는 것이라 피할 수 없음 → 「혼자 맞음」·기믹 실수에서 뺌
  //   화강암 감옥(타이탄), 징표·표식·사슬·선고처럼 대상을 찍는 것. 필요하면 여기 이름을 더 넣으면 됨
  const FORCED = /화강암 감옥|岩の牢獄|granite gaol|rock throw|감옥|징표|표식|사슬|선고|낙인/i;
  // 묶음(같은 기술 · 1.2초 안)에서 실수로 맞은 사람들: 기술 성격표 판정(c.v)이 있으면 그것만, 없으면 예전 기준(1~2명만 · 탱커만 · 지정 기믹 제외)
  const missIds = (c, role) => { if (c.v) return [...c.v].filter(([, v]) => v.v === 'miss').map(([id]) => id);
    const tankOnly = [...c.tg].every(id => role(id) === 'T'); return c.tg.size <= 2 && !tankOnly && !FORCED.test(c.n) ? [...c.tg] : []; };
  /* 사망 나누기 — 점수·대시보드·과외·파티 피드백이 모두 이것 하나만 씀
   * 전멸한 판(클리어 아님 · 파티 절반 이상 사망): wipeT = 파티 절반째가 쓰러진 시각.
   * 사슬 = wipeT 에서 거꾸로, 앞 사망과 3초 안 간격으로 이어진 사망들. 사슬의 첫 사망(같은 순간 여럿이면 다 같이)은 전멸을 시작한 것이라 셈,
   * 사슬의 나머지와 그 뒤 사망은 「전멸 뒤 사망」(tail)으로 따로 — 점수에선 안 셈 */
  const CHAIN_GAP = 3000, SAME_T = 300;
  function deathSplit(deaths, size, kill) {
    const D = (deaths || []).slice().sort((a, b) => a.t - b.t), half = Math.ceil((size || 8) / 2);
    if (kill || !D.length || D.length < half) return { wipeT: null, start: null, counted: D, tail: [] };
    const wi = half - 1; let s = wi;
    while (s > 0 && D[s].t - D[s - 1].t <= CHAIN_GAP) s--;
    const start = D[s].t;
    return { wipeT: D[wi].t, start, counted: D.filter(d => d.t <= start + SAME_T), tail: D.filter(d => d.t > start + SAME_T) };
  }
  /* 기믹 실수 = 「사건」 단위 (같은 공격 한 번 = 1번 · 장판 틱 여러 번 맞아도 1번) — 점수·체크리스트·과외가 같은 목록을 씀
   * 기술 성격표 판정(c.v)이 'miss' 인 피격 · 대상자 장판 휘말림(spl) · 실수 디버프(v·doom). 전멸 시각(wipeT) 뒤는 안 셈
   * 내 장판에 남이 휘말린 것(carry)은 보여 주기만 하고 실수 수에는 안 넣음. 피격 기록(dc)이 없으면 null */
  const MAUTO = /^(공격|사격|attack|shot|auto-?attack|평타|combined dots|지속 피해.*|unknown_.*|이름 없는 기술|#\d+)$/i;
  function mechEvents(S, id) {
    const dc = S.dc && !S.dc.err ? S.dc : null; if (!dc) return null;
    const cut = S.wipeT != null ? S.wipeT : Infinity;
    const rl = x => roleOf((S.players.find(p => p.id === x) || {}).job), tankOnly = c => [...c.tg].every(x => rl(x) === 'T');
    const vv = c => (c.v && c.v.get && (c.v.get(id) || c.v.get(String(id)))) || null, out = [];
    (dc.CL || []).filter(c => (c.tg.has(id) || (c.v && c.v.has && c.v.has(id))) && c.t < cut && !MAUTO.test(String(c.n || '').trim())).forEach(c => {
      const v = vv(c); if (v ? v.v !== 'miss' : !(c.tg.size <= 2 && !FORCED.test(c.n) && !tankOnly(c))) return;
      out.push({ k: 'hit', sure: v ? 1 : 0, t: c.t, n: c.n, g: c.g, amt: ((c.ev || []).find(h => h.tid === id) || {}).amt || 0, with: c.tg.size, why: (v && v.why) || '', nk: (v && v.k) || '', chk: (v && v.chk) || '' });
    });
    (dc.spl || []).forEach(q => { if (q.t >= cut) return; if (q.ex.includes(id)) out.push({ k: 'spl', t: q.t, n: q.n, car: q.carN }); else if (q.car.includes(id)) out.push({ k: 'carry', t: q.t, n: q.n, ex: q.exN }); });
    // 받는 피해 증가: 정석(공략대로 맞아서 붙은 것 · a.std)이거나 실수 피격과 같은 사건(a.dup)이면 따로 안 셈
    ((dc.AU && dc.AU.get(id)) || []).filter(a => (a.k === 'v' || a.k === 'doom') && !a.std && !a.dup && a.s < cut).forEach(a => { if (!out.some(m => m.k === 'vuln' && m.n === a.n && Math.abs(m.t - a.s) < 1500)) out.push({ k: 'vuln', t: a.s, n: a.n, g: a.g, d: a.e - a.s }); });
    // 같은 순간 같은 공격이 「휘말림」으로도 잡혔으면 하나로
    for (let i = out.length - 1; i >= 0; i--) { const m = out[i]; if (m.k !== 'hit') continue; const q = out.find(q2 => q2.k === 'spl' && q2.n === m.n && Math.abs(q2.t - m.t) < 1500); if (q) { q.amt = m.amt; q.vmiss = 1; q.why = m.why; out.splice(i, 1); } }
    return out.sort((a, b) => a.t - b.t);
  }
  const mistOf = A => A.onlyMe.reduce((a, x) => a + x.hits, 0) + A.vulns.reduce((a, x) => a + x.n, 0);
  const mtxt = x => x.ev ? `이 공격 ${x.party}번 나옴` : `파티 전체 ${x.party}번`;
  // 점수 계산 준비 — 전투 화면·파티 점수·대시보드·트라이 비교·파티 피드백이 모두 이 한 경로로 (같은 판이면 어디서 봐도 같은 점수)
  /* 파티 버스트 창: 파티 시너지 사용(15초 안 묶음) 중 시너지를 가진 사람 과반이 같이 쓴 묶음 · 시너지를 가진 사람이 2명 미만이면 없음 */
  function burstWins(S) {
    if (S._bw) return S._bw;
    const R = (S.raid || []).filter(r => RAID.includes(r.id)).slice().sort((a, b) => a.t - b.t), who = new Set(R.map(r => r.src)), out = [];
    if (who.size >= 2) { let cur = null; R.forEach(r => { if (cur && r.t - cur.e <= 15000) { cur.e = r.t; cur.src.add(r.src); } else { cur = { s: r.t, e: r.t, src: new Set([r.src]) }; out.push(cur); } }); }
    return (S._bw = out.filter(w => w.src.size >= Math.ceil(who.size / 2)).map(w => ({ s: w.s, e: w.e + 20000, n: w.src.size })));
  }
  async function prepScore(S) { await computeDown(S); await loadDC(S); }
  async function scorePlayer(S, id) { await prepScore(S); const P = await loadPlayer(S, id); const A = analyze(S, id, P); return { P, A, SC: scoreOf(S, A, id) }; }
  function analyze(S, id, P) {
    const job = (S.players.find(p => p.id === id) || {}).job || '', t0 = S.t0, dur = S.dur;
    const nm = g => abName(S, g);
    // 1) 시전: begincast → cast 묶기, 끊긴 시전 찾기
    const ev = P.casts.filter(e => e.abilityGameID !== 7 && e.abilityGameID !== 8).sort((a, b) => a.timestamp - b.timestamp);
    const acts = [], interrupted = [];
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e.type === 'begincast') {
        const j = ev.findIndex((x, k) => k > i && x.type === 'cast' && x.abilityGameID === e.abilityGameID && x.timestamp - e.timestamp < 10500); // 부활(8초 시전)도 끝까지 시전한 건 짝지음
        const other = ev.findIndex((x, k) => k > i && x.type === 'begincast');
        if (j < 0 || (other >= 0 && other < j)) { const nx = ev.find((x, k) => k > i && x.type === 'cast'); interrupted.push({ t: e.timestamp - t0, g: e.abilityGameID, lost: nx ? nx.timestamp - e.timestamp : 2500 }); }
        else { ev[j].__start = e.timestamp; }
      }
    }
    ev.filter(e => e.type === 'cast').forEach(e => acts.push({ t: (e.__start || e.timestamp) - t0, g: e.abilityGameID, end: e.timestamp - t0 }));
    acts.sort((a, b) => a.t - b.t);
    // 2) GCD 가르기: 직전 GCD 에서 1.5초 이상 지나 처음 누른 기술 = GCD 후보 → 기술별 다수결
    let last = -1e9; const vote = new Map();
    acts.forEach(a => { const isG = !OGCD.has(a.g) && !POT.test(nm(a.g)) && a.t - last >= 1450; if (isG) last = a.t; const v = vote.get(a.g) || [0, 0]; v[isG ? 0 : 1]++; vote.set(a.g, v); });
    // GCD 여부: 한섭 게임 데이터(gcd-ids.js)에 있는 기술은 그대로, 표보다 새 기술만 시전 간격 다수결로
    const GI = window.JAM_GCD_IDS, GMAX = GI ? Math.max(...GI) : 0;
    const gcdSet = new Set([...vote].filter(([g, v]) => GI && g <= GMAX ? GI.has(g) : (!OGCD.has(g) && v[0] >= v[1] * 1.5)).map(([g]) => g));
    acts.forEach(a => { a.gcd = gcdSet.has(a.g) && !POT.test(nm(a.g)); });
    const gcds = acts.filter(a => a.gcd);
    const iv = []; for (let i = 1; i < gcds.length; i++) { const d = gcds[i].t - gcds[i - 1].t; if (d >= 1400 && d <= 3600) iv.push(d); }
    iv.sort((a, b) => a - b); const gcd = iv.length ? iv[Math.floor(iv.length * 0.3)] : 2500;
    // 칠 수 없는 구간(보스가 사라짐·무적 등)은 공백·전투 시간에서 뺌
    // 죽어 있던 시간(사망 → 다음 행동)도 칠 수 없는 구간처럼 뺌 · 쓰러지기 직전 공백(마지막 행동 → 사망, 최대 12초)도 뺌 — 사망 감점에 이미 들어감
    const deadIv = S.deaths.filter(d => d.id === id).map(d => { const nx = acts.find(a => a.t > d.t + 1000), pv = acts.filter(a => a.t < d.t).pop(), ps = pv ? Math.max(pv.end || pv.t, pv.t + gcd) : d.t; return { s: Math.max(d.t - 12000, Math.min(d.t, ps)), e: nx ? nx.t : dur }; }).concat((P.jail || []).map(tj => { const nx = acts.find(a => a.t > tj + 500); return { s: tj, e: Math.min(nx ? nx.t : dur, tj + 20000), jail: 1 }; }).filter(j => !S.deaths.some(d => d.id === id && d.t >= j.s && d.t <= j.e))).concat((() => { // 기절·빙결·석화·수면·공포·혼란: 아예 행동할 수 없는 시간은 GCD 계산에서 뺌 (마비는 가끔만 막혀서 그대로 셈)
      const dw = S.deaths.filter(d => d.id === id).map(d => { const nx = acts.find(a => a.t > d.t + 1000); return [d.t, nx ? nx.t : dur]; });
      const free = (s0, e0) => { let L = [[s0, e0]]; dw.forEach(([a, b]) => { L = L.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, Math.min(y, a)], [Math.max(x, b), y]].filter(q => q[1] - q[0] > 200)); }); return L; };
      // 실수로 판정된 공격·디버프 직후에 걸린 행동불능은 봐주지 않음 (석화·빙결처럼 내 실수로 걸리는 경우)
      let mt = []; try { mt = (mechEvents(S, id) || []).filter(m => m.t != null && (m.k === 'hit' || m.k === 'vuln' || (m.k === 'spl' && m.vmiss))).map(m => m.t); } catch (e) {}
      const own = s0 => mt.some(t => s0 >= t - 500 && s0 <= t + 1500);
      const out = [];
      entries(P.R && P.R.debuffs).filter(a => /^(기절|빙결|석화|수면|공포|혼란)$|Stun|Sleep|Petrif|Freez|Fear|Confus/i.test(a.name || '')).forEach(a => (a.bands || []).forEach(x => { if (own(x.startTime - t0)) return; free(Math.max(0, x.startTime - t0), Math.min(dur, x.endTime - t0)).forEach(([s0, e0]) => { if (!out.some(o => s0 < o.e && e0 > o.s)) out.push({ s: s0, e: e0, cc: 1 }); }); }));
      return out; })()), jailMs = deadIv.filter(d => d.jail).reduce((a, d) => a + d.e - d.s, 0), ccMs = deadIv.filter(d => d.cc).reduce((a, d) => a + d.e - d.s, 0), deadMs = deadIv.reduce((a, d) => a + d.e - d.s, 0);
    // 칠 수 없는 구간: 이 사람 분석 안에서만 고쳐 씀 (S 는 파티 전원이 같이 쓰는 값이라 바꾸면 분석 순서에 따라 남의 점수가 달라짐)
    let down = S.down || [], downMs = S.downMs || 0;
    const downIn = (a, b) => down.concat(deadIv).reduce((x, d) => x + Math.max(0, Math.min(b, d.e) - Math.max(a, d.s)), 0);
    let effDur = Math.max(1000, dur - downMs - deadMs);
    // 칠 수 없는 구간을 너무 많이 뺀 경우(GCD가 남은 시간보다 많음) → 이 사람은 빼지 않고 전체 시간으로
    // 행동불능(기절 등)으로 뺀 시간은 이 판단에 넣지 않음 → 몇 초 차이로 전체 시간 계산으로 뒤집히지 않게
    if (downMs && gcds.length * 2100 > effDur + ccMs) { effDur = Math.max(1000, dur - ccMs); down = []; downMs = 0; }
    // GCD 하나가 차지한 시간 = 글쿨과 시전 시간 중 긴 쪽 (부활 같은 긴 시전은 시전한 만큼 GCD를 쓴 것으로 셈)
    const occ = gcds.map((a, i) => { const o = Math.max(gcd, (a.end || a.t) - a.t); return i + 1 < gcds.length ? Math.min(o, Math.max(gcd, gcds[i + 1].t - a.t)) : o; });
    // 끊긴 부활 시전(마비·피하느라 끊김)도 부활하려고 쓴 시간이라 GCD를 쓴 것으로 셈 (다음 시전 시작까지, 최대 8초)
    // 마비·기절 중에 끊긴 시전도 내 잘못이 아니라서 같이 셈
    const para = entries(P.R && P.R.debuffs).filter(a => /마비|기절|Paraly|Stun/i.test(a.name || '')).flatMap(a => (a.bands || []).map(x => ({ s: x.startTime - t0, e: x.endTime - t0 })));
    const busy = interrupted.filter(x => RAISE.has(x.g) || para.some(d => x.t >= d.s - 300 && x.t <= d.e)).map(x => { const nb = ev.find(e => e.timestamp - t0 > x.t + 50 && (e.type === 'begincast' || e.type === 'cast')); return { s: x.t, e: x.t + Math.min(8000, x.lost, nb ? nb.timestamp - t0 - x.t : 8000) }; });
    const busyIn = (a, b) => busy.reduce((x, d) => x + Math.max(0, Math.min(b, d.e) - Math.max(a, d.s)), 0);
    const up = Math.min(1, (occ.reduce((x, o) => x + o, 0) + busy.reduce((x, d) => x + d.e - d.s, 0)) / effDur);
    const raise = gcds.filter(a => RAISE.has(a.g)).length, raiseX = interrupted.filter(x => RAISE.has(x.g)).length, paraX = busy.length - raiseX;
    const gaps = [];
    const gap = (t, d, extra) => { const real = d - downIn(t, t + d + gcd) - busyIn(t, t + d + gcd); if (real > 1500) gaps.push(Object.assign({ t, d: real }, extra)); };
    for (let i = 1; i < gcds.length; i++) { const d = gcds[i].t - gcds[i - 1].t; if (d > occ[i - 1] + 1500) gap(gcds[i - 1].t + occ[i - 1] - gcd, d - occ[i - 1]); }
    if (gcds.length && gcds[0].t > 5000) gap(0, gcds[0].t - 2000, { start: 1 });
    const lg = gcds.length - 1; if (gcds.length && dur - gcds[lg].t > occ[lg] + 2500) gap(gcds[lg].t + occ[lg] - gcd, dur - gcds[lg].t - occ[lg]);
    gaps.sort((a, b) => b.d - a.d);
    // 위빙: GCD 사이 능력 3개 이상 = GCD 밀림
    const weaves = []; for (let i = 0; i < gcds.length; i++) { const a = gcds[i].t, b = i + 1 < gcds.length ? gcds[i + 1].t : dur; const og = acts.filter(x => !x.gcd && x.t > a && x.t < b); if (og.length >= 3 || (og.length >= 2 && b - a > gcd + 600 && i + 1 < gcds.length)) weaves.push({ t: a, n: og.length, delay: b - a - gcd }); }
    const abc = { up, n: gcds.length, gcd, raise, raiseX, paraX, gaps, idle: gaps.reduce((s, x) => s + x.d, 0), downMs, down, effDur, jailMs, jailN: deadIv.filter(d => d.jail).length };
    // 3) 재사용 기술
    // 배운 기술(이 판 레벨 싱크에서 배우는 레벨 이하 · 상위 기술로 바뀐 것 제외)은 한 번도 안 썼어도 0번으로 셈
    //  레벨을 모르면 예전처럼 이 판에서 한 번이라도 쓴 기술만 (아직 못 배운 기술을 '안 썼다'고 하지 않게)
    const lvC = lvOf(S), LVT = window.JAM_ACT_LV || {}, known = g => { if (acts.some(a => a.g === g)) return true; const L = LVT[g]; if (!lvC || !L || L > lvC) return false;
      const up = CD_UP[g]; return !(up && LVT[up] && LVT[up] <= lvC); };
    const cds = (CD[job] || []).filter(([g]) => known(g)).map(([g, cd]) => {
      const uses = acts.filter(a => a.g === g); const first = uses.length ? uses[0].t : null;
      const max = Math.max(uses.length, Math.floor((effDur - Math.min(first == null ? 10000 : first, 15000)) / (cd * 1000)) + 1);
      let drift = 0; for (let k = 1; k < uses.length; k++) drift += Math.max(0, uses[k].t - uses[k - 1].t - cd * 1000);
      return { g, cd, uses: uses.length, max, first, drift, burst: BURST.has(g), times: uses.map(u => u.t) };
    });
    // 4) 시너지 맞추기: 내 2분 버스트 때 파티 시너지가 근처(±10초)에 있었나
    const others = S.raid.filter(r => r.src !== id);
    // 파티에 시너지 기술이 하나도 없으면(4인 토벌전 등) 맞출 대상이 없으니 이 항목은 빼고 계산
    const lvNow = lvOf(S);
    // 레벨 70 아래(옛 극·신생 레이드 등)는 2분 파티 시너지가 거의 없어서 시너지 맞추기는 안 봄
    // ✕ 는 파티 다수가 시너지를 몰아 쓴 구간(burstWins) 밖에서 썼을 때만 — 시너지를 쓰는 사람이 둘 이상일 때. 아니면 예전처럼 남의 시너지 ±10초
    const BW = burstWins(S), inW = t => BW.some(w => t >= w.s - 10000 && t <= w.e + 10000);
    const align = !others.length || (lvNow && lvNow < 70) ? [] : cds.filter(c => c.burst && c.cd >= 110).flatMap(c => c.times.map(t => ({ g: c.g, t, ok: BW.length ? inW(t) : others.some(r => Math.abs(r.t - t) <= 10000) })));
    // 5) 도트: 적에게 걸린 디버프 중 내가 쓴 기술과 이름이 같은 것
    const myNames = new Set(acts.map(a => nm(a.g)));
    // GCD 로 거는 도트만 '유지' 대상. 능력 기술 도트(파멸의 진·충격파 등 — 쿨이 지속시간보다 길어서 유지 불가)와
    // 적 약화(앙갚음·견제 — 전체 공격 직전에 쓰는 것)는 빼고, 그런 건 재사용 기술·경감 항목에서 봄
    const gcdNames = new Set(acts.filter(a => gcdSet.has(a.g)).map(a => nm(a.g)));
    const kindOf = g => (window.JAM_STATUS_KIND || {})[String(g >= 1e6 ? g - 1e6 : g)] || null;
    const dots = S.enemyAuras.filter(a => myNames.has(a.name) && gcdNames.has(a.name) && !['e', 'm', 'v'].includes(kindOf(a.guid || 0)) && a.up > 0.05 && !RAID.some(g => nm(g) === a.name));
    // 6) 힐
    const healAb = entries(P.R.healAb).map(e => ({ name: e.name, guid: e.guid, total: e.total || 0, over: e.overheal || 0, gcd: gcdSet.has(e.guid) }));
    const hTot = healAb.reduce((s, x) => s + x.total, 0), hOver = healAb.reduce((s, x) => s + x.over, 0);
    const heal = hTot + hOver > 0 ? { over: hOver / (hTot + hOver), gcdOver: (() => { const g = healAb.filter(x => x.gcd); const t = g.reduce((s, x) => s + x.total, 0), o = g.reduce((s, x) => s + x.over, 0); return t + o ? o / (t + o) : null; })(), rows: healAb } : null;
    // 7) 맞은 공격
    const party = new Map(S.takenAb.map(e => [e.name, e.hits]));
    const mine = entries(P.R.takenAb).map(e => ({ name: e.name, guid: e.guid, hits: e.hitCount || 0, total: e.total || 0, party: party.get(e.name) || 0 }));
    // 기술 성격표(mech-rules.js): 맞는 게 정상인 성격(전원·뭉치기·산개·대상 지정·한 명 노림)은 빼고, 판정(dc)이 있으면 그 기술에서 'miss'가 한 번이라도 있을 때만
    const M = window.JAM_MECH, z = zoneOf(S);
    const mechOk = (n, g) => { if (!M) return false;
      if (S.dc && S.dc.CL && S.dc.CL.some(c => c.v && c.n === n && c.v.has(id))) return !S.dc.CL.some(c => c.v && c.n === n && c.v.get(id) && c.v.get(id).v === 'miss');
      const k = M.nature(z, n, { g, sum: S.opt.replay }).k; return M.SHARE.has(k) || k === 'tgt' || k === 'single' || k === 'auto'; };
    // 기믹 실수: 피격 기록(dc)이 있으면 「사건」 단위(mechEvents · 과외와 같은 목록) · 없을 때만 예전 방식(기술별 맞은 횟수 합)
    const ME = mechEvents(S, id);
    let onlyMe, vulns;
    if (ME) {
      const sc = ME.filter(m => m.k !== 'carry'), G = new Map(), VG = new Map(), cut = S.wipeT != null ? S.wipeT : Infinity;
      sc.filter(m => m.k !== 'vuln').forEach(m => { const g = G.get(m.n) || G.set(m.n, { name: m.n, guid: m.g, hits: 0, total: 0, party: 0, ev: 1 }).get(m.n); g.hits++; g.total += m.amt || 0; });
      G.forEach(g => { g.party = Math.max(g.hits, (S.dc.CL || []).filter(c => c.n === g.name && c.t < cut).length); });
      sc.filter(m => m.k === 'vuln').forEach(m => { const g = VG.get(m.n) || VG.set(m.n, { name: m.n, guid: m.g, n: 0, ev: 1 }).get(m.n); g.n++; });
      onlyMe = [...G.values()].sort((a, b) => b.hits - a.hits); vulns = [...VG.values()];
    } else {
      onlyMe = mine.filter(e => e.hits > 0 && e.party > 0 && e.party <= e.hits + 1 && !/^(공격|attack)$/i.test(e.name) && !FORCED.test(e.name) && roleOf(job) !== 'T'
        && !mechOk(e.name, e.guid));
      vulns = entries(P.R.debuffs).filter(a => VULN.test(a.name || '')).map(a => ({ name: a.name, guid: a.guid, n: a.totalUses || 1 }));
    }
    const pots = acts.filter(a => POT.test(nm(a.g)));
    // 전멸한 판: 전멸을 시작한 첫 사망까지는 셈 · 그 뒤 연달아 쓰러진 건 「전멸 뒤 사망」(tail)으로 따로 (deathSplit)
    const dsp = S.dsp || deathSplit(S.deaths, S.players.length, S.fight && S.fight.kill);
    const deaths = dsp.counted.filter(d => d.id === id), tail = dsp.tail.filter(d => d.id === id);

    // ---- 체크리스트 ----
    const ck = [];
    const lvl = (v, g, w) => v >= g ? 'ok' : v >= w ? 'warn' : 'bad';
    ck.push({ k: 'abc', title: '항상 캐스팅하기', v: up, cls: lvl(up, 0.95, 0.88), desc: '항상 무언가를 하고 있어야 함. 재사용 대기가 돌아가는 동안 작은 실수를 하는 게 딜 사이클을 천천히 돌리는 것보다 나음.',
      items: [`GCD 적용 시간: ${pct(up, 2)} (GCD ${gcds.length}번 × 평균 ${(gcd / 1000).toFixed(2)}초)`, ...(abc.downMs ? [`칠 수 없던 구간 ${(abc.downMs / 1000).toFixed(1)}초는 빼고 계산 (${down.slice(0, 4).map(d => mmss(d.s) + '~' + mmss(d.e)).join(', ')})`] : []), `GCD가 비어 있던 시간: 약 ${(abc.idle / 1000).toFixed(1)}초`, ...gaps.slice(0, 4).map(x => `${mmss(x.t)} ${x.start ? '시작 직후' : '부터'} ${(x.d / 1000).toFixed(1)}초 공백`)] });
    if (cds.length) {
      const tot = cds.reduce((s, c) => s + c.uses, 0), mx = cds.reduce((s, c) => s + c.max, 0);
      ck.push({ k: 'cd', title: '기술을 아끼지 말고 사용하기', v: mx ? tot / mx : 1, cls: lvl(mx ? tot / mx : 1, 0.95, 0.8), desc: 'GCD가 밀리지 않는 선에서 재사용 기술을 최대한 자주 쓰기. 쿨이 돌아왔는데 안 쓰고 있으면 그만큼 사용 횟수를 잃음.',
        items: cds.map(c => `${iconTxt(S, c.g)}${esc(nm(c.g))}: ${c.uses} / ${c.max} (${pct(c.uses / c.max, 2)})`), html: 1 });
    }
    if (align.length) { const ok = align.filter(a => a.ok).length; ck.push({ k: 'al', title: '파티 시너지에 버스트 맞추기', v: ok / align.length, cls: lvl(ok / align.length, 0.9, 0.7), desc: '2분 버스트를 파티 시너지(전투 연도·연환계·점복 등)가 켜진 동안 쓰면 같은 기술로 더 큰 딜이 나옴.',
      items: align.map(a => `${mmss(a.t)} ${esc(nm(a.g))} — ${a.ok ? '시너지와 겹침' : '시너지 없이 사용'}`) }); }
    // 보스가 사라진(칠 수 없던) 시간은 빼고 계산 · 힐러는 힐 GCD 때문에 기준을 조금 낮춤
    dots.forEach(d => { const up = Math.min(1, d.up * dur / Math.max(1, effDur)), H = HEALER.test(job), g = H ? 0.85 : 0.92, w = H ? 0.7 : 0.85;
      ck.push({ k: 'dot', title: `「${d.name}」 유지하기`, v: up, cls: lvl(up, g, w), desc: '지속 피해는 끊기지 않게 유지해야 딜 손실이 없음. 너무 일찍 갱신해도 손해라서, 끝나기 직전에 갱신.' + (H ? ' 힐러는 힐 때문에 잠깐 끊기는 건 괜찮아서 기준을 85%로.' : ''), items: [`적용 시간: ${pct(up, 2)}${effDur < dur - 2000 ? ' (보스를 칠 수 없던 시간 뺌)' : ''}`] }); });
    if (heal && HEALER.test(job)) ck.push({ k: 'oh', title: '필요 이상으로 치유하지 않기 (오버힐)', v: 1 - heal.over, cls: lvl(1 - heal.over, 0.75, 0.6), desc: '필요 이상으로 치유하지 말 것. 불필요한 GCD 힐을 줄이고 그 시간에 공격 마법을 쓰면 파티 딜이 올라감.',
      items: [`전체 오버힐: ${pct(heal.over)}`, heal.gcdOver != null ? `GCD 힐 오버힐: ${pct(heal.gcdOver)}` : null, ...heal.rows.filter(r => r.total + r.over > 0).sort((a, b) => (b.over) - (a.over)).slice(0, 5).map(r => `${esc(r.name)}: 오버힐 ${pct(r.over / (r.total + r.over))}`)].filter(Boolean) });
    ck.push({ k: 'dead', title: '죽지 않기', v: deaths.length ? 0 : 1, cls: deaths.length ? 'bad' : 'ok', desc: '죽으면 그동안 딜·힐이 0이 되고, 부활과 쇠약 때문에 파티 전체가 손해. 전멸한 판은 전멸을 시작한 첫 사망까지 셈.', items: (deaths.length ? deaths.map(d => `${mmss(d.t)} 「${esc(d.by)}」`) : ['사망 없음']).concat(tail.map(d => `${mmss(d.t)} 「${esc(d.by)}」 — 전멸이 시작된 뒤라 안 셈`)) });
    const mist = mistOf({ onlyMe, vulns }); // 점수(scoreOf)·과외와 같은 수 (사건 단위)
    ck.push({ k: 'mech', title: '기믹 처리', v: mist ? Math.max(0, 1 - mist / 10) : 1, cls: mist === 0 ? 'ok' : mist <= 2 ? 'warn' : 'bad', desc: ME ? '기술 성격표로 「실수」로 판정된 피격(같은 공격 한 번 = 1번) · 남의 장판에 휘말림 · 기믹 실패 디버프 수. 전멸이 시작된 뒤는 안 셈.' : '파티에서 나만(또는 거의 나만) 맞은 공격과, 기믹 실패로 붙는 디버프 수.',
      items: [...onlyMe.map(x => `${esc(x.name)}: ${x.hits}번 ${x.ev ? '실수' : '맞음'} (${mtxt(x)})`), ...vulns.map(x => `${esc(x.name)}: ${x.n}번`)].concat(mist ? [] : ['혼자 맞은 공격·실수 디버프 없음']) });

    // ---- 제안 ----
    const sugg = [];
    const add = (sev, text, why, g) => sugg.push({ sev, text, why, g });
    deaths.forEach(d => add(3, `${mmss(d.t)}에 「${d.by}」로 사망함. 그 기믹에서 내 롤 위치를 공략 노트로 다시 확인하기.`, '사망 1번 = 그동안의 딜·힐 손실 + 쇠약'));
    interrupted.length && add(interrupted.length >= 3 ? 3 : 2, `시전을 중단해서 시전 기회를 ${interrupted.length}번 잃음. 위치를 미리 잡거나 즉시 시전 기술로 이동 구간을 메우기.`, `전체 약 ${(interrupted.reduce((s, x) => s + x.lost, 0) / 1000).toFixed(1)}초 · ${interrupted.slice(0, 4).map(x => mmss(x.t) + ' ' + nm(x.g)).join(', ')}`, interrupted[0].g);
    if (abc.idle > 5000) add(abc.idle > 15000 ? 3 : 2, `GCD가 끊긴 구간이 있음. 이동 중에도 쓸 수 있는 기술로 GCD를 이어 가기.`, `가장 긴 공백: ${gaps.slice(0, 3).map(x => `${mmss(x.t)} ${(x.d / 1000).toFixed(1)}초`).join(', ')} (칠 수 없는 구간은 이미 뺐음)`);
    cds.forEach(c => {
      const miss = c.max - c.uses;
      if (miss > 0) add(miss >= 2 || c.burst ? 3 : 2, `「${nm(c.g)}」${JO(nm(c.g), '을')} 최대한 자주 사용하기.`, `총 사용 가능 횟수 ${c.max}번 중 ${miss}번 놓침${c.drift > 8000 ? ` · 쿨이 돌아온 뒤 평균 ${Math.round(c.drift / 1000 / Math.max(1, c.uses - 1))}초씩 늦게 누름` : ''}`, c.g);
      if (c.burst && c.first != null && c.first > 15000) add(1, `첫 「${nm(c.g)}」${JO(nm(c.g), '을')} ${mmss(c.first)}에 사용함. 보통 시작 후 2~3번째 GCD에 파티 시너지와 같이.`, '첫 버스트가 늦으면 이후 2분 주기도 같이 밀림', c.g);
    });
    weaves.length && add(weaves.length >= 4 ? 2 : 1, `GCD 사이에 능력 기술을 너무 많이 끼워 넣지 않기.`, `GCD가 밀렸을 가능성이 있는 구간 ${weaves.length}번 · ${weaves.slice(0, 4).map(w => `${mmss(w.t)} (${w.n}개)`).join(', ')}`);
    align.filter(a => !a.ok).length && add(2, `2분 버스트를 파티 시너지에 맞추기.`, `시너지 없이 쓴 버스트 ${align.filter(a => !a.ok).length}번: ${align.filter(a => !a.ok).slice(0, 4).map(a => mmss(a.t)).join(', ')}`);
    dots.filter(d => d.up < 0.9).forEach(d => add(2, `「${d.name}」 유지율을 올리기.`, `적용 시간 ${pct(d.up)}`));
    onlyMe.slice(0, 5).forEach(x => add(2, `「${x.name}」 피하기.`, x.ev ? `${x.hits}번 실수 · ${mtxt(x)}` : `${x.hits}번 맞음 · 파티 전체 ${x.party}번 → 나만 맞은 공격`, x.guid));
    vulns.forEach(x => add(2, `「${x.name}」${JO(x.name, '이')} ${x.n}번 붙음. 원인 기믹 찾기.`, '기믹 실패 때 붙는 디버프', x.guid));
    if (heal && HEALER.test(job) && heal.over > 0.4) add(heal.over > 0.55 ? 2 : 1, (/^(WHM|WhiteMage)$/.test(job) && lvOf(S) && lvOf(S) < 60) ? 'HP가 충분하면 힐 대신 공격 · 힐은 꼭 필요할 때만 (이 레벨 백마는 능력 힐이 쾌유뿐).' : 'GCD 힐을 줄이고 능력(무료) 힐·보호막을 먼저 쓰기.', `오버힐 ${pct(heal.over)}`);
    if (!pots.length && dur > 180000 && !HEALER.test(job) && roleOf(job) !== 'L') add(1, '탕약을 쓰지 않음. 첫 버스트와 6분 버스트에 맞춰 쓰기.', '연습 트라이라면 무시해도 됨');
    if (up < 0.9) add(up < 0.8 ? 3 : 2, '항상 무언가를 시전하기.', `GCD 적용 시간 ${pct(up)}`);
    // 직업별 딜사이클 (job-rules.js)
    let jr = null;
    try {
      const B = P.R && P.R.buffs ? new Map() : null;
      if (B) entries(P.R.buffs).forEach(a => { const sid = (a.guid || 0) >= 1e6 ? a.guid - 1e6 : (a.guid || 0); const arr = (a.bands || []).map(x => ({ s: x.startTime - t0, e: x.endTime - t0 })); if (arr.length) B.set(sid, (B.get(sid) || []).concat(arr)); });
      const E = new Map(); (S.enemyAuras || []).forEach(a => { const sid = (a.guid || 0) >= 1e6 ? a.guid - 1e6 : (a.guid || 0); const arr = (a.bands || []).map(x => ({ s: x.startTime - t0, e: x.endTime - t0 })); if (arr.length) E.set(sid, (E.get(sid) || []).concat(arr)); });
      if (window.JamJobRules) jr = window.JamJobRules.run({ lv: lvOf(S), raid: (S.raid || []).filter(r => RBUF[r.id]).map(r => ({ t: r.t, d: RBUF[r.id][1] * 1000 })), job, acts, nm, gcd, dur, effDur, down, buffs: B, enemy: E.size ? E : null, heal: heal ? heal.rows.map(r => Object.assign({}, r, { gcd: window.JAM_GCD_IDS ? window.JAM_GCD_IDS.has(r.guid) : r.gcd })) : null });
    } catch (e) { S.diag.jobErr = e.message; }
    // 방향 판정 (ACT 위치 기록이 있을 때): 측면·후방 기술을 보스 기준 맞는 방향에서 썼나. 진북(1250) 켜져 있으면 성공
    const POSI = { 66: 'r', 56: 'f', 36947: 'f', 88: 'r', 25772: 'r', 3556: 'r', 3554: 'f', 2255: 'r', 3563: 'f', 2258: 'r', 7481: 'r', 7482: 'f', 24382: 'f', 24383: 'r', 36970: 'f', 36971: 'r', 34610: 'f', 34611: 'f', 34612: 'r', 34613: 'r', 34621: 'f', 34622: 'r' };
    let posi = null;
    try {
      const RP = S.opt.replay, me = RP && RP._num2act && RP._num2act[id], bo = RP && RP._bossAct, pos = RP && RP.pos;
      const used = acts.filter(a => POSI[a.g]);
      // 새 기록: 로그의 추가 위력 값으로 정확히 (review-pos.js) → 「측후방」 항목으로 따로 점수에 들어감. 옛 기록만 아래처럼 자리로 어림
      const raw = me && window.JamPos && (RP.players || []).find(q => String(q.id) === String(me)), bfOf = f => (P.R.buffs ? entries(P.R.buffs) : []).filter(f).flatMap(a => (a.bands || []).map(x => [x.startTime - t0, x.endTime - t0]));
      if (raw && raw.ps && raw.ps.length) {
        posi = window.JamPos.exact({ raw, rp: RP, lv: lvOf(S), tn: bfOf(a => ((a.guid || 0) % 1e6) === 1250), enh: n => bfOf(a => a.name === n), dc: S.dc && !S.dc.err ? S.dc : null, zone: zoneOf(S), acts });
        if (posi && !posi.none) {
          const v = posi.v, bad = posi.bad, SN = { r: '후방', f: '측면', front: '정면' };
          ck.push({ k: 'posi', job: 1, title: '측후방 맞추기', v, cls: lvl(v, 0.9, 0.75), desc: '측면·후방 기술은 보스의 그 방향에서 써야 추가 위력이 붙음. 못 돌 때는 진북을 먼저 켜기. 로그에 찍힌 추가 위력 값으로 판정함.',
            items: [`${posi.n}번 중 ${posi.n - bad.length}번 성공`, ...bad.slice(0, 6).map(r => `${mmss(r.a.t)} ${nm(r.a.g)} — ${SN[r.need]} 기술${r.side && r.side !== r.need ? `인데 ${SN[r.side]}에서 씀` : ' 방향을 놓침'}`)] });
          if (bad.length) sugg.push({ sev: bad.length >= 4 ? 3 : 2, text: `측후방 ${bad.length}번 놓침. 보스 옆이나 뒤로 미리 움직이거나 진북을 쓰기.`, why: bad.slice(0, 4).map(r => `${mmss(r.a.t)} ${nm(r.a.g)}`).join(', '), g: bad[0].a.g });
        }
      } else if (me && bo && pos && pos[me] && pos[bo] && used.length) {
        const smp = (arr, t) => { const s0 = t / 1000; let b = null; for (const x of arr) { if (x[0] > s0 + 0.5) break; b = x; } return b; };
        const tn = (P.R.buffs ? entries(P.R.buffs) : []).filter(a => ((a.guid || 0) % 1e6) === 1250).flatMap(a => (a.bands || []).map(x => [x.startTime - t0, x.endTime - t0]));
        const rows = used.map(a => { const p = smp(pos[me], a.t), b = smp(pos[bo], a.t); if (!p || !b) return null;
          const vx = p[1] - b[1], vy = p[2] - b[2], L = Math.hypot(vx, vy) || 1, fx = Math.sin(b[3] || 0), fy = Math.cos(b[3] || 0), ang = Math.acos(Math.max(-1, Math.min(1, (vx * fx + vy * fy) / L))) * 180 / Math.PI;
          const side = ang > 135 ? 'r' : ang > 45 ? 'f' : 'front', need = POSI[a.g], tnOn = tn.some(x => a.t >= x[0] - 300 && a.t <= x[1] + 300);
          const sa = Math.atan2(vx, vy) - (b[3] || 0);
          return { a, ok: tnOn || side === need, side, need, tnOn, sp: { a: sa, d: L, side, q: ang } }; }).filter(Boolean);
        if (rows.length >= 3) {
          const bad = rows.filter(r => !r.ok), v = 1 - bad.length / rows.length, SN = { r: '후방', f: '측면', front: '정면' };
          posi = { v, n: rows.length, bad, rows };
          ck.push({ k: 'posi', job: 1, title: '방향 맞추기 (측면·후방)', v, cls: lvl(v, 0.9, 0.75), desc: '측면·후방 기술은 보스의 그 방향에서 써야 추가 위력이 붙음. 못 맞출 때는 진북을 쓰기. 위치 기록(1초 간격)으로 판정해서 경계에 서 있으면 조금 틀릴 수 있음.',
            items: [`${rows.length}번 중 ${rows.length - bad.length}번 성공`, ...bad.slice(0, 6).map(r => `${mmss(r.a.t)} ${nm(r.a.g)} — ${SN[r.need]} 기술인데 ${SN[r.side]}에서 씀`)] });
          if (bad.length) sugg.push({ sev: bad.length >= 4 ? 3 : 2, text: `방향 기술 ${bad.length}번 실패. 보스 측면·후방 자리를 미리 잡거나 진북을 쓰기.`, why: bad.slice(0, 4).map(r => `${mmss(r.a.t)} ${nm(r.a.g)}`).join(', '), g: bad[0].a.g });
        }
      }
    } catch (e) { S.diag.posiErr = e.message; }
    if (jr) { jr.ck.forEach(c => ck.push(Object.assign({ job: 1 }, c))); jr.sugg.forEach(x => sugg.push(x)); if (posi && posi.exact) { const c = ck.find(x => x.k === 'posi'); if (c) c.solo = 1; } else if (posi && !posi.none) jr.v = (jr.v * jr.ck.length + posi.v) / (jr.ck.length + 1); }
    // 딜 손해 추정: GCD 공백 · 놓친 재사용 기술 · 사망
    const loss = (() => {
      const ab = entries(P.R && P.R.dmgAb), tot = ab.reduce((x, y) => x + (y.total || 0), 0); if (!tot) return null;
      const gd = ab.filter(x => gcdSet.has(x.guid)).reduce((x, y) => x + (y.total || 0), 0), ng = acts.filter(a => a.gcd).length;
      const perG = ng ? (gd || tot * 0.7) / ng : 0, rows = [];
      if (abc.idle > 0 && perG) rows.push(['GCD 공백', abc.idle / gcd * perG, `약 ${(abc.idle / 1000).toFixed(0)}초 = GCD ${Math.round(abc.idle / gcd)}번 × 1번 평균 ${Math.round(perG).toLocaleString('ko-KR')}`]);
      cds.forEach(c => { const miss = c.max - c.uses; if (miss <= 0) return; const d = ab.find(x => x.guid === c.g), per = d && c.uses ? d.total / c.uses : 0; if (per) rows.push([`「${nm(c.g)}」 놓침`, miss * per, `${miss}번 × 1번 평균 ${Math.round(per).toLocaleString('ko-KR')}`]); });
      deaths.forEach(d => { const end = S.wipeT != null ? Math.min(S.wipeT, dur) : dur, dead = Math.max(0, end - d.t - 10000); if (dead > 0) rows.push([`${mmss(d.t)} 사망`, dead / 1000 * tot / Math.max(1, (effDur - dead) / 1000), `쓰러져 있던 약 ${Math.round(dead / 1000)}초(부활 10초 빼고) × 평소 DPS`]); });
      rows.sort((a, b) => b[1] - a[1]);
      return rows.length ? { rows, total: rows.reduce((x, y) => x + y[1], 0), tot } : null;
    })();
    sugg.sort((a, b) => b.sev - a.sev);
    // 탱커: 큰 탱버를 생존기 켜고 받은 비율 · 힐러: 파티 지원(회복 여유가 있었는데 쓰러진 파티원 → −10 · 회복 대상 배분 → −5, 전멸 뒤 사망은 안 셈)
    const dcx = S.dc && !S.dc.err ? S.dc : null, me = (S.players.find(p => p.id === id) || {}).name;
    const tbL = dcx && roleOf(job) === 'T' ? (dcx.big || []).filter(b => b.tankMit && b.tankMit.some(x => x.who === me)) : [];
    const tbm = tbL.length ? { n: tbL.length, ok: tbL.filter(b => b.tankMit.find(x => x.who === me).on.length).length, miss: tbL.filter(b => !b.tankMit.find(x => x.who === me).on.length).map(b => ({ t: b.t, n: b.n })) } : null;
    let sup = null;
    if (dcx && dcx.HJ && roleOf(job) === 'H') { const cnt = new Set(dsp.counted.map(d => d.id + '@' + d.t)), ev = [];
      (dcx.D || []).forEach(x => (x.ded || []).forEach(q => { if (q.id === id && cnt.has(x.d.id + '@' + x.d.t)) ev.push({ pts: q.pts, t: x.d.t, who: x.name, cat: x.cat, why: x.why }); }));
      sup = { v: Math.max(0, 100 + ev.reduce((a, e) => a + e.pts, 0)), ev }; }
    const A = { loss, posi, jr, abc, cds, align, dots, heal, onlyMe, vulns, mist, mech: ME, deaths, tail, interrupted, weaves, pots, ck, sugg, acts, gcdSet, mine, tbm, sup };
    A.mc = mechScore(S, A, id); A.mist = A.mc.n;
    return A;
  }
  const iconTxt = (S, g) => icon(S, g) ? icon(S, g).replace('<img', '<img style="width:18px;height:18px;border-radius:4px;vertical-align:-4px;margin-right:4px"') : '';

  const sgHtml = S => x => `<div class="sg"><div class="im">${x.g ? icon(S, x.g) || '!' : '!'}</div><div><p>${esc(x.text)}</p><span class="sev s${x.sev}">${['', '참고', '개선이 요구됨', '↑ 중요도: 높음'][x.sev]}</span><span class="why">${esc(x.why || '')}</span></div></div>`;
  function vAn(S) {
    const A = S.A; if (!A) return '<p class="empty">분석할 시전 기록이 없음.</p>';
    return `<section><h3>체크리스트 <small>${esc(tname(S))} · ${esc(jobKo(tjob(S)))}</small></h3>
      ${A.ck.map(c => `<details class="ck ${c.cls}" ${c.cls !== 'ok' ? 'open' : ''}><summary><span class="ic">${c.cls === 'ok' ? '✓' : '✕'}</span><span>${esc(c.title)}</span><span class="v">${pct(c.v)}</span>${bar(c.v, 1)}</summary>
        <div class="bd"><p>${esc(c.desc)}</p><ul>${c.items.map(i => `<li>${c.html ? i : esc(i)}</li>`).join('')}</ul></div></details>`).join('')}</section>
      <section><h3>제안 <small>중요한 것부터</small></h3>${A.sugg.length ? A.sugg.map(sgHtml(S)).join('') : '<p class="empty">제안 없음 — 잘했음.</p>'}</section>
      <p class="meta">GCD 여부는 한섭 게임 데이터 기준. 보스가 사라지는 구간은 빼고 계산. 직업별 딜사이클(콤보·버스트 구간·핵심 버프·이어 써야 하는 기술)은 위 체크리스트에 같이 나옴. 게이지(검기·마나 등) 낭비는 ACT 로그에 다른 사람 게이지가 안 남아서 아직 못 봄.</p>`;
  }

  /* ---------- 딜량 ---------- */
  function vDmg(S, po) {
    const rows = S.dmgRows.slice().sort((a, b) => b.total - a.total), tot = rows.reduce((s, r) => s + r.total, 0), max = Math.max(1, ...rows.map(r => r.total));
    const ab = S.P ? entries(S.P.R.dmgAb).slice().sort((a, b) => b.total - a.total) : [], abT = ab.reduce((s, x) => s + (x.total || 0), 0), abM = Math.max(1, ...ab.map(x => x.total || 0));
    return `<section><h3>파티 딜량${allSc(S) ? ' <small>행을 누르면 그 사람으로 분석</small>' : ''}</h3><table><tr><th>이름</th><th>비율</th><th class="n">총 피해</th><th class="n">DPS</th><th class="n">rDPS</th><th class="n">순위</th><th class="n">활동 시간</th></tr>
      ${rows.map(r => { const rk = S.rank.get(lc(r.name)); return `<tr class="click${r.id === S.target ? ' me' : ''}" data-pp="${r.id}"><td>${jobTag(r.job)}${esc(r.name)}</td><td style="width:28%">${bar(r.total, max, ROLE_C[roleOf(r.job)])}</td><td class="n">${num(r.total)} <span class="meta">${pct(r.total / tot)}</span></td><td class="n">${num(r.dps)}</td><td class="n">${rk ? num(rk.amount) : '-'}</td><td class="n">${rk && rk.pct != null ? Math.round(rk.pct) + '%' : '-'}</td><td class="n">${pct(r.active)}</td></tr>`; }).join('')}</table></section>
      ${(() => { const C = contrib(S); if (!C) return ''; const eff = S.A ? S.A.abc.effDur / 1000 : S.dur / 1000, mx = Math.max(1, ...C.map(x => x.r.total - x.rc + x.g)); return `<section><h3>시너지 기여 (추정) <small>준 딜 = 내 시너지로 남들이 더 낸 몫 · 받은 딜 = 남의 시너지 덕에 내가 더 낸 몫 · 조정 DPS = 받은 건 빼고 준 건 더한 것(FFLogs rDPS 비슷)</small></h3><table><tr><th>이름</th><th></th><th class="n">준 딜</th><th class="n">받은 딜</th><th class="n">조정 DPS</th></tr>
        ${C.slice().sort((a, b) => (b.r.total - b.rc + b.g) - (a.r.total - a.rc + a.g)).map(x => `<tr class="click${x.r.id === S.target ? ' me' : ''}" data-pp="${x.r.id}"><td>${jobTag(x.r.job)}${esc(x.r.name)}</td><td style="width:26%">${bar(x.r.total - x.rc + x.g, mx, ROLE_C[roleOf(x.r.job)])}</td><td class="n">${x.g ? num(x.g) : '-'}</td><td class="n">${x.rc ? num(x.rc) : '-'}</td><td class="n"><b>${num((x.r.total - x.rc + x.g) / eff)}</b></td></tr>`).join('')}</table></section>`; })()}
      ${po ? '' : `<section><h3>기술별 딜 <small>${esc(tname(S))}</small></h3>${ab.length ? `<table><tr><th>기술</th><th>비율</th><th class="n">총 피해</th><th class="n">횟수</th><th class="n">1회 평균</th><th class="n">극대</th><th class="n">직격</th></tr>
      ${ab.map(x => `<tr><td><span class="ab">${icon(S, x.guid, x.abilityIcon)}${esc(x.name)}</span></td><td style="width:24%">${bar(x.total, abM)}</td><td class="n">${num(x.total)} <span class="meta">${pct(x.total / abT)}</span></td><td class="n">${num(x.hitCount)}</td><td class="n">${num(x.hitCount ? x.total / x.hitCount : null)}</td><td class="n">${x.critHitCount != null && x.hitCount ? pct(x.critHitCount / x.hitCount, 0) : '-'}</td><td class="n">${x.directHitCount != null && x.hitCount ? pct(x.directHitCount / x.hitCount, 0) : '-'}</td></tr>`).join('')}</table>` : '<p class="empty">기록 없음</p>'}</section>`}`;
  }
  /* ---------- 시너지 기여 (rDPS 비슷한 추정) ----------
   * 파티 시너지(전투 연도·점복 등)가 켜진 동안 다른 사람이 낸 딜 중 시너지 몫을 시너지를 건 사람에게 돌려줌 */
  const RBUF = { 16552: [.06, 20], 7396: [.05, 20], 3557: [.05, 20], 7520: [.05, 20], 24405: [.03, 20], 25801: [.05, 20], 16004: [.05, 20], 118: [.05, 20], 25785: [.06, 20], 7436: [.05, 20], 2248: [.05, 20], 36957: [.05, 20], 34675: [.05, 20], 2258: [.05, 15] };
  function contrib(S) {
    if (!S.pg || !S.pg.length || !S.raid || !S.raid.length) return null;
    const byName = new Map(S.players.map(p => [p.name, p]));
    const SER = S.pg.map(x => ({ p: byName.get(x.name), pts: points(S, x).sort((a, b) => a.t - b.t) })).filter(x => x.p && x.pts.length);
    if (!SER.length) return null;
    const dmgIn = (x, a, b) => x.pts.reduce((s, q) => s + (q.t >= a && q.t < b ? q.v : 0), 0) * ((x.pts.length > 1 ? (x.pts[x.pts.length - 1].t - x.pts[0].t) / (x.pts.length - 1) : 1000) / 1000);
    const G = new Map(), Rv = new Map();
    S.raid.forEach(r => { const b = RBUF[r.id]; if (!b) return; SER.forEach(x => { if (x.p.id === r.src) return; const d = dmgIn(x, r.t, r.t + b[1] * 1000), c = d * b[0] / (1 + b[0]); G.set(r.src, (G.get(r.src) || 0) + c); Rv.set(x.p.id, (Rv.get(x.p.id) || 0) + c); }); });
    if (!G.size) return null;
    return S.dmgRows.map(r => ({ r, g: G.get(r.id) || 0, rc: Rv.get(r.id) || 0 }));
  }
  /* ---------- 치유량 ---------- */
  function vHeal(S, po) {
    const rows = S.healRows.slice().sort((a, b) => b.total - a.total), max = Math.max(1, ...rows.map(r => r.total));
    const ab = S.P ? entries(S.P.R.healAb).slice().sort((a, b) => b.total - a.total) : [], abM = Math.max(1, ...ab.map(x => (x.total || 0) + (x.overheal || 0)));
    return `<section><h3>파티 치유량</h3><table><tr><th>이름</th><th>치유 / 오버힐</th><th class="n">총 치유</th><th class="n">HPS</th><th class="n">오버힐</th></tr>
      ${rows.map(r => `<tr class="click${r.id === S.target ? ' me' : ''}" data-pp="${r.id}"><td>${jobTag(r.job)}${esc(r.name)}</td><td style="width:30%"><div class="bar"><u style="width:${(r.total / max * 100).toFixed(1)}%;background:#2e9e55"></u></div></td><td class="n">${num(r.total)}</td><td class="n">${num(r.hps)}</td><td class="n">${pct(r.over / (r.over + r.total || 1))}</td></tr>`).join('')}</table></section>
      ${po ? '' : `<section><h3>기술별 치유 <small>${esc(tname(S))}</small></h3>${ab.length ? `<table><tr><th>기술</th><th>치유(초록) · 오버힐(회색)</th><th class="n">치유</th><th class="n">오버힐</th><th class="n">횟수</th></tr>
      ${ab.map(x => { const o = x.overheal || 0, t = x.total || 0; return `<tr><td><span class="ab">${icon(S, x.guid, x.abilityIcon)}${esc(x.name)}</span></td><td style="width:30%"><div class="bar"><u style="width:${(t / abM * 100).toFixed(1)}%;background:#2e9e55"></u><u style="left:${(t / abM * 100).toFixed(1)}%;width:${(o / abM * 100).toFixed(1)}%;background:#b9b6c3;border-radius:0 5px 5px 0"></u></div></td><td class="n">${num(t)}</td><td class="n">${pct(o / (o + t || 1))}</td><td class="n">${num(x.hitCount)}</td></tr>`; }).join('')}</table>` : '<p class="empty">치유 기록 없음</p>'}</section>`}`;
  }
  /* ---------- 받은 피해 ---------- */
  function vTaken(S, po) {
    const ab = S.takenAb.slice().sort((a, b) => b.total - a.total), m = Math.max(1, ...ab.map(x => x.total));
    const by = S.takenBy.slice().sort((a, b) => b.total - a.total), mb = Math.max(1, ...by.map(x => x.total));
    const mine = S.A ? new Map(S.A.mine.map(x => [x.name, x])) : new Map(), only = new Set(S.A ? S.A.onlyMe.map(x => x.name) : []);
    return `<div class="two"><section><h3>기술별 <small>파티 전체 · 빨간 줄 = ${esc(tname(S))}만 맞은 공격</small></h3><table><tr><th>기술</th><th>비율</th><th class="n">총 피해</th><th class="n">파티 맞은 횟수</th><th class="n">${esc(tname(S))}</th></tr>
      ${ab.map(x => `<tr ${only.has(x.name) ? 'style="box-shadow:inset 3px 0 0 #d6113f"' : ''}><td><span class="ab">${icon(S, x.guid, x.icon)}${esc(x.name)}</span></td><td style="width:22%">${bar(x.total, m, '#d24545')}</td><td class="n">${num(x.total)}</td><td class="n">${x.hits}</td><td class="n">${mine.has(x.name) ? mine.get(x.name).hits : 0}</td></tr>`).join('')}</table></section>
      <section><h3>사람별</h3><table>${by.map(r => `<tr class="click${r.id === S.target ? ' me' : ''}" data-pp="${r.id}"><td>${jobTag(r.job)}${esc(r.name)}</td><td style="width:45%">${bar(r.total, mb, ROLE_C[roleOf(r.job)])}</td><td class="n">${num(r.total)}</td></tr>`).join('')}</table></section></div>`;
  }
  /* ---------- 사망 ---------- */
  /* ================= 사망·전멸 원인 · 큰 공격과 경감 =================
   * 파티 전원이 맞은 공격(피해 받음 이벤트) + 걸려 있던 효과(경감·보호막·실수 디버프) + 적에게 건 약화(앙갚음 등)로
   * 사망마다 원인을 하나로 정하고, 전멸까지의 연쇄와 큰 공격마다 켜 둔 경감을 보여 줌.
   * 상태 종류는 한섭 게임 데이터 설명으로 고름(mit-ids.js): m 경감 · s 보호막 · e 적 약화 · v 받는 피해 증가 · doom 선고 */
  const Q_DTE = `query($c:String,$f:[Int],$st:Float,$et:Float){reportData{report(code:$c){events(fightIDs:$f,startTime:$st,endTime:$et,dataType:DamageTaken,hostilityType:Friendlies,limit:10000){data nextPageTimestamp}}}}`;
  const Q_BUF = `query($c:String,$f:[Int],$st:Float,$et:Float){reportData{report(code:$c){events(fightIDs:$f,startTime:$st,endTime:$et,dataType:Buffs,hostilityType:Friendlies,limit:10000){data nextPageTimestamp}}}}`;
  const Q_DBF = `query($c:String,$f:[Int],$st:Float,$et:Float){reportData{report(code:$c){events(fightIDs:$f,startTime:$st,endTime:$et,dataType:Debuffs,hostilityType:Friendlies,limit:10000){data nextPageTimestamp}}}}`;
  const KIND = id => (window.JAM_STATUS_KIND || {})[String(id >= 1e6 ? id - 1e6 : id)] || null;
  async function pages(S, Q) {
    let out = [], st = S.t0;
    for (let k = 0; k < 12 && st != null; k++) {
      const q = (await S.opt.gql(Q, { c: S.code, f: [S.fid], st, et: S.t0 + S.dur })).reportData.report.events;
      out = out.concat(Array.isArray(q.data) ? q.data : []); st = q.nextPageTimestamp || null;
    }
    return out;
  }
  // 같은 판에서 여러 곳이 동시에 불러도 한 번만 읽고, 늦게 부른 쪽도 다 읽을 때까지 기다림 (점수가 피격 기록 없이 먼저 계산되지 않게)
  function loadDC(S) {
    if (S.dc) return Promise.resolve();
    if (!S.dcP) S.dcP = loadDC0(S).finally(() => { S.dcP = null; });
    return S.dcP;
  }
  async function loadDC0(S) {
    S.dcBusy = 1;
    try {
      const [dt, bf, db] = await Promise.all([pages(S, Q_DTE), pages(S, Q_BUF).catch(() => []), pages(S, Q_DBF).catch(() => [])]);
      const pids = new Set(S.players.map(p => p.id)), job = new Map(S.players.map(p => [p.id, p.job]));
      const H = dt.filter(e => e.type === 'damage' && pids.has(e.targetID != null ? e.targetID : e.target && e.target.id)).map(e => ({ t: e.timestamp - S.t0, tid: e.targetID != null ? e.targetID : e.target.id, g: abOf(e), amt: e.amount || 0, abs: e.absorbed || 0, over: e.overkill || 0, hpA: e.hitPoints != null ? e.hitPoints : null, hpB: e.hpBefore != null ? e.hpBefore : null }));
      // 펫 힐·버프(요정의 「빛의 치유」 등)가 피해 0으로 기록되는 경우 → 이 판에서 한 번도 피해를 안 준 기술은 '맞은 것'에서 뺌 (사망 원인·기믹 피격이 엉뚱하게 잡히던 원인)
      { const dmgG = new Set(); H.forEach(h => { if (h.amt > 0 || h.abs > 0) dmgG.add(h.g); }); for (let i = H.length - 1; i >= 0; i--) if (!dmgG.has(H[i].g)) H.splice(i, 1); }
      // 효과 구간: 대상별 [상태, 종류, 이름, 시작, 끝]
      const AU = new Map(), open = new Map();
      bf.concat(db).sort((a, b) => a.timestamp - b.timestamp).forEach(e => {
        const tid = e.targetID != null ? e.targetID : e.target && e.target.id; if (!pids.has(tid)) return;
        const g = abOf(e), k = KIND(g); if (!k) return;
        const key = tid + '|' + g, t = e.timestamp - S.t0;
        if (/^apply/.test(e.type) || /^refresh/.test(e.type)) { if (!open.has(key)) open.set(key, { tid, g, k, n: e.name || abName(S, g), s: t, src: e.sourceID != null ? e.sourceID : e.source && e.source.id }); }
        else if (/^remove/.test(e.type) && !/stack/.test(e.type)) { const o = open.get(key); if (o) { open.delete(key); (AU.get(tid) || AU.set(tid, []).get(tid)).push(Object.assign(o, { e: t })); } }
      });
      open.forEach(o => (AU.get(o.tid) || AU.set(o.tid, []).get(o.tid)).push(Object.assign(o, { e: S.dur })));
      const EN = (S.enemyAuras || []).filter(a => KIND(a.guid) === 'e').map(a => ({ n: a.name, b: (a.bands || []).map(x => [x.startTime - S.t0, x.endTime - S.t0]) }));
      const on = (tid, t, kinds) => (AU.get(tid) || []).filter(a => kinds.includes(a.k) && t >= a.s - 250 && t <= a.e + 250);
      // 외생기: 남에게 걸어 준 단일 경감·보호막 (같은 기술이 1초 안에 3명 이상에게 걸리면 파티 경감이라 뺌)
      const ALL = [...AU.values()].flat(), isExt = a => (a.k === 'm' || a.k === 's') && a.src != null && a.src !== a.tid && pids.has(a.src) && ALL.filter(b => b.g === a.g && b.src === a.src && Math.abs(b.s - a.s) <= 1000).length < 3;
      const EXT = new Map(); ALL.forEach(a => { if (isExt(a)) { const q = EXT.get(a.src) || EXT.set(a.src, { n: 0, sk: {} }).get(a.src); q.n++; q.sk[a.n] = (q.sk[a.n] || 0) + 1; } });
      // 팀 기여: 직업마다 이 레벨에서 쓸 수 있던 팀 경감기를 쓸 수 있던 횟수 중 몇 번 썼나 (+ 기록에서 남에게 걸린 게 보인 기술)
      const TMU = new Map(); try {
        const rp = S.opt.replay || {}, n2a = rp._num2act || {}, raw = id => (rp.players || []).find(q => String(q.id) === String(n2a[id] != null ? n2a[id] : id)), RC = window.JAM_RECAST || {}, LVc = lvOf(S) || 100;
        const seen = new Map(); ALL.forEach(a => { if ((a.k === 'm' || a.k === 's') && a.src != null && a.src !== a.tid && pids.has(a.src)) { const L = seen.get(a.src) || seen.set(a.src, new Set()).get(a.src); L.add(a.n); } });
        S.players.forEach(p => { const q = raw(p.id); if (!q) return; const r = roleOf(p.job), base = [...(TEAM_MIT[p.job] || []), ...(r === 'T' ? TEAM_ROLE.T : MELEE.test(p.job) ? TEAM_ROLE.M : CASTER.test(p.job) ? TEAM_ROLE.C : [])].filter(x => x[2] <= LVc);
          const ids = new Map(base.map(x => [+x[0], x[1]])), C = (q.casts || []).filter(c => c[3] !== 'b'), mine = seen.get(p.id) || new Set();
          C.forEach(c => { if (!ids.has(+c[1]) && mine.has(c[2]) && RC[c[1]]) ids.set(+c[1], RC[c[1]][0]); });
          if (!ids.size) return; const d0 = S.deaths.filter(d => d.id === p.id).map(d => d.t)[0], end = Math.max(1, d0 != null ? d0 : S.dur);
          let use = 0, can = 0; const sk = {}; ids.forEach((rc, id) => { const n = C.filter(c => +c[1] === id && c[0] <= end); const poss = 1 + Math.floor(end / 1000 / rc); use += Math.min(n.length, poss); can += poss; if (n.length) sk[n[0][2]] = n.length; });
          TMU.set(p.id, { use, can, sk: Object.entries(sk).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2) }); }); } catch (e) { console.warn('[digest] team mit', e && e.message); }
      const enemyOn = t => EN.filter(a => a.b.some(x => t >= x[0] - 250 && t <= x[1] + 250)).map(a => a.n);
      // 같은 공격 묶음: 이름이 같고 1.2초 안
      const CL = []; H.forEach(h => { const n = abName(S, h.g); let c = CL.length ? CL.slice(-6).reverse().find(x => x.n === n && h.t - x.t <= 1200) : null; if (!c) { c = { t: h.t, n, g: h.g, tg: new Set(), tot: 0, max: 0, ev: [] }; CL.push(c); } c.tg.add(h.tid); c.tot += h.amt; c.max = Math.max(c.max, h.amt); c.ev.push(h); });
      const clOf = h => CL.find(c => c.ev.includes(h));
      // 기술 성격표(mech-rules.js)로 묶음마다 맞은 사람별 판정 → c.v: Map(id → { v: 'miss'|'q'|'ok', why, k })
      //  과외·파티 피드백·뼈아픈 기믹이 전부 이것 하나만 봄 (「맞았다 = 실수」가 아니라 「정석에서 벗어났다 = 실수」)
      try { const M = window.JAM_MECH, z = zoneOf(S), rp = S.opt.replay; if (M) {
        const rl = id => roleOf(job.get(id));
        const deadAt = (id, t) => { const ds = S.deaths.filter(d => d.id === id && d.t <= t); if (!ds.length) return false; const d = ds[ds.length - 1]; return !H.some(h => h.tid === id && h.t > d.t + 1500 && h.t <= t); };
        const mx = id => { const a = rp && rp._num2act ? rp._num2act[id] : id, p = rp && (rp.players || []).find(q => String(q.id) === String(a)); return (p && p.maxHp) || 0; };
        CL.forEach(c => { const m = new Map(); c.ev.forEach(h => { const x = m.get(h.tid) || m.set(h.tid, { id: h.tid, amt: 0, cnt: 0 }).get(h.tid); x.amt += (h.amt || 0) + (h.abs || 0); x.cnt++; });
          c.hits = [...m.values()]; c.hit = c.hits.length; c.alive = S.players.filter(p => !deadAt(p.id, c.t)).length; c.tk = c.hits.filter(h => rl(h.id) === 'T').length; });
        const fid = rp ? String(rp.id || rp.start) : S.code + '#' + S.fid, pn = id => (S.players.find(p => p.id === id) || {}).name || '';
        M.learn(fid, z, CL, pn); // 이 판도 통계에 넣은 다음 판정
        const a2nm = {}; if (rp && rp._num2act) Object.entries(rp._num2act).forEach(([n, a]) => { a2nm[String(a)] = isNaN(+n) ? n : +n; });
        // 대상 지정 기술: 제일 먼 사람·징 받은 사람 찾기용 · 디버프 대상자 폭발: 디버프가 끝난 사람(ACT 아이디 → 화면 아이디)
        const G = M.geoOf ? M.geoOf(rp, id => rp && rp._num2act ? rp._num2act[id] : id, a => a2nm[String(a)] != null ? a2nm[String(a)] : null) : {};
        CL.forEach(c => { c.v = M.verdict(Object.assign({ zone: z, n: c.n, g: c.g, t: c.t, hits: c.hits, alive: c.alive, sum: rp, role: rl, maxHp: mx, name: pn, fid,
          died: id => S.deaths.some(d => d.id === id && d.t >= c.t - 300 && d.t - c.t <= 4000) }, G)); });
        M.suspect(CL, S.players.length);
      } } catch (e) { console.warn('[mech]', e); }
      const nm = id => (S.players.find(p => p.id === id) || {}).name || '?';
      // ---- 대상자 장판 휘말림(스플뎀): 특정 사람에게 찍히는 공격(er[6]=대상)이 대상이 아닌 사람까지 맞힌 경우 ----
      const SPL = []; try {
        const RP = S.opt.replay, a2n = {}; if (RP && RP._num2act) Object.entries(RP._num2act).forEach(([n, a]) => { a2n[String(a).toUpperCase()] = isNaN(+n) ? n : +n; });
        const pidOf = a => { const k = String(a || '').toUpperCase(); return a2n[k] != null ? a2n[k] : pids.has(a) ? a : pids.has(+a) ? +a : null; };
        const G = []; ((RP && RP.er) || []).forEach(r => { const pid = pidOf(r[6]); if (pid == null || !pids.has(pid)) return; let g = G.find(x => x.n === r[1] && Math.abs(x.t - r[0]) <= 400); if (!g) { g = { n: r[1], t: r[0], ln: [] }; G.push(g); }
          // er 좌표 = 공격을 쓴 몹의 자리. 그 몹이 대상자 몸 위에 있으면(대상자에게 떨어지는 장판·내려찍기) → 대상자가 장판을 들고 다니는 기믹
          let d = null; const P = RP.pos && RP.pos[r[6]]; if (P && P.length && r[3] != null) { let b = null; for (const q of P) { if (q[0] * 1000 > r[0]) break; b = q; } if (b) d = Math.hypot(b[1] - r[3], b[2] - r[4]); }
          if (!g.ln.some(x => x.pid === pid)) g.ln.push({ pid, d }); });
        // 대상자 = 몹이 몸 위(2.5m 안)에 있던 사람 · er 은 새 기록부터 맞은 사람마다 한 줄씩이라 맞은 사람 전부가 대상자는 아님 (예전 기록은 첫 대상자 한 줄만)
        G.forEach(g => { const on = g.ln.filter(x => x.d != null && x.d <= 2.5), use = on.length ? on : g.ln.slice(0, 1); g.car = new Set(use.map(x => x.pid)); g.dd = use.filter(x => x.d != null).map(x => x.d); });
        G.forEach(g => { g.hit = new Map(); H.forEach(h => { if (h.t >= g.t - 300 && h.t <= g.t + 1500 && (h.amt > 0 || h.abs > 0) && abName(S, h.g) === g.n && !g.hit.has(h.tid)) g.hit.set(h.tid, h.t); }); g.ex = [...g.hit.keys()].filter(id => !g.car.has(id)); });
        const byN = new Map(); G.filter(g => g.hit.size).forEach(g => (byN.get(g.n) || byN.set(g.n, []).get(g.n)).push(g));
        const med = A => { const v = A.slice().sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 0; };
        byN.forEach((L, n) => {
          const solo = L.filter(g => !g.ex.length).length / L.length;
          // 혼자 맞는 공격이 맞는지: 대부분 대상만 맞았거나(50%↑), 대상 말고 맞은 사람이 보통 1~2명뿐(쉐어·전체 공격이 아님)
          const one = solo >= .5 || (med(L.map(g => g.ex.length)) <= 2 && med(L.map(g => g.hit.size)) <= 3 && L.every(g => g.hit.size < Math.max(4, S.players.length * .75)));
          const dd = L.flatMap(g => g.dd), onMe = dd.length && med(dd) <= 2; // 보스 자리에서 쏘는 공격(도넛·부채꼴·탱버)은 대상자 탓이 아님
          // 한 판 안에선 표본이 적어서: 몹이 대상자 몸 바로 위(1m 안)에 생기는 공격이면 쉐어(같이 맞는 기믹)가 아닌 한 대상자 장판으로 봄
          const stack = (() => { try { const NL = window.JamNoteLink, r = NL && NL.raidOf(zoneOf(S)), f = r && NL.cardOf(r, n); return !!(f && /쉐어|분담|모여서|같이 맞|나눠 맞|stack/i.test(JSON.stringify(f.card))); } catch (e) { return false; } })();
          const allBig = L.every(g => g.hit.size >= Math.max(4, S.players.length * .75)); // 매번 파티 대부분이 맞는 공격 = 전체 공격·쉐어
          // 기술 성격표가 이미 사람별로 판정하는 공격(산개·쉐어·전원·탱버·거리/역할로 정해지는 대상·디버프 폭발)은 판정에 맡김
          //  (예전 기록의 er 은 한 시전자 기술마다 첫 대상 한 줄만 있어서, 4명에게 오는 산개 징을 「대상 1명 + 휘말린 3명」으로 잘못 봄)
          const NK = (() => { try { const M = window.JAM_MECH; return M ? M.nature(zoneOf(S), n, { sum: RP }) : null; } catch (e) { return null; } })();
          //  대상 지정(tgt)은 전부 판정기(tgtJudge)가 자리 기록으로 누가 다가갔는지까지 보고 정함 → 여기서 대상자 탓으로 다시 정하지 않음
          if (NK && ['raid', 'stack', 'spread', 'tb', 'carrier', 'auto', 'single', 'tgt'].includes(NK.k)) return;
          if (!onMe || stack || allBig || !(one || med(dd) <= 1)) return;
          L.filter(g => g.ex.length).forEach(g => SPL.push({ n, t: g.t, car: [...g.car], ex: g.ex, dead: g.ex.filter(id => S.deaths.some(d => d.id === id && d.t >= g.hit.get(id) - 200 && d.t <= g.hit.get(id) + 3000)) }));
        });
      } catch (e) {}
      // ---- 받는 피해 증가 디버프: 정석(기둥 밟기·쉐어·탱버 교대처럼 공략대로 맞아서 붙은 것)인가 ----
      //  붙기 직전(0.3초 전~1.5초 뒤) 같은 사람이 맞은 공격의 판정이 '정상'이면 정석 디버프 · '실수'면 그 피격과 같은 사건
      const vOf = (c, id) => (c && c.v && c.v.get && (c.v.get(id) || c.v.get(String(id)))) || null;
      AU.forEach((L, tid) => L.forEach(a => { if (a.k !== 'v') return; const cs = CL.filter(c => c.tg.has(tid) && a.s - c.t >= -300 && a.s - c.t <= 1500 && !MAUTO.test(String(c.n || '').trim()));
        const vs = cs.map(c => vOf(c, tid)).filter(Boolean); if (vs.some(v => v.v === 'miss')) a.dup = cs.find(c => (vOf(c, tid) || {}).v === 'miss').n; else if (vs.length) { a.std = 1; a.by = cs.find(c => vOf(c, tid)).n; } }));
      const HJ = S.opt.replay ? healCtx(S, H, CL, AU) : null;
      // ---- 사망마다 ----
      const D = S.deaths.slice().sort((a, b) => a.t - b.t).map(d => {
        const ev = H.filter(h => h.tid === d.id && h.t >= d.t - 10000 && h.t <= d.t + 400);
        const kb = ev.length ? ev[ev.length - 1] : null, c = kb ? clOf(kb) : null, n = c ? c.tg.size : 0;
        const tank = roleOf(job.get(d.id)) === 'T', tt = kb ? kb.t : d.t;
        const mit = on(d.id, tt, ['m', 's']), bad = on(d.id, tt, ['v', 'doom']).filter(a => !a.std), en = enemyOn(tt);
        const prev = ev.length > 1 ? ev[ev.length - 2] : null;
        const hpB = kb && kb.hpB != null ? kb.hpB : prev && prev.hpA != null ? prev.hpA : null;
        const burst = ev.filter(h => h.t >= d.t - 3000).length;
        let cat, why, own = false, blame = null;
        const kbn = kb ? abName(S, kb.g) : d.by;
        // (b) 한 사람 탓: 다른 사람의 징·디버프 폭발에 휘말려 쓰러짐 → 쓰러진 사람은 감점 없음, 대상자 쪽 실수
        const bl = CL.filter(c2 => d.t >= c2.t - 300 && d.t - c2.t <= 4000).map(c2 => ({ c: c2, v: vOf(c2, d.id) })).filter(x => x.v && x.v.blame && x.v.blame.length).pop();
        const sp = bl ? null : SPL.find(q => q.dead.includes(d.id) && d.t >= q.t - 300 && d.t <= q.t + 4500);
        if (bl) { cat = 'mech'; blame = bl.v.blame; why = `「${bl.c.n}」 — ${bl.v.why} → 그대로 쓰러짐 (쓰러진 사람은 감점 없음)`; }
        else if (sp) {
          // 기술 성격표가 이 공격을 「같이 맞으면 각자 실수」로 보면(a) 쓰러진 사람 실수, 아니면(b) 대상자 쪽 실수
          const sv = CL.filter(c2 => c2.n === sp.n && Math.abs(c2.t - sp.t) <= 1500).map(c2 => vOf(c2, d.id)).find(Boolean);
          cat = 'mech'; own = !!(sv && sv.v === 'miss'); if (!own) blame = sp.car;
          why = own ? `다른 사람에게 찍힌 「${sp.n}」(대상: ${sp.car.map(nm).join('·')}) 곁에 있다가 같이 맞아 사망 — ${sv.why}` : `다른 사람에게 찍힌 「${sp.n}」(대상: ${sp.car.map(nm).join('·')})에 같이 휘말려 사망 — 대상자가 무리에서 빠져야 하는 기믹이라 대상자 쪽 실수로 처리`; }
        // 기믹 판정이 '실수'인 공격에 맞고 4초 안에 쓰러짐 (산개 징 겹침 등) → 그 판정 이유를 사망 원인으로
        const mv = sp || bl ? null : CL.filter(c2 => c2.v && c2.v.get && d.t >= c2.t - 300 && d.t - c2.t <= 4000).map(c2 => ({ c: c2, v: vOf(c2, d.id) })).filter(x => x.v && x.v.v === 'miss').pop();
        const okV = c && vOf(c, d.id) && vOf(c, d.id).v !== 'miss'; // 기술 성격표가 이 피격을 정상으로 봄 → 「피했어야 하는 기믹」으로 짐작하지 않음
        if (sp || bl) {}
        else if (mv) { cat = 'mech'; own = true; why = `「${mv.c.n}」 — ${mv.v.why} → 그대로 쓰러짐`; }
        else if (bad.some(a => a.k === 'doom')) { cat = 'mech'; own = true; why = `「${bad.find(a => a.k === 'doom').n}」(선고류)를 풀지 못해 사망`; }
        else if (bad.length && n <= 2 && !okV) { cat = 'mech'; own = true; why = `실수 디버프 「${bad.map(a => a.n).join('·')}」${JO(bad.map(a => a.n).join('·'), '가')} 붙은 상태에서 「${kbn}」에 맞음`; }
        else if (kb && n <= 2 && !tank && FORCED.test(kbn)) { cat = 'q'; why = `「${kbn}」${JO(kbn, '는')} 대상을 찍어서 거는 기믹(피할 수 없음) — 맞기 전 HP ${hpB != null ? Math.round(hpB) + '%' : '알 수 없음'}`; }
        else if (kb && n <= 2 && !tank && !okV) { cat = 'mech'; own = true; why = `「${kbn}」${JO(kbn, '는')} 이 순간 ${n}명만 맞은 공격 → 피했어야 하는 기믹`; }
        else if (kb && n <= 2 && tank) { cat = mit.length ? 'q' : 'tank'; why = mit.length ? `탱버 「${kbn}」 때 생존기(${mit.map(a => a.n).join('·')})는 켰지만 HP가 모자람${hpB != null ? ` (맞기 전 HP ${Math.round(hpB)}%)` : ''}` : `탱버 「${kbn}」 때 켜 둔 생존기가 없음`; }
        else if (kb && n >= 4) {
          if (!mit.length && !en.length) { cat = 'mit'; why = `전체 공격 「${kbn}」(${n}명 맞음) 때 경감·보호막이 하나도 없었음`; }
          else if (hpB != null && hpB < 70) { cat = 'q'; why = `전체 공격 「${kbn}」 맞기 전 HP가 ${Math.round(hpB)}%였음`; }
          else { cat = 'mit'; why = `전체 공격 「${kbn}」 피해가 경감(${mit.concat(en.map(x => ({ n: x }))).map(a => a.n).join('·')})보다 큼 → 경감을 더 겹쳐야 함`; }
        } else if (burst >= 3) { cat = 'burst'; why = `죽기 전 3초 동안 ${burst}번 연속으로 맞음 (${ev.slice(-burst).map(h => abName(S, h.g)).join(' → ')})`; }
        else if (hpB != null && hpB < 50) { cat = 'q'; why = `「${kbn}」 맞기 전 HP ${Math.round(hpB)}%였음`; }
        else { cat = 'etc'; why = kb ? `「${kbn}」에 맞고 사망 (${n}명 맞은 공격)` : d.near ? `죽기 직전 피격 기록이 없음 — 바로 전 보스 기술 「${d.near}」에 맞은 것으로 추정` : d.by === '알 수 없음' ? '죽기 직전 피격 기록이 없어 원인을 알 수 없음' : `「${d.by}」로 사망 (직전 피격 기록 없음)`; }
        // 기믹 실수가 아닌 사망: 죽기 전 8초 동안 힐러가 회복할 여유가 있었나 (ACT 기록일 때만 · healCtx)
        let hv = null, ded = [];
        if (cat !== 'mech' && HJ) { try { hv = HJ.judge(d, kb, ev, c, { mit, en, tank, n, kbn }); } catch (e) { S.diag.healErr = e.message; } }
        // 마지막 공격의 기믹 판정이 「확인 필요」(공략 자리 기준이 없거나 위치 기록 부족)면, 자리 실수였을 수 있으므로 힐러 감점도 보류
        const kv = c && c.v ? vOf(c, d.id) : null;
        if (hv && kv && kv.v === 'q' && (hv.v === 'slack' || hv.v === 'alloc')) { cat = 'q'; why = `「${kbn}」 자리 잡기와 회복이 둘 다 빠듯했던 장면 — 위치와 힐 타이밍을 같이 살펴봐요 (감점 없음)`; hv = Object.assign({}, hv, { v: 'q', ded: [], why: hv.why.replace(/^회복 여유가 있었음|^회복 대상 배분/, '참고') }); }
        if (hv) {
          if (hv.v === 'slack') { cat = 'heal'; why = hv.why; ded = hv.ded; }
          else if (hv.v === 'alloc') { cat = 'alloc'; why = hv.why; ded = hv.ded; }
          else if (hv.v === 'over') { if (!['mit', 'tank', 'burst'].includes(cat)) cat = 'over'; why = hv.why; }
          else if (cat === 'q' || cat === 'etc') { cat = 'q'; why = `${why} · ${hv.why}`; }
        }
        // 한 줄 요약 (화면용) · 자세한 근거는 why에 그대로
        const K = x => `「${x}」`, hpS = hpB != null ? ` · 맞기 전 HP ${Math.round(hpB)}%` : '';
        let sh;
        if (cat === 'mech') sh = bl ? `${K(bl.c.n)} 다른 사람 기믹에 휘말림 (감점 없음)` : sp ? (own ? `${K(sp.n)} 대상자 곁에 있다가 같이 맞음` : `${K(sp.n)} 대상자 기믹에 휘말림 (감점 없음)`)
          : mv ? `${K(mv.c.n)}에 맞음 — 피할 수 있던 공격` : bad.some(a => a.k === 'doom') ? `${K(bad.find(a => a.k === 'doom').n)} 선고를 풀지 못함` : bad.length ? `실수 디버프가 붙은 채 ${K(kbn)}에 맞음` : `${K(kbn)} 피했어야 하는 공격`;
        else if (cat === 'tank') sh = `탱버 ${K(kbn)} 때 생존기 없음`;
        else if (cat === 'mit') sh = `전체 공격 ${K(kbn)} · 경감이 모자람`;
        else if (cat === 'burst') sh = `3초 안에 ${burst}번 연속으로 맞음`;
        else if (cat === 'heal') sh = `${K(kbn)} · 회복할 여유가 있었음`;
        else if (cat === 'alloc') sh = `회복이 다른 파티원에게 몰림`;
        else if (cat === 'over') sh = `${K(kbn)} · 피해가 회복 한계보다 큼${hv && hv.ratio ? ` (${hv.ratio.toFixed(1)}배)` : ''}`;
        else if (cat === 'q') sh = kb && n <= 2 && !tank && FORCED.test(kbn) ? `${K(kbn)} 피할 수 없는 대상 지정 공격${hpS}` : kb && n <= 2 && tank ? `탱버 ${K(kbn)} · 생존기는 켰지만 HP 부족${hpS}` : kb ? `${K(kbn)} · 경감·자리·힐 함께 점검${hpS}` : '경감·자리·힐 함께 점검';
        else sh = kb ? `${K(kbn)}에 맞고 쓰러짐` : d.near ? `${K(d.near)}에 맞은 것으로 추정` : '원인을 알 수 없음';
        return { d, ev, kb, n, mit, bad, en, hpB, cat, why, s: sh, own, blame, hv, ded, sp: sp ? { n: sp.n, car: sp.car.map(nm) } : null, name: d.name || nm(d.id), id: d.id, job: d.job || job.get(d.id) };
      });
      // ---- 전멸 ----
      // 전멸 사슬: deathSplit(점수와 같은 기준)의 사슬 첫 사망부터 전멸 시각 + 6초까지
      const sp = S.dsp || deathSplit(S.deaths, S.players.length, S.fight.kill);
      let wipe = null;
      if (sp.wipeT != null) {
        const chain = D.filter(x => x.d.t >= sp.start && x.d.t <= sp.wipeT + 6000);
        if (chain.length) wipe = { t: sp.wipeT, chain, first: chain[0] };
      }
      // ---- 큰 공격 ----
      const notes = noteNames();
      // 자동 공격(평타)·이름 없는 기술(unknown_…)은 탱버·전체 공격으로 안 봄
      // 감옥·구슬 받기처럼 맞는 것 자체가 기믹인 대상 지정 기술(공략 기준 none)은 탱버로 안 셈
      const gimmick = c => { try { const M = window.JAM_MECH, N = M && M.nature(zoneOf(S), c.n, { sum: S.opt.replay }); return !!(N && N.k === 'tgt' && M.tgtF && M.tgtF(c.n, N).m === 'none'); } catch (e) { return false; } };
      const big = CL.filter(c => !/^(공격|attack|unknown_|이름 없는 기술|#)/i.test(String(c.n || '').trim()) && !gimmick(c)).filter(c => c.tg.size >= 4 || (c.max > 0 && c.tg.size <= 2 && S.players.some(p => c.tg.has(p.id) && roleOf(p.job) === 'T' && !(c.v && c.v.get(p.id) && c.v.get(p.id).v === 'miss')) && c.max >= 0.25 * Math.max(...CL.map(x => x.max)))).map(c => { // 탱커가 피할 공격을 밟은 것(실수)은 탱버로 안 셈
        const tg = [...c.tg], raid = tg.length >= 4;
        const cnt = new Map(); tg.forEach(tid => on(tid, c.t, ['m', 's']).forEach(a => cnt.set(a.n, (cnt.get(a.n) || 0) + 1)));
        const party = [...cnt].filter(([, v]) => raid ? v >= Math.max(2, tg.length / 2) : true).map(([k]) => k);
        // 그 파티 경감을 누가 깔았나 [이름, 기술] (칭찬스티커 「경감 잘 넣음」)
        const byM = new Map(); if (raid) tg.forEach(tid => on(tid, c.t, ['m', 's']).forEach(a => { if (party.includes(a.n) && pids.has(a.src)) byM.set(a.src + '|' + a.n, [nm(a.src), a.n, 's' + a.g]); }));
        const en = enemyOn(c.t), dead = D.filter(x => x.kb && c.ev.includes(x.kb)).map(x => x.name);
        // 탱버: 맞은 탱커에게 경감이 있었나 · 전체 공격: 맞은 사람 절반 이상에게 보호막이 미리 있었나
        const tankMit = raid ? null : tg.filter(tid => roleOf(job.get(tid)) === 'T').map(tid => ({ who: nm(tid), on: on(tid, c.t, ['m']).map(a => a.n) }));
        const ext = raid ? null : [...new Set(tg.filter(tid => roleOf(job.get(tid)) === 'T').flatMap(tid => on(tid, c.t, ['m', 's']).filter(isExt).map(a => nm(a.src))))];
        const shielded = raid ? tg.filter(tid => on(tid, c.t, ['s']).length).length : 0;
        return { tankMit, ext, shield: raid ? shielded / tg.length : null, t: c.t, n: c.n, g: c.g, raid, hit: tg.length, tot: c.tot, avg: c.tot / tg.length, party, by: [...byM.values()], en, dead, note: notes.get(normN(c.n)) || null, who: raid ? '' : tg.map(nm).join(', ') };
      });
      const mitN = new Map(); AU.forEach(L => L.forEach(a => { if ((a.k === 'm' || a.k === 's') && !mitN.has(a.n)) mitN.set(a.n, { k: a.k, d: [] }); if (mitN.has(a.n) && mitN.get(a.n).d.length < 40) mitN.get(a.n).d.push(a.e - a.s); })); EN.forEach(a => { if (!mitN.has(a.n)) mitN.set(a.n, { k: 'e', d: a.b.map(x => x[1] - x[0]) }); });
      S.dc = { D, wipe, big, CL, mitN, AU, TMU: [...TMU].map(([id, q]) => ({ name: nm(id), ...q })), EXT: [...EXT].map(([id, q]) => ({ name: nm(id), n: q.n, sk: Object.entries(q.sk).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2) })), HJ: HJ ? HJ.info : null, spl: SPL.map(q => Object.assign({}, q, { carN: q.car.map(nm), exN: q.ex.map(nm), deadN: q.dead.map(nm) })) };
    } catch (e) { S.dc = { err: e.message }; }
    S.dcBusy = 0;
  }
  /* ================= 힐러 회복 판정 (사망 원인 「회복」 쪽) =================
   * 기믹 실수가 아닌 사망마다 마지막 일격 전 8초를 봄 (ACT 기록일 때만):
   *  ① 그동안 파티가 받은 피해 ÷ 힐러 회복 한계(그 힐러가 이 판에서 낸 8초 회복량의 90백분위 · 학자·현자는 보호막이 덜 잡혀서 ×1.25)
   *  ② 힐러가 한 일: 회복 GCD · 공격 GCD · 비어 있던 GCD · 재사용이 돌아와 있었는데 안 쓴 회복 능력 · HP가 찬 다른 사람에게 들어간 회복(오버힐)
   *  ③ 피해가 어디서 왔나: 피할 수 있던 공격(실수) · 경감 없는 전체 공격 · 생존기 없는 탱버
   *  판정: 피해량이 회복 한계를 넘음(한계 1.5배 넘고 힐러가 계속 회복 중 → 힐러 감점 없음, ③ 쪽 원인)
   *        회복 여유가 있었음(힐러가 공격 GCD 2번 이상 또는 쿨 돈 회복 능력을 남김 · 움직이며 비운 GCD는 안 셈 · 애매하면 확인 필요 + 마지막 일격 < 최대 HP + 직전 피격과 4초 이상 → 살아 있던 힐러 각 −10)
   *        회복 대상 배분(회복은 많았는데 HP가 찬 다른 사람에게 넘침 → 각 −5) · 그 밖엔 확인 필요(감점 없음) */
  const HOG = { WhiteMage: [[140, 180], [3570, 60], [3571, 40], [7432, 30], [7433, 60], [3569, 90], [16536, 120], [25861, 60], [25862, 180]],
    // 에테르 순환(자원 채우기)·에테르 소모 능력(야전치유진·불요불굴책·심모원려책)·애더게일 소모 능력(케이라·익소·타우로콜레)은 쿨이 아니라 자원으로 막히므로 「안 쓴 회복 능력」에서 뺌
    Scholar: [[16537, 60], [16538, 120], [16542, 60], [16543, 60], [16545, 120], [25867, 60], [25868, 120]],
    Astrologian: [[3614, 40], [16553, 60], [16556, 30], [16557, 60], [7439, 60], [25873, 60], [25874, 180], [3613, 60], [16559, 120]],
    Sage: [[24288, 60], [24302, 60], [24305, 120], [24311, 120], [24310, 120], [24309, 90], [24300, 90], [24317, 60]] };
  // 팀 기여 절대평가: 직업마다 쓸 수 있는 팀 경감기 [기술 번호, 쿨타임 초, 배우는 레벨] (한섭 게임 데이터 Action·Status 에서 고름) + 역할 공용
  const TEAM_MIT = {"Machinist":[[2887,120,62],[16889,120,56]],"Paladin":[[3540,90,56]],"Astrologian":[[3613,60,58],[16556,30,74],[25873,60,86]],"Warrior":[[7388,90,68],[16464,25,76],[25752,30,86]],"Bard":[[7405,120,62]],"WhiteMage":[[7432,30,66],[7433,60,70],[25861,60,86]],"Dancer":[[16012,120,56]],"Gunbreaker":[[16160,90,64],[16161,25,68],[25758,25,82]],"DarkKnight":[[16471,90,66],[25754,60,82]],"Sage":[[24298,30,50],[24303,45,62],[24305,120,70],[24310,120,76],[24311,120,80]],"Monk":[[25762,30,35]],"RedMage":[[25857,120,86]],"Scholar":[[25867,60,86]]};
  const TEAM_ROLE = { T: [[7535, 60, 22]], M: [[7549, 90, 22]], C: [[7560, 90, 8]] }; // 앙갚음 · 견제 · 정신 교란
  const MELEE = /Monk|Dragoon|Ninja|Samurai|Reaper|Viper/, CASTER = /BlackMage|Summoner|RedMage|Pictomancer/;
  const HOG_UP = { 24288: 24302 }; // 퓌시스 → 퓌시스 II
  // 아직 아무도 안 써서 로그에 이름이 없는 기술용 (로그 이름이 있으면 그것 먼저)
  const HOG_KO = { 140: '거룩한 축복', 3570: '신의 이름', 3571: '심판', 7432: '신성한 축복', 7433: '대사면', 3569: '성소', 16536: '절제', 25861: '물의 장막', 25862: '예배종', 166: '에테르 순환', 16537: '빛의 속삭임', 16538: '요정의 광휘',
    7434: '심모원려책', 3583: '불요불굴책', 188: '야전치유진', 16545: '세라핌 소환', 3614: '본질적 위계', 16553: '천궁의 반목', 16556: '천궁의 교차', 7439: '지상의 별', 3613: '운명의 수레바퀴', 24288: '퓌시스', 24302: '퓌시스 2', 24298: '케이라콜레', 24299: '익소콜레', 24303: '타우로콜레', 24300: '생명력' };
  const HWIN = 8000;
  function healCtx(S, H, CL, AU) {
    const rp = S.opt.replay, n2a = rp._num2act || {}, lv = lvOf(S), LVT = window.JAM_ACT_LV || {}, GI = window.JAM_GCD_IDS, dur = S.dur;
    const act = id => n2a[id] != null ? n2a[id] : id, sp = id => (rp.players || []).find(q => String(q.id) === String(act(id)));
    const alive = (id, t) => { const ds = S.deaths.filter(d => d.id === id && d.t <= t); if (!ds.length) return true; const d = ds[ds.length - 1], p = sp(id);
      return !!(p && ((p.casts || []).some(c => c[0] > d.t + 1500 && c[0] <= t) || (p.th || []).some(h => h[0] > d.t + 1500 && h[0] <= t))); };
    const isG = g => !!(GI && GI.has(+g));
    const HL = S.players.filter(p => roleOf(p.job) === 'H').map(p => {
      const q = sp(p.id); if (!q) return null;
      const hab = q.hab || {}, ev = [], casts = (q.casts || []).filter(c => +c[1] !== 7 && +c[1] !== 8);
      if (q.hl && q.hl.length) q.hl.forEach(x => ev.push([x[0], (x[3] || 0) + (x[4] || 0), x[2], x[4] || 0]));
      else { // 예전 기록: 회복 시각이 없어서 시전 시각 × 그 기술 1번 평균 회복량으로 추정
        const done = casts.filter(c => c[3] !== 'b'), cnt = {}; done.forEach(c => { cnt[c[1]] = (cnt[c[1]] || 0) + 1; });
        done.forEach(c => { const h = hab[c[1]]; if (!h || +c[1] >= 1e6) return; const raw = ((h[0] || 0) + (h[1] || 0)) / cnt[c[1]]; if (raw > 0) ev.push([c[0], raw, null, 0]); });
        let rest = 0; Object.keys(hab).forEach(g => { if (+g >= 1e6) rest += (hab[g][0] || 0) + (hab[g][1] || 0); }); // 지속 회복·보호막: 시각이 없어 고르게 나눔
        const n = Math.max(1, Math.ceil(dur / 1000)); if (rest > 0) for (let t = 500; t < dur; t += 1000) ev.push([t, rest / n, null, 0]);
      }
      ev.sort((a, b) => a[0] - b[0]);
      const sec = new Float64Array(Math.ceil(dur / 1000) + 1); ev.forEach(e => { sec[Math.max(0, Math.min(sec.length - 1, Math.floor(e[0] / 1000)))] += e[1]; });
      const win = []; let acc = 0; for (let i = 0; i < sec.length; i++) { acc += sec[i]; if (i >= 8) acc -= sec[i - 8]; if (i >= 7 && alive(p.id, i * 1000)) win.push(acc); }
      win.sort((a, b) => a - b); const cap = win.length ? win[Math.min(win.length - 1, Math.floor(win.length * 0.9))] : 0;
      const isHeal = g => !!(hab[g] && ((hab[g][0] || 0) + (hab[g][1] || 0)) > 0) || RAISE.has(+g), isDmg = g => !!((q.dab || {})[g]);
      const og = (HOG[p.job] || []).filter(([g]) => { if (casts.some(c => +c[1] === g)) return true; const L = LVT[g]; if (!lv || !L || L > lv) return false; const up = HOG_UP[g]; return !(up && LVT[up] && LVT[up] <= lv); });
      return { id: p.id, job: p.job, name: p.name, casts, ev, cap, shieldy: /^(Scholar|Sage)$/.test(p.job), isHeal, isDmg, og, hl: !!(q.hl && q.hl.length) };
    }).filter(Boolean);
    const nmOf = id => (S.players.find(p => p.id === id) || {}).name || '?';
    function judge(d, kb, ev, c, o) {
      const tk = kb ? kb.t : d.t, s0 = tk - HWIN;
      const AL = HL.filter(h => alive(h.id, tk - 500));
      if (!AL.length) return { v: 'q', why: '그때 힐러가 모두 쓰러져 있었음 — 힐러가 버틸 수 있게 경감·자리부터 같이 점검해요 (감점 없음)', ded: [] };
      const dmg = H.filter(h => h.t > s0 && h.t <= tk).reduce((a, h) => a + (h.amt || 0), 0);
      const capS = AL.reduce((a, h) => a + h.cap * (h.shieldy ? 1.25 : 1), 0), ratio = capS > 0 ? dmg / capS : null;
      const A = AL.map(h => {
        const inW = h.casts.filter(x => x[0] > s0 && x[0] <= tk), done = inW.filter(x => x[3] !== 'b' && isG(x[1]));
        const healG = done.filter(x => h.isHeal(x[1])).length, dmgG = done.filter(x => !h.isHeal(x[1]) && h.isDmg(x[1])).length;
        const casting = inW.some(x => x[3] === 'b' && isG(x[1]) && !inW.some(y => y[3] !== 'b' && +y[1] === +x[1] && y[0] >= x[0]));
        // 빈 GCD: 8초를 2.5초 칸 셋으로 나눠 GCD가 하나도 없는 칸 · 그 칸에서 1.5m 넘게 움직였거나 위치 기록이 성기면(앞뒤 2초 안에 없음) 움직이느라 못 쓴 것으로 봐서 뺌
        let idle = 0, idleMv = 0; const hp0 = (rp.pos && rp.pos[act(h.id)]) || [], pAt = t => { let b = null, bd = 1e9; for (const q of hp0) { const x = Math.abs(q[0] * 1000 - t); if (x < bd) { bd = x; b = q; } } return b && bd <= 2000 ? b : null; };
        for (let a = s0; a + 2500 <= tk + 1; a += 2500) { const b = a + 2500; if (done.some(x => x[0] > a && x[0] <= b) || inW.some(x => x[3] === 'b' && isG(x[1]) && x[0] > a - 2500 && x[0] <= b)) continue;
          const pa = pAt(a), pb = pAt(b); if (pa && pb && Math.hypot(pa[1] - pb[1], pa[2] - pb[2]) <= 1.5) idle++; else idleMv++; }
        const unused = h.og.filter(([g, cd]) => { if (inW.some(x => +x[1] === g)) return false; const last = h.casts.filter(x => +x[1] === g && x[0] <= s0 && x[3] !== 'b').pop(); return !last || last[0] + cd * 1000 <= tk - 2000; }).map(([g]) => { const n = abName(S, g); return n && !/^#/.test(n) ? n : HOG_KO[g] || ''; });
        const heal = h.ev.filter(e => e[0] > s0 && e[0] <= tk).reduce((a, e) => a + e[1], 0);
        // 여유 인정: (a) 공격 GCD 2번 이상 또는 (b) 쿨이 다 돈 회복 능력을 안 쓰고 남김 · 공격 GCD 1번이나 서서 비운 GCD만 있으면 애매(확인 필요)
        const slack = dmgG >= 2 || unused.length >= 1, amb = !slack && (dmgG >= 1 || idle >= 1);
        return { h, healG, dmgG, idle, idleMv, unused, slack, amb, heal };
      });
      const vp = sp(d.id), mxHp = (vp && vp.maxHp) || 0, kbA = kb ? (kb.amt || 0) + (kb.abs || 0) : null;
      const prevH = ev.filter(h => h !== kb && h.amt > 0 && h.t < tk).pop(), gap = prevH ? tk - prevH.t : 10000;
      const surv = kbA != null && mxHp > 0 && kbA < mxHp * 0.98;
      const vpos = (rp.pos && rp.pos[act(d.id)]) || [], hps = vpos.filter(q => q[0] * 1000 > s0 && q[0] * 1000 <= tk && q[4] != null && q[4] > 0).map(q => q[4]), vmin = hps.length ? Math.min(...hps) : null;
      const oh = A.flatMap(a => a.h.hl ? a.h.ev.filter(e => e[0] > s0 && e[0] <= tk && e[2] && String(e[2]) !== String(act(d.id)) && e[1] > 0 && e[3] / e[1] >= 0.7) : []);
      const ohAmt = oh.reduce((x, e) => x + e[3], 0), healAll = A.reduce((x, a) => x + a.heal, 0);
      // ③ 피해가 어디서 왔나
      const mis = []; CL.filter(c2 => c2.t > s0 && c2.t <= tk && c2.v).forEach(c2 => c2.v.forEach((v, id) => { if (v.v === 'miss' && !mis.some(m => m.n === c2.n && m.id === id)) mis.push({ n: c2.n, id }); }));
      const src = mis.length ? `피해 원인: 피할 수 있던 공격 ${mis.slice(0, 3).map(m => `「${m.n}」(${nmOf(m.id)})`).join(' · ')} — 해당 파티원 기믹 항목에 반영`
        : o.n >= 4 && !o.mit.length && !o.en.length ? `피해 원인: 경감 없이 맞은 전체 공격 「${o.kbn}」 — 파티 경감 배치를 확인`
        : o.tank && o.n <= 2 && !o.mit.length ? `피해 원인: 탱버 「${o.kbn}」 때 생존기가 없었음` : '';
      const R = ratio == null ? '알 수 없음' : `${ratio.toFixed(1)}배`;
      const base = `죽기 전 8초 동안 파티가 받은 피해 ${num(dmg)} · 힐러 회복 한계(8초 최대 회복량 합) ${num(capS)} → ${R}`;
      const hd = a => `${jobKo(a.h.job)}: 회복 GCD ${a.healG}번 · 공격 GCD ${a.dmgG}번 · 서서 비운 GCD ${a.idle}번${a.idleMv ? `(움직이며 비운 ${a.idleMv}번은 뺌)` : ''}${a.unused.length ? ` · 쓸 수 있었던 회복 능력 ${a.unused.filter(Boolean).length ? a.unused.filter(Boolean).slice(0, 3).map(x => `「${x}」`).join('') : a.unused.length + '개'}` : ''}`;
      const slackH = A.filter(a => a.slack), ambH = A.filter(a => a.amb), soft = slackH.length && slackH.every(a => a.h.shieldy) ? 2 : 1.5;
      const info = { dmg, cap: capS, ratio, gap, kbA, mxHp, vmin, heal: healAll, oh: ohAmt, healers: A.map(a => ({ id: a.h.id, job: a.h.job, healG: a.healG, dmgG: a.dmgG, idle: a.idle, unused: a.unused, slack: a.slack })) };
      const dd = pts => AL.map(h => ({ id: h.id, pts, t: d.t, who: d.name || nmOf(d.id) }));
      if (ratio != null && ratio > 1.5 && !slackH.length) return Object.assign(info, { v: 'over', ded: [], why: `피해량이 회복 한계를 넘음 — ${base}. 힐러는 그동안 회복에 집중하고 있었음(${A.map(a => `${jobKo(a.h.job)} 회복 GCD ${a.healG}번`).join(' · ')}).${src ? ' ' + src : ''}` });
      if (slackH.length && surv && gap >= 4000 && ratio != null && ratio <= soft) return Object.assign(info, { v: 'slack', ded: dd(-10), why: `회복 여유가 있었음 — ${base}. 마지막 공격 「${o.kbn}」(${num(kbA)})은 최대 HP ${num(mxHp)}보다 작아 HP가 차 있었다면 버틸 수 있었고, 직전 피격과 ${(gap / 1000).toFixed(1)}초 간격이 있었음. ${A.map(hd).join(' / ')}` });
      if (oh.length && healAll >= 0.5 * capS && ohAmt >= 0.4 * healAll && vmin != null && vmin < 50) return Object.assign(info, { v: 'alloc', ded: dd(-5), why: `회복 대상 배분 — 8초 동안 힐러 회복량 ${num(healAll)} 중 ${pct(ohAmt / healAll, 0)}가 HP가 찬 다른 파티원에게 들어감(오버힐) · 그동안 이 파티원 HP는 ${Math.round(vmin)}%까지 내려감` });
      if (!slackH.length && ambH.length && surv && gap >= 4000) return Object.assign(info, { v: 'q', ded: [], why: `${base} — 힐러도 빠듯하게 돌고 있었음(${ambH.map(hd).join(' / ')}) — 경감 타이밍과 힐을 함께 보면 좋아요 (감점 없음)` });
      return Object.assign(info, { v: 'q', ded: [], why: `${base}${kbA != null && mxHp && !surv ? ` — 마지막 공격 ${num(kbA)}이 최대 HP 이상이라 힐보다 경감·자리가 먼저` : ''}${gap < 4000 ? ` — 직전 피격과 ${(gap / 1000).toFixed(1)}초 간격이라 힐이 들어갈 틈이 짧았음` : ''}${slackH.length ? '' : ' — 힐러도 쉬지 않고 회복 중이었음'} — 경감·자리·힐을 함께 살펴봐요 (감점 없음)` });
    }
    return { judge, info: HL.map(h => ({ id: h.id, job: h.job, cap: Math.round(h.cap), hl: h.hl, og: h.og.length })) };
  }
  const normN = n => String(n || '').replace(/\s*[×x]\s*\d.*$|\(.*?\)|\s*[·→/].*$/g, '').trim();
  function noteNames() {
    const m = new Map(), EV = window.JamMit && window.JamMit._EV; if (!EV) return m;
    Object.values(EV).forEach(r => (r.ev || []).forEach(x => { const n = normN(x[2]); if (n && !m.has(n)) m.set(n, x[3]); }));
    return m;
  }
  /* 직업 점검: 분석 탭 체크리스트 중 직업 항목 + 탱커는 탱버 때 생존기, 힐러는 전체 공격 전 보호막 */
  // 레벨 싱크: 공략일지 레이드의 확장팩 최고 레벨 (극 신생 = 50 · 창천 = 60 · 홍련/절 알테마 = 70 …). 모르면 null
  const EXP_LV = { arr: 50, hw: 60, sb: 70, shb: 80, ew: 90, dt: 100 };
  function lvOf(S) {
    if (S._lv !== undefined) return S._lv;
    // ACT 기록: 지역 ID(게임 지역 번호) → 그 임무의 레벨 동기화 (게임 데이터 ContentFinderCondition)
    const zid = S.fight && S.fight.gameZone && S.fight.gameZone.id, zl = zid && window.JAM_ZONE_LV && window.JAM_ZONE_LV[zid];
    if (zl) return (S._lv = zl);
    const L = window.JamNoteLink, id = L && L.raidOf(zoneOf(S)), r = id && (window.JAM_RAIDS || []).find(x => x.id === id);
    return (S._lv = r && EXP_LV[r.exp] || null);
  }
  // 그 레벨에 보호막 기술이 있나 (백마 66 신성한 축복 · 점성 74 천궁의 교차 전엔 없음)
  const hasShield = (job, lv) => !lv || !((/^(WHM|WhiteMage)$/.test(job) && lv < 66) || (/^(AST|Astrologian)$/.test(job) && lv < 74));
  function jobBlock(S) {
    const A = S.A; if (!A) return '';
    const job = tjob(S), role = roleOf(job), me = tname(S), rows = [];
    A.ck.filter(c => c.job || ['cd', 'al', 'dot', 'oh'].includes(c.k)).forEach(c => rows.push([c.title, c.v, c.cls, (c.items || []).slice(0, 2).map(x => String(x).replace(/<[^>]+>/g, '')).join(' · ')]));
    if (S.dc && !S.dc.err) {
      if (role === 'T') { const tb = S.dc.big.filter(b => b.tankMit && b.tankMit.some(x => x.who === me)); if (tb.length) { const ok = tb.filter(b => b.tankMit.find(x => x.who === me).on.length); rows.unshift(['탱버에 생존기 켜고 받기', ok.length / tb.length, ok.length === tb.length ? 'ok' : ok.length / tb.length >= 0.6 ? 'warn' : 'bad', tb.filter(b => !b.tankMit.find(x => x.who === me).on.length).slice(0, 3).map(b => `${mmss(b.t)} ${b.n} 생존기 없음`).join(' · ') || `${tb.length}번 모두 생존기 켬`]); } }
      if (role === 'H' && hasShield(job, lvOf(S))) { const rw = S.dc.big.filter(b => b.raid); if (rw.length) { const ok = rw.filter(b => b.shield >= 0.5); rows.unshift(['전체 공격 전에 보호막(파티 절반 이상)', ok.length / rw.length, ok.length / rw.length >= 0.7 ? 'ok' : ok.length / rw.length >= 0.4 ? 'warn' : 'bad', rw.filter(b => b.shield < 0.5).slice(0, 3).map(b => `${mmss(b.t)} ${b.n} 보호막 ${Math.round(b.shield * 100)}%`).join(' · ') || '모두 미리 걸었음']); } }
    } else if (!S.dcBusy && (role === 'T' || role === 'H')) loadDC(S).then(() => { if (DCT.has(S.tab)) render(S); });
    if (!rows.length) return '';
    const noBuff = !(S.P && S.P.R && entries(S.P.R.buffs).length);
    return `<section><h3>${esc(jobKo(job))} 점검 <small>${esc(me)}${lvOf(S) ? ` · Lv${lvOf(S)} 싱크 기준` : ''} · 직업별로 잘해야 하는 것 <button type="button" data-go="an" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:22px;line-height:22px;padding:.5px 8px 0;font-size:12px">자세히 →</button></small></h3>
      <table>${rows.map(r => `<tr><td style="width:22px"><span class="chip" style="background:${r[2] === 'ok' ? '#2e9e55' : r[2] === 'warn' ? '#e58a00' : '#d6113f'};padding:calc(2px + .14em) 6px">${r[2] === 'ok' ? '✓' : '✕'}</span></td><td><b>${esc(r[0])}</b><div class="meta">${esc(r[3])}</div></td><td class="n" style="width:60px"><b>${pct(r[1], 0)}</b></td></tr>`).join('')}</table>
      ${noBuff ? '<p class="meta" style="margin:6px 0 0">이 기록엔 버프 구간이 없어서 유지율·버스트 구간·탱버 생존기 항목 일부가 빠짐 (새로 기록한 전투부터 다 나옴).</p>' : ''}</section>`;
  }
  /* 성적표 아래: 이 릴 전체에서 내 점수 흐름 · 점을 누르면 그 트라이 개인 코칭으로 */
  function reelLine(S) {
    const P = S.opt.pick, FB = window.JamFB; if (!P || !P.R || !FB || !FB.cached) return '';
    const same = x => String(x.id) === String(P.cur), R = P.R.find(g => g.list.some(same)); if (!R || R.list.length < 2) return '';
    const L = R.list, nm = tname(S);
    const pts = L.map((x, i) => { if (same(x) && S.SC) return S.SC.total; const d = FB.cached(x.id), p = d && (d.players || []).find(q => q.name === nm); return p ? p.score : null; });
    const miss = L.filter((x, i) => pts[i] == null && !same(x));
    if (miss.length && FB.warm && !S._rlgWarm) { S._rlgWarm = 1; FB.warm(miss.map(x => ({ id: x.id, m: x.m })), (k, n) => { if (k >= n && S.mode === 'coach' && S.el && S.el.isConnected) render(S); }); }
    const ok0 = pts.filter(v => v != null), lo = Math.max(0, Math.min(50, Math.floor(((ok0.length ? Math.min(...ok0) : 50) - 5) / 10) * 10));
    const W = 760, H = 158, X0 = 34, X1 = W - 30, XA = X0 + 26, XB = X1 - 16, Y = v => 26 + (100 - v) / (100 - lo) * (H - 54), x = i => L.length === 1 ? (XA + XB) / 2 : XA + (XB - XA) * i / (L.length - 1);
    const GC = { S: '#7b4fd6', A: '#2e9e55', B: '#3f7fd6', C: '#e58a00', D: '#d6113f' }, gcol = v => GC[gradeOf(v)];
    // 등급 구역 띠(S 90↑ · A 80↑ · B 65↑ · C 50↑ · D) — 배경 색과 오른쪽 글자로 높낮이가 바로 보이게
    const band = [['S', 90, 100], ['A', 80, 90], ['B', 65, 80], ['C', 50, 65], ['D', 0, 50]].filter(b => b[2] > lo).map(([g, a, b]) => { const y0 = Y(b), y1 = Y(Math.max(a, lo)); return `<rect x="${X0}" y="${y0}" width="${X1 - X0}" height="${y1 - y0}" fill="${GC[g]}" opacity=".07"/><text x="${X1 + 8}" y="${(y0 + y1) / 2 + 4}" class="bt" fill="${GC[g]}">${g}</text>`; }).join('');
    const gid = 'rlgG' + (S._rlgN = (S._rlgN || 0) + 1), stops = [[100, 'S'], [90, 'S'], [89.9, 'A'], [80, 'A'], [79.9, 'B'], [65, 'B'], [64.9, 'C'], [50, 'C'], [49.9, 'D'], [0, 'D']].filter(q => q[0] >= lo || q[0] === 0).map(([v, g]) => `<stop offset="${Math.max(0, Math.min(1, (Y(Math.max(v, lo)) - Y(100)) / (Y(lo) - Y(100))))}" stop-color="${GC[g]}"/>`).join('');
    const defs = `<defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${Y(100)}" y2="${Y(lo)}">${stops}</linearGradient></defs>`;
    const seg = []; let cur = []; pts.forEach((v, i) => { if (v == null) { if (cur.length) seg.push(cur); cur = []; } else cur.push([x(i), Y(v)]); }); if (cur.length) seg.push(cur);
    const ok = pts.filter(v => v != null), best = ok.length ? Math.max(...ok) : null;
    const grid = Array.from({ length: (100 - lo) / 10 + 1 }, (_, k) => lo + k * 10).filter((g, k, a) => a.length <= 6 || k % 2 === 0 || g === 100).map(g => `<line x1="${X0}" x2="${X1}" y1="${Y(g)}" y2="${Y(g)}" class="gl"/><text x="${X0 - 8}" y="${Y(g) + 4}" text-anchor="end" class="gt">${g}</text>`).join('');
    const dots = L.map((t, i) => { const v = pts[i], on = same(t), cx = x(i);
      return `<g class="rp${on ? ' on' : ''}${v == null ? ' na' : ''}" data-rlg="${i}" tabindex="0" role="button" aria-label="${t.n}트 ${v == null ? '계산 중' : v + '점'}"><rect x="${cx - 16}" y="0" width="32" height="${H}" class="hit"/>${v == null ? `<circle cx="${cx}" cy="${Y(lo)}" r="4" class="dn"/>` : `<circle cx="${cx}" cy="${Y(v)}" r="${on ? 8 : 5.5}" class="d${t.kill ? ' k' : ''}" style="--c:${gcol(v)}"/><text x="${cx}" y="${Y(v) - (on ? 14 : 11)}" text-anchor="middle" class="vt${on ? ' on' : ''}${v === best ? ' best' : ''}" fill="${gcol(v)}">${v}</text>`}<text x="${cx}" y="${H - 2}" text-anchor="middle" class="xt">${t.n}트</text></g>`; }).join('');
    return `<section class="rlg"><h3>이 릴 내 점수 <small>${esc(nm)} · ${L.length}트 · 점을 누르면 그 트라이로${miss.length ? ' · 나머지 트라이 계산 중…' : ''}</small></h3><svg viewBox="0 0 ${W} ${H + 6}">${defs}${band}${grid}${seg.map(p => `<polyline points="${p.map(q => q.join(',')).join(' ')}" class="ln" stroke="url(#${gid})"/>`).join('')}${dots}</svg></section>`;
  }
  function bindReelLine(S) {
    if (!S.el || S._rlgB) return; S._rlgB = 1;
    const go = g => { const P = S.opt.pick; if (!P) return; const same = x => String(x.id) === String(P.cur), R = P.R.find(q => q.list.some(same)), t = R && R.list[+g.dataset.rlg]; if (!t || same(t)) return; const p = S.players.find(q => q.id === S.target); P.go(t.id, t.m, 'coach', p ? p.name : null); };
    S.el.addEventListener('click', e => { const g = e.target.closest && e.target.closest('[data-rlg]'); if (g && S.el.contains(g)) go(g); });
    S.el.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const g = e.target.closest && e.target.closest('[data-rlg]'); if (g) { e.preventDefault(); go(g); } });
  }
  /* 맨 위 요약 (밝은 파스텔): 링 2개(실행 · 기믹) + 가운데 총점 · 진도(파티 공동)는 따로 + 이번 판 한 줄 + 숫자 칩 + 점수 해설(펼치기) */
  const ROLE_KO = { T: '탱커', H: '힐러', D: '딜러' };
  function hero(S) {
    const A = S.A, sc = S.SC; if (!sc) return '';
    const rings = [['실행', sc.ex, '#4b3bd6'], ['기믹', sc.mc, '#e0782f']];
    const ring = (r, v, c) => { const L = 2 * Math.PI * r, f = v == null ? 0 : v / 100; return `<circle cx="100" cy="100" r="${r}" stroke="${c}26"/>${f > 0.005 ? `<circle cx="100" cy="100" r="${r}" stroke="${c}" style="stroke-dasharray:${(L * f).toFixed(1)} ${L.toFixed(1)}"/>` : ''}`; };
    // 한 줄: 전멸 원인 → 회초리 제목 순
    const pk = whipPick(S), dc = S.dc && !S.dc.err ? S.dc : null;
    let head = '', sub = '';
    // 개인 코칭이라 그 사람 얘기만: 본인이 죽었으면 그 사망, 아니면 가장 아쉬운 항목
    const myD = dc ? dc.D.filter(x => x.id === S.target) : [];
    if (myD.length) { const x = myD[0]; head = `${mmss(x.d.t)} 「${x.kb ? abName(S, x.kb.g) : x.d.by}」에 쓰러짐 · ${CAT[x.cat][0]}`; sub = x.why + (pk && pk.top.pts >= 3 ? ` · 점수로는 「${pk.top.k}」에서 가장 많이 잃음(−${Math.round(pk.top.pts)}점)` : ''); }
    else if (S.fight.kill) { head = '클리어! ' + (pk && pk.top.pts >= 3 ? `다음엔 「${pk.top.k}」만 챙기면 더 좋아요` : '크게 고칠 게 없는 판'); }
    else if (pk) { head = `가장 아쉬운 건 「${pk.top.k}」 (−${Math.round(pk.top.pts)}점)`; }
    const me = S.deaths.filter(d => d.id === S.target), tb = dc && roleOf(tjob(S)) === 'T' ? dc.big.filter(b => b.tankMit && b.tankMit.some(x => x.who === tname(S))) : [];
    const chips = [A && A.loss ? `💥 딜 손해 −${pct(A.loss.total / A.loss.tot, 1)}` : null, A ? `⏱ GCD 공백 ${Math.round(A.abc.idle / 1000)}초` : null, `☠ 사망 ${S.deaths.length}${me.length ? ` (나 ${me.length})` : ''}`,
      tb.length ? `🛡 탱버 생존기 ${tb.filter(b => b.tankMit.find(x => x.who === tname(S)).on.length).length}/${tb.length}` : null, A && A.posi && !A.posi.none ? `🧭 측후방 ${pct(A.posi.v, 0)}` : null].filter(Boolean);
    const pg = sc.prog || {}, pgTxt = pg.kill ? '클리어' : pg.pct != null ? `보스 HP ${Math.round(pg.pct * 10) / 10}%` : '-', pgW = pg.kill ? 100 : pg.pct != null ? Math.max(0, Math.min(100, 100 - pg.pct)) : 0;
    return `<div class="hero"><section class="ringc"><svg viewBox="0 0 200 200" width="190" height="190" style="font-family:inherit"><g transform="rotate(-90 100 100)" fill="none" stroke-linecap="round" stroke-width="17">${ring(82, rings[0][1], rings[0][2])}${ring(60, rings[1][1], rings[1][2])}</g>
        <text x="100" y="104" text-anchor="middle" font-size="40" font-weight="900" fill="currentColor" style="font-family:inherit">${sc.total}</text><text x="100" y="125" text-anchor="middle" font-size="13" font-weight="800" fill="#4b3bd6" style="font-family:inherit">${sc.grade}</text></svg>
        <div class="leg">${rings.map(r => `<div><i style="background:${r[2]}"></i><span>${r[0]} <small>${r[0] === '실행' ? '60%' : '40%'}</small></span><b>${r[1] == null ? '-' : r[1]}</b></div>`).join('')}
        <div class="prog" title="진도는 파티가 함께 만든 기록이라 개인 점수에는 넣지 않음" data-jsm="1"><span>진도 <small>파티 공동</small></span><u><i style="width:${pgW.toFixed(1)}%"></i></u><b>${esc(pgTxt)}</b></div>
        <button type="button" class="dtog">${downOn() ? '칠 수 없는 구간 빼지 않고 보기' : '칠 수 없는 구간 빼고 보기'}</button></div></section>
      <section class="story"><h3>이번 판 한 줄 <small>${esc(tname(S))} · ${esc(jobKo(tjob(S)))}</small></h3><h2>${esc(head || '분석하는 중…')}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}<div class="chips">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</div></section></div>`+scExplain(S)+reelLine(S);
  }
  /* 점수 해설(개인 코칭 맨 위 · 펼치기): 실행 항목 막대(역할별 비중) + 기믹 사건 목록(−15 · −30 · ±0) */
  function scExplain(S) {
    const sc = S.SC; if (!sc || !sc.parts) return '';
    const ex = sc.parts.filter(p => p.g === 'ex'), ev = sc.mev || [], neg = ev.filter(e => e.pts < 0), zero = ev.filter(e => !e.pts), zs = zero.slice(0, 8);
    const bc = v => v >= 80 ? '#4b3bd6' : v >= 55 ? '#c27c0e' : '#c8103a';
    const row = e => `<div class="ev"><span class="d${e.pts ? '' : e.lab === '같이 볼 장면' ? ' q' : ' z'}">${e.pts ? '−' + Math.abs(e.pts) : '±0'}</span><div><b>${esc(e.lab)}${e.n ? ` · ${esc(e.n)}` : ''}</b><small>${e.t != null ? mmss(e.t) + ' · ' : ''}${esc(e.why)}</small></div></div>`;
    return `<details class="scx"${S._scxOpen ? ' open' : ''}><summary><span>점수 해설</span><small>총점 ${sc.total} = 실행 ${sc.ex} × 60% + 기믹 ${sc.mc} × 40% · ${ROLE_KO[sc.role] || ''} 기준</small></summary>
      <div class="scg"><div class="box"><h4>실행 ${sc.ex} <small>${ROLE_KO[sc.role] || ''} 기준 · 괄호 = 비중</small></h4>
        ${ex.map(p => `<div class="it"><span>${esc(p.k === '시너지 맞추기' ? '시너지' : p.k)} <small>(${p.rw})</small></span><u><i style="width:${p.v}%;background:${bc(p.v)}"></i></u><b>${p.v}</b></div>`).join('')}
        <p class="note">쓸 기술이 없거나 해당 없는 항목은 빼고 비중을 다시 맞춤 · 배운 재사용 기술을 한 번도 안 썼으면 0번으로 셈 · DPS는 쓰러져 있던 시간도 포함한 전투 시간 기준</p></div>
      <div class="box"><h4>기믹 ${sc.mc} <small>100점에서 감점</small></h4>
        ${neg.length || zero.length ? neg.map(row).join('') + zs.map(row).join('') + (zero.length > zs.length ? `<p class="note">감점 없는 항목 ${zero.length - zs.length}개 더 있음</p>` : '') : '<p class="note">감점 항목 없음 — 기믹을 깔끔하게 처리함</p>'}
        <p class="note">실수 피격·실수 디버프 −15 · 기믹 실수로 쓰러짐 −30 · 같이 볼 장면 · 정석 디버프 · 다른 사람 실수에 휘말림 · 전멸이 시작된 뒤 사망은 감점 없음</p></div></div></details>`;
  }
  // 개요 맨 위 한 줄: 전멸·사망 원인 요약 (분석이 끝나면 다시 그림)
  function deathBrief(S) {
    if (!S.deaths.length) return '';
    if (!S.dc) { if (!S.dcBusy) loadDC(S).then(() => { if (DCT.has(S.tab)) render(S); }); return ''; }
    if (S.dc.err || !S.dc.D.length) return '';
    const { D, wipe } = S.dc, mine = D.filter(x => x.id === S.target);
    const line = x => `${mmss(x.d.t)} ${esc(x.name)} ${tag(x.cat)} <span class="meta">${esc(x.why)}</span>`;
    return `<section><h3>${wipe ? '전멸 원인' : '사망 원인'} <small><button type="button" data-go="death" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:22px;line-height:22px;padding:.5px 8px 0;font-size:12px">사망·전멸 자세히 →</button></small></h3>
      ${wipe ? `<p style="margin:0 0 6px">${line(wipe.first)}</p><p class="meta" style="margin:0">이어서 ${wipe.chain.slice(1).map(x => `${mmss(x.d.t)} ${esc(x.name)}`).join(' → ') || '-'} → 전멸</p>` : D.slice(0, 3).map(x => `<p style="margin:0 0 4px">${line(x)}</p>`).join('')}
      ${mine.length ? `<p style="margin:8px 0 0"><b>${esc(tname(S))}</b>: ${mine.map(line).join(' · ')}</p>` : ''}</section>`;
  }
  const zoneOf = S => (S.fight && S.fight.gameZone && S.fight.gameZone.name) || (S.R && S.R.zone && S.R.zone.name) || '';
  const nl = (S, ab) => window.JamNoteLink ? window.JamNoteLink.btns(zoneOf(S), ab) : '';
  const DCT = new Set(['sum', 'ps', 'pdmg', 'deep']);
  const CAT = { mech: ['기믹 실수', '#d6113f'], mit: ['경감 부족', '#7b4fd6'], heal: ['회복 여유가 있었음', '#e58a00'], alloc: ['회복 대상 배분', '#c27c0e'], over: ['피해량이 회복 한계를 넘음', '#5b6fd6'],
    tank: ['탱커 생존기 부족', '#2f6fe4'], burst: ['연속 피격', '#b45309'], q: ['종합 점검', '#8a8796'], etc: ['기타', '#6f6c78'] };
  const tag = c => `<span class="chip" style="background:${CAT[c][1]}">${CAT[c][0]}</span>`;
  const skOf = (S, x) => x.kb ? abName(S, x.kb.g) : x.d.by;
  const stag = (S, x) => `<span class="chip" style="background:${CAT[x.cat][1]};margin-left:10px" title="${esc(CAT[x.cat][0])}">${esc(window.JamNoteLink && window.JamNoteLink.label ? window.JamNoteLink.label(skOf(S, x)) : skOf(S, x))}</span>`;
  const waitDC = (S, tab) => { if (!S.dc) { loadDC(S).then(() => { if (S.tab === tab || DCT.has(S.tab)) render(S); }); return '<p class="loading">사망·피격 기록 분석하는 중…</p>'; } return null; };
  /* ---------- 사망·전멸 ---------- */
  function vDeath(S) {
    const w = waitDC(S, 'death'); if (w) return w;
    if (S.dc.err) return `<p class="err">분석 실패: ${esc(S.dc.err)}</p>`;
    const { D, wipe } = S.dc;
    if (!D.length) return '<section><h3>사망</h3><p class="empty">이 전투에서 아무도 죽지 않음.</p></section>';
    const cnt = {}; D.forEach(x => { cnt[x.cat] = (cnt[x.cat] || 0) + 1; });
    const wipeHtml = wipe ? `<section class="whip"><div class="wh"><span class="wtag">전멸 원인</span><span class="meta">파티 절반이 쓰러진 시점 ${mmss(wipe.t)}</span></div>
      <h3 class="whead">${mmss(wipe.first.d.t)} ${esc(wipe.first.name)} — 「${esc(skOf(S, wipe.first))}」에서 시작</h3><p class="wlead">${esc(wipe.first.why)}</p>
      <table class="wtab">${wipe.chain.map((x, i) => `<tr><td>${mmss(x.d.t)}${i ? ` <span class="meta">+${Math.round((x.d.t - wipe.chain[i - 1].d.t) / 1000)}초</span>` : ''}</td><td>${jobTag(x.job)}${esc(x.name)}</td><td>${stag(S, x)} <span class="meta">${esc(x.why)}</span></td></tr>`).join('')}</table></section>` : '';
    return `${wipeHtml}<section><h3>사망 ${D.length}번 <small>${Object.entries(cnt).map(([k, v]) => `${CAT[k][0]} ${v}`).join(' · ')}</small></h3>
      ${D.map(x => `<details class="ck ${x.cat === 'mech' ? 'bad' : x.cat === 'etc' ? 'ok' : 'warn'}"${x.id === S.target ? ' open' : ''}><summary><span class="ic">✕</span><span>${mmss(x.d.t)} · ${esc(x.name)}${stag(S, x)}</span><span class="v">${x.hpB != null ? Math.round(x.hpB) + '%' : ''}</span><span class="meta">${nl(S, x.kb ? abName(S, x.kb.g) : x.d.by)}${S.opt.replay && S.opt.replay.pos && Object.keys(S.opt.replay.pos).length ? `<button type="button" data-rp="${x.d.t}" style="border:1px solid var(--line,#dddbe2);background:var(--bg,#fff);border-radius:999px;padding:calc(1px + .14em) 8px;font:inherit;font-size:11.5px;line-height:normal;font-weight:700;cursor:pointer;margin-left:4px;color:#7b4fd6">리플레이</button>` : ''}</span></summary>
        <div class="bd"><p>${esc(x.why)}</p>
        <ul><li>그때 켜져 있던 경감·보호막: ${x.mit.length ? x.mit.map(a => esc(a.n)).join(' · ') : '<b style="color:#c8103a">없음</b>'}${x.en.length ? ` · 적 약화: ${x.en.map(esc).join(' · ')}` : ''}</li>
        ${x.bad.length ? `<li>붙어 있던 실수 디버프: ${x.bad.map(a => esc(a.n)).join(' · ')}</li>` : ''}
        <li>죽기 전 10초 맞은 공격: ${x.ev.length ? x.ev.slice(-8).map(h => `${mmss(h.t)} ${esc(abName(S, h.g))} ${num(h.amt)}${h.hpB != null ? ` <span class="meta">(맞기 전 ${Math.round(h.hpB)}%)</span>` : h.hpA != null ? ` <span class="meta">(맞은 뒤 ${Math.round(h.hpA)}%)</span>` : ''}`).join(' → ') : '기록 없음'}</li></ul></div></details>`).join('')}</section>
      <p class="meta">원인 판정: 기술 성격표로 실수인 공격·실수 디버프 = 기믹 실수(다른 사람의 징·디버프 폭발에 휘말린 경우는 대상자 쪽 실수) · 전체 공격(4명 이상)에 경감 없음/모자람 = 경감 부족 · 탱버에 생존기 없음 = 탱커 생존기 부족 · 3초 안에 3번 이상 = 연속 피격.
        회복 쪽은 죽기 전 8초를 봄: 파티가 받은 피해가 힐러 회복 한계(그 판 8초 최대 회복량)의 1.5배를 넘고 힐러가 계속 회복 중이었으면 「피해량이 회복 한계를 넘음」 · 힐러가 그 8초에 공격 GCD를 2번 이상 썼거나 쿨이 다 돈 회복 능력을 안 쓰고 남겼고(움직이며 비운 GCD는 여유로 안 셈) 마지막 공격이 최대 HP보다 작으며 직전 피격과 4초 이상 간격이면 「회복 여유가 있었음」 · 회복이 HP가 찬 다른 사람에게 넘쳤으면 「회복 대상 배분」 · 근거가 부족하면 「확인 필요」.</p>`;
  }
  /* ---------- 큰 공격과 경감 ---------- */
  function vMit(S) {
    const w = waitDC(S, 'mit'); if (w) return w;
    if (S.dc.err) return `<p class="err">분석 실패: ${esc(S.dc.err)}</p>`;
    const B = S.dc.big; if (!B.length) return '<section><h3>큰 공격</h3><p class="empty">전체 공격·큰 탱버로 잡힌 공격이 없음.</p></section>';
    const none = B.filter(b => !b.party.length && !b.en.length);
    const tb = B.filter(b => b.tankMit && b.tankMit.length), tbOk = tb.filter(b => b.tankMit.every(x => x.on.length));
    const rw = B.filter(b => b.raid), rwSh = rw.filter(b => b.shield >= 0.5);
    const timing = `<section><h3>탱커·힐러 타이밍</h3><div class="cards">
      <div class="card"><b>${tb.length ? `${tbOk.length}/${tb.length}` : '-'}</b><span>탱버에 생존기 켜고 받음</span><small>${tb.filter(b => !b.tankMit.every(x => x.on.length)).slice(0, 4).map(b => `${mmss(b.t)} ${esc(b.n)}(${b.tankMit.filter(x => !x.on.length).map(x => esc(x.who)).join(',')})`).join(' · ') || (tb.length ? '모두 생존기 있음' : '탱버 없음')}</small></div>
      <div class="card"><b>${rw.length ? `${rwSh.length}/${rw.length}` : '-'}</b><span>전체 공격 전에 보호막(절반 이상)</span><small>${rw.filter(b => b.shield < 0.5).slice(0, 4).map(b => `${mmss(b.t)} ${esc(b.n)} ${Math.round(b.shield * 100)}%`).join(' · ') || (rw.length ? '모두 보호막 있음' : '전체 공격 없음')}</small></div>
      <div class="card"><b>${rw.length ? `${rw.filter(b => b.party.length || b.en.length).length}/${rw.length}` : '-'}</b><span>전체 공격에 파티 경감·적 약화</span><small>앙갚음·견제·파티 경감 중 하나라도</small></div></div>
      <p class="meta" style="margin:0">탱버 = 1~2명만 맞은 큰 공격(탱커 포함). 보호막은 맞은 사람 절반 이상에게 걸려 있으면 '미리 걸었음'으로 셈.</p></section>`;
    return `${timing}<section><h3>큰 공격과 그때 켜 둔 경감 <small>전체 공격(4명 이상) ${B.filter(b => b.raid).length}번 · 큰 탱버 ${B.filter(b => !b.raid).length}번${none.length ? ` · <b style="color:#c8103a">경감 없이 맞은 것 ${none.length}번</b>` : ''}</small></h3>
      <table><tr><th>시간</th><th>공격</th><th class="n">맞은 사람</th><th class="n">1인 평균</th><th>켜져 있던 경감·보호막</th><th>적 약화</th><th>사망</th></tr>
      ${B.map(b => `<tr ${!b.party.length && !b.en.length ? 'style="box-shadow:inset 3px 0 0 #d6113f"' : ''}><td class="n">${mmss(b.t)}</td><td><b>${esc(b.n)}</b>${nl(S, b.n)}${b.raid ? '' : ` <span class="meta">탱버 · ${esc(b.who)}</span>`}${b.note ? ` <span class="chip" style="background:#2a8f5f">공략 노트: ${b.note === 'tb' ? '탱버 경감' : '경감 필요'}</span>` : ''}</td><td class="n">${b.hit}</td><td class="n">${num(b.avg)}</td>
        <td>${b.party.length ? b.party.map(esc).join(' · ') : b.en.length ? '<span class="meta">없음</span>' : '<b style="color:#c8103a">없음</b>'}</td><td>${b.en.length ? b.en.map(esc).join(' · ') : '-'}</td><td>${b.dead.length ? `<b style="color:#c8103a">${b.dead.map(esc).join(', ')}</b>` : ''}</td></tr>`).join('')}</table>
      <p class="meta">전체 공격은 맞은 사람 절반 이상에게 걸려 있던 경감만 셈(파티 경감). 적 약화 = 앙갚음·견제·정신 교란처럼 적이 주는 피해를 줄이는 것. 「공략 노트」 표시는 우리 공략에서 경감을 쓰라고 적어 둔 공격.</p></section>`;
  }
  /* ---------- 버프·디버프 ---------- */
  function vAura(S) {
    const P = S.P; const tt = P ? (tdata(P.R.buffs).totalTime || S.dur) : S.dur;
    const bf = P ? entries(P.R.buffs).map(a => ({ name: a.name, guid: a.guid, icon: a.abilityIcon || a.icon, up: (a.totalUptime || 0) / tt, n: a.totalUses, bands: a.bands || [] })).sort((a, b) => b.up - a.up) : [];
    const db = P ? entries(P.R.debuffs).map(a => ({ name: a.name, guid: a.guid, icon: a.abilityIcon || a.icon, up: (a.totalUptime || 0) / tt, n: a.totalUses, bands: a.bands || [] })).sort((a, b) => b.n - a.n) : [];
    const en = S.enemyAuras.slice().sort((a, b) => b.up - a.up);
    const bands = (b, c) => `<div class="bar" style="height:14px">${(b || []).map(x => `<u style="left:${((x.startTime - S.t0) / S.dur * 100).toFixed(2)}%;width:${Math.max(0.3, (x.endTime - x.startTime) / S.dur * 100).toFixed(2)}%;background:${c};border-radius:2px"></u>`).join('')}</div>`;
    const tbl = (rows, c, vuln) => rows.length ? `<table><tr><th>이름</th><th>켜져 있던 구간</th><th class="n">유지율</th><th class="n">횟수</th></tr>${rows.map(a => `<tr ${vuln && VULN.test(a.name) ? 'style="box-shadow:inset 3px 0 0 #d6113f"' : ''}><td><span class="ab">${auraImg(a)}${esc(a.name)}</span></td><td style="width:40%">${a.bands.length ? bands(a.bands, c) : bar(a.up, 1, c)}</td><td class="n">${pct(a.up)}</td><td class="n">${num(a.n)}</td></tr>`).join('')}</table>` : '<p class="empty">기록 없음</p>';
    return `<section><h3>버프 <small>${esc(tname(S))}에게 걸린 버프</small></h3>${tbl(bf, '#2e9e55')}</section>
      <section><h3>디버프 <small>${esc(tname(S))}에게 걸린 디버프 · 빨간 줄 = 기믹 실수로 붙는 것</small></h3>${tbl(db, '#d24545', 1)}</section>
      <section><h3>적에게 걸린 디버프 <small>도트·파티 시너지 유지율</small></h3>${tbl(en, '#7b68d6')}</section>`;
  }
  /* ---------- 시전 타임라인 ---------- */
  function vTl(S) {
    const A = S.A; if (!A) return '<p class="empty">시전 기록 없음</p>';
    const PX = 9, L = 150, W = L + Math.ceil(S.dur / 1000 * PX) + 20, nm = g => abName(S, g);
    const ogs = [...new Set(A.acts.filter(a => !a.gcd).map(a => a.g))].sort((a, b) => A.acts.filter(x => x.g === b).length - A.acts.filter(x => x.g === a).length);
    const lanes = [['GCD', A.acts.filter(a => a.gcd)], ...ogs.map(g => [nm(g), A.acts.filter(a => a.g === g)])];
    const RH = 26, top = 24, H = top + lanes.length * RH + 30;
    const X = t => L + t / 1000 * PX;
    let svg = `<svg width="${W}" height="${H}" role="img" aria-label="시전 타임라인">`;
    for (let t = 0; t <= S.dur; t += 10000) svg += `<line x1="${X(t)}" x2="${X(t)}" y1="${top - 6}" y2="${H - 20}" stroke="currentColor" opacity="${t % 60000 ? .05 : .15}"/>${t % 30000 ? '' : `<text x="${X(t)}" y="14" text-anchor="middle">${mmss(t)}</text>`}`;
    // 파티 시너지 구간(20초) 배경
    S.raid.forEach(r => { svg += `<rect x="${X(r.t)}" y="${top - 4}" width="${20 * PX}" height="${lanes.length * RH + 4}" fill="#e5a400" opacity=".09"><title>${esc(nm(r.id))} ${mmss(r.t)}</title></rect>`; });
    (S.down || []).forEach(d => { svg += `<rect x="${X(d.s)}" y="${top - 4}" width="${(d.e - d.s) / 1000 * PX}" height="${lanes.length * RH + 4}" fill="#8a8796" opacity=".18"><title>칠 수 없는 구간 ${mmss(d.s)}~${mmss(d.e)}</title></rect>`; });
    A.abc.gaps.forEach(g => { svg += `<rect x="${X(g.t)}" y="${top}" width="${g.d / 1000 * PX}" height="${RH - 6}" fill="#d6113f" opacity=".18"><title>GCD 공백 ${(g.d / 1000).toFixed(1)}초</title></rect>`; });
    lanes.forEach(([n, arr], i) => {
      const y = top + i * RH;
      svg += `<text x="8" y="${y + 15}">${esc(n.length > 14 ? n.slice(0, 13) + '…' : n)}</text><line x1="${L}" x2="${W}" y1="${y + RH - 3}" y2="${y + RH - 3}" stroke="currentColor" opacity=".06"/>`;
      arr.forEach(a => { const ct = (a.end || a.t) - a.t, w = i === 0 ? Math.max(4, (ct > A.abc.gcd ? ct : Math.min(A.abc.gcd, ct || A.abc.gcd)) / 1000 * PX - 2) : 6;
        // 마우스를 올리면 아이콘 + 기술 이름 (tlTip)
        const src = (/src="([^"]+)"/.exec(icon(S, a.g)) || [])[1] || '';
        svg += `<rect x="${X(a.t)}" y="${y + 3}" width="${w}" height="${RH - 9}" rx="3" fill="${i === 0 ? '#7b68d6' : BURST.has(a.g) ? '#e5a400' : '#3f7fd6'}" data-tn="${esc(nm(a.g))}" data-ti="${src}" data-tt="${mmss(a.t)}" data-tk="${i === 0 ? (RAISE.has(a.g) ? '부활 (GCD)' : 'GCD') : BURST.has(a.g) ? '버스트' : '능력'}" data-tc="${ct >= 1000 ? (ct / 1000).toFixed(1) : ''}" style="cursor:help"></rect>`; });
    });
    A.interrupted.forEach(x => { svg += `<text x="${X(x.t)}" y="${top + 15}" fill="#d6113f" style="fill:#d6113f;font-weight:900">✕<title>${mmss(x.t)} ${esc(nm(x.g))} 시전 끊김</title></text>`; });
    S.deaths.filter(d => d.id === S.target).forEach(d => { svg += `<line x1="${X(d.t)}" x2="${X(d.t)}" y1="${top - 6}" y2="${H - 20}" stroke="#d6113f" stroke-width="2"><title>사망 ${mmss(d.t)} · ${esc(d.by)}</title></line>`; });
    svg += '</svg>';
    const cnt = [...new Set(A.acts.map(a => a.g))].map(g => { const u = A.acts.filter(a => a.g === g); return { g, n: u.length, first: u[0].t, gcd: A.gcdSet.has(g) }; }).sort((a, b) => b.n - a.n);
    return `<section><h3>시전 타임라인 <small>${esc(tname(S))} · 보라 = GCD · 노랑 = 버스트 · 파랑 = 능력 · 빨간 칸 = GCD 공백 · 회색 = 칠 수 없는 구간 · ✕ = 시전 끊김 · 노란 배경 = 파티 시너지</small></h3><div class="tl">${svg}</div></section>
      <section><h3>기술별 사용 횟수</h3><table><tr><th>기술</th><th>종류</th><th class="n">횟수</th><th class="n">첫 사용</th></tr>${cnt.map(c => `<tr><td><span class="ab">${icon(S, c.g)}${esc(nm(c.g))}</span></td><td>${c.gcd ? 'GCD' : '능력'}</td><td class="n">${c.n}</td><td class="n">${mmss(c.first)}</td></tr>`).join('')}</table></section>`;
  }

  /* 점수 해설: 항목마다 '무엇을 쟀고 → 이 사람 값 → 몇 점' */
  function scoreWhy(S, A, sc) {
    const nm = g => abName(S, g), job = tjob(S);
    const line = p => {
      let how = '', mine = '';
      if (p.k === 'GCD 적용') { how = 'GCD 기술(공용 쿨 기술)을 쉬지 않고 누른 비율. 98% 이상 100점 · 90% 80점 · 80% 55점 · 60% 20점 · 40% 이하 0점 (사이는 비례).'; mine = `${pct(A.abc.up)} (GCD ${A.abc.n}번 × ${(A.abc.gcd / 1000).toFixed(2)}초 ÷ 실제 전투 ${mmss(A.abc.effDur)})${A.abc.raise || A.abc.raiseX ? ` · 부활 ${A.abc.raise}번${A.abc.raiseX ? `(+ 끊긴 부활 시전 ${A.abc.raiseX}번)` : ''}은 시전한 시간만큼 GCD를 쓴 것으로 셈` : ''}${A.abc.paraX ? ` · 마비·기절로 끊긴 시전 ${A.abc.paraX}번도 GCD를 쓴 것으로 셈` : ''}${A.abc.jailMs ? ` · 감옥에 갇힌 ${Math.round(A.abc.jailMs / 1000)}초(${A.abc.jailN}번) 뺌` : ''} · 빈 시간 약 ${(A.abc.idle / 1000).toFixed(0)}초${A.abc.gaps.length ? ` · 가장 긴 공백 ${A.abc.gaps.slice(0, 3).map(g => `${mmss(g.t)} ${(g.d / 1000).toFixed(1)}초`).join(', ')}` : ''}`; }
      else if (p.k === '재사용 기술') { const u = A.cds.reduce((a, c) => a + c.uses, 0), m = A.cds.reduce((a, c) => a + c.max, 0); how = '쿨이 돌 때마다 쓸 수 있었던 횟수 중 실제로 쓴 비율. 다 쓰면 100점 · 80% 75점 · 50% 40점 · 0%면 0점 (사이는 비례).'; mine = `${u} / ${m}번 (${pct(m ? u / m : 1, 0)}) · ${A.cds.map(c => `${nm(c.g)} ${c.uses}/${c.max}`).join(', ')}`; }
      else if (p.k === '기믹') { const ev = sc.mev || [], neg = ev.filter(e => e.pts < 0); how = '100점에서 사건마다 감점: 기술 성격표로 「실수」로 판정된 피격·실수 디버프·내게 찍힌 징·디버프 폭발에 남이 휘말림 −15 · 기믹 실수로 쓰러짐 −30. 같이 볼 장면·정석 디버프(기둥·쉐어처럼 공략대로 맞아 붙는 것)·다른 사람 실수에 휘말림·전멸이 시작된 뒤 사망은 감점 없음. 총점의 40%.'; mine = neg.length ? neg.map(e => `${e.t != null ? mmss(e.t) + ' ' : ''}${e.n || e.lab} ${e.pts}`).join(', ') : '감점 없음'; }
      else if (p.k === '탱버 생존기') { how = '1~2명만 맞은 큰 탱버를 생존기(경감)를 켜고 받은 비율.'; mine = A.tbm ? `${A.tbm.ok} / ${A.tbm.n}번${A.tbm.miss.length ? ' · 생존기 없이 받음: ' + A.tbm.miss.slice(0, 4).map(b => `${mmss(b.t)} ${b.n}`).join(', ') : ''}` : '-'; }
      else if (p.k === '파티 지원') { how = '기믹 실수가 아닌 사망마다 직전 8초를 봄: 회복 여유가 있었음(공격 GCD·빈 GCD·안 쓴 회복 능력이 있었고, 마지막 공격이 최대 HP보다 작고, 직전 피격과 4초 이상 간격) −10 · 회복 대상 배분(HP가 찬 사람에게 회복이 넘침) −5 · 피해량이 회복 한계를 넘음·같이 볼 장면은 감점 없음.'; mine = A.sup && A.sup.ev.length ? A.sup.ev.map(e => `${mmss(e.t)} ${e.who} ${CAT[e.cat] ? CAT[e.cat][0] : ''} ${e.pts}`).join(', ') : '감점 없음'; }
      else if (p.k === '생존') { how = '사망 0번 100점 · 1번 30점 · 2번 이상 0점. 전멸한 판은 전멸을 시작한 첫 사망(3초 안 간격으로 이어진 연쇄 사망의 맨 처음)까지 셈 · 그 뒤 연달아 쓰러진 건 안 셈.'; mine = (A.deaths.length ? A.deaths.map(d => `${mmss(d.t)} 「${d.by}」`).join(', ') : '사망 없음') + ((A.tail || []).length ? ` · 전멸 뒤 사망 ${A.tail.length}번(안 셈)` : ''); }
      else if (p.k === '시너지 맞추기') { const ok = A.align.filter(a => a.ok).length; how = '2분 버스트를 다른 파티원의 시너지(전투 연도·연환계 등) 앞뒤 10초 안에 썼는지.'; mine = `${ok} / ${A.align.length}번 맞춤 · ${A.align.map(a => `${mmss(a.t)} ${nm(a.g)} ${a.ok ? '○' : '✕'}`).join(', ')}`; }
      else if (p.k === '측후방') { how = '측면·후방 기술에 추가 위력이 붙은 비율(로그 값). 진북을 켜고 쓴 건 성공 · 기믹을 피하는 동안 놓친 건 반만 감점 · 방향 없는 보스는 안 셈.'; mine = `${A.posi.n - A.posi.bad.length} / ${A.posi.n}번 성공${A.posi.bad.some(r => r.half) ? ` · 기믹 중에 놓침 ${A.posi.bad.filter(r => r.half).length}번` : ''}`; }
      else if (p.k === '딜사이클') { how = '직업별 검사(콤보·핵심 버프 유지·버스트 구간 GCD·이어 써야 하는 기술) 항목들의 평균. 「분석」 탭 체크리스트에서 직업 항목을 보면 자세히 나옴.'; mine = A.jr.ck.map(c => `${c.title} ${pct(c.v, 0)}`).join(' · '); }
      else if (p.k === '오버힐') { how = 'GCD 힐(능력 힐·보호막 제외) 치유량 중 이미 찬 피에 들어간 비율. 오버힐 20% 이하 100점 · 40% 70점 · 60% 30점 · 80% 이상 0점.'; mine = `오버힐 ${pct(A.heal.over)}${HEALER.test(job) && A.heal.gcdOver != null ? ` · GCD 힐 오버힐 ${pct(A.heal.gcdOver)}` : ''}`; }
      else if (p.k === '도트 유지') { how = '지속 피해가 적에게 걸려 있던 비율(가장 낮은 것 기준). 95% 이상 100점 · 85% 75점 · 70% 40점 · 50% 이하 0점.'; mine = A.dots.map(d => `${d.name} ${pct(d.up)}`).join(', '); }
      return `<tr><td><b>${esc(p.k)}</b> <span class="meta">${p.g === 'ex' ? `실행 안 ${p.rw} · 총점의 ${p.w}%` : `총점의 ${p.w}%`}</span></td><td class="n"><b style="color:${p.v >= 80 ? '#1f8a55' : p.v >= 55 ? '#b86b00' : '#c8103a'}">${p.v}점</b></td><td><div>${esc(mine)}</div><div class="meta">${esc(how)}</div></td></tr>`;
    };
    const W = sc.parts.reduce((a, p) => a + p.w, 0);
    const E = sc.parts.filter(p => p.g === 'ex'), EW = E.reduce((a, p) => a + p.rw, 0);
    return `<section class="why"><h3>점수 해설 <small>총점 = 실행 60% + 기믹 40% · 실행은 ${ROLE_KO[sc.role] || ''} 기준 비중 · 없는 항목(쓸 기술이 없거나 해당 없는 것)은 빼고 비중을 다시 맞춤 · 진도(보스 남은 HP)는 파티 공동이라 넣지 않음</small></h3>
      <table class="wt">${sc.parts.map(line).join('')}</table>
      <p class="meta" style="margin:8px 0 0">실행: ${E.map(p => `${p.k} ${p.v}×${p.rw}`).join(' + ')} ÷ ${EW} = <b>${sc.ex}</b> · 총점: 실행 ${sc.ex}×0.6 + 기믹 ${sc.mc}×0.4 → <b>${sc.total}점</b> · 등급 S 90↑ · A 80↑ · B 65↑ · C 50↑ · D 그 아래</p></section>`;
  }

  /* ---------- 점수 (100점) ----------
   * 비중: GCD 적용 30 · 재사용 기술 20 · 기믹 처리 20 · 딜사이클 20 · 생존 15 · 시너지 맞추기 10 · 힐러는 오버힐 15 / 그 밖엔 도트 유지 5.
   * 없는 항목은 빼고 비율 맞춤 (합계로 나눔) */
  // 구간별 직선: 조금 모자란 건 조금만, 많이 모자랄수록 더 깎음 (한 번에 0점으로 떨어지지 않게)
  const pw = (v, pts) => { if (v >= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x0, y0] = pts[i]; if (v >= x0) return y0 + (v - x0) / (x1 - x0) * (y1 - y0); } return pts[pts.length - 1][1]; };
  const C_GCD = [[0.98, 100], [0.9, 80], [0.8, 55], [0.6, 20], [0.4, 0]], C_CD = [[1, 100], [0.8, 75], [0.5, 40], [0, 0]];
  const C_OH = [[0.8, 100], [0.6, 70], [0.4, 30], [0.2, 0]], C_DOT = [[0.95, 100], [0.85, 75], [0.7, 40], [0.5, 0]];
  const lin = (v, lo, hi) => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
  /* 기믹 점수: 100에서 사건마다 감점 — 실수 피격·실수 디버프·대상자 장판(내가 대상) −15 · 기믹 실수로 쓰러짐 −30
   *  감점 없음(±0, 보여 주기만): 확인 필요 · 정석 디버프 · 남의 징·디버프 폭발에 휘말림 · 기믹 실수가 아닌 사망 · 전멸이 시작된 뒤 사망 */
  const vOfC = (c, id) => (c && c.v && c.v.get && (c.v.get(id) || c.v.get(String(id)))) || null;
  function mechScore(S, A, id) {
    const dc = S.dc && !S.dc.err ? S.dc : null, ev = [], cut = S.wipeT != null ? S.wipeT : Infinity;
    const push = (pts, t, n, lab, why, k) => ev.push({ pts, t, n, lab, why: why || '', k: k || '' });
    if (A.mech) A.mech.forEach(m => {
      if (m.k === 'hit') { push(-15, m.t, m.n, '실수 피격', m.why || '피할 수 있던 공격에 맞음', 'hit'); if (!m.sure) ev[ev.length - 1].guess = 1; } // guess: 기술 성격표에 없어 「혼자 맞음」으로 추정한 것
      else if (m.k === 'spl') { if (m.vmiss) push(-15, m.t, m.n, '실수 피격', m.why || `대상자(${(m.car || []).join('·')}) 곁에 있다가 같이 맞음`, 'hit');
        else push(0, m.t, m.n, '대상자 쪽 실수', `대상자(${(m.car || []).join('·')})의 장판에 휘말림 — 대상자가 무리에서 빠져야 하는 기믹이라 감점 없음`, 'blame'); }
      else if (m.k === 'carry') { // 내게 찍힌 공격에 다른 사람이 휘말림: 기술 성격표가 그 사람들을 「각자 실수」로 봤으면 그쪽 몫
        const own = dc ? (dc.spl || []).filter(q => q.n === m.n && Math.abs(q.t - m.t) < 1500).flatMap(q => q.ex).filter(x => !dc.CL.some(c => c.n === m.n && Math.abs(c.t - m.t) <= 1500 && (vOfC(c, x) || {}).v === 'miss')) : [1];
        if (own.length) push(-15, m.t, m.n, '대상자 실수', `내게 찍힌 「${m.n}」에 ${(m.ex || []).join('·')}${(m.ex || []).length > 1 ? '이' : ''} 같이 맞음 — 대상자는 무리에서 떨어져야 함`, 'carry');
        else push(0, m.t, m.n, '정상', `내게 찍힌 「${m.n}」에 같이 맞은 사람은 각자 피해야 하는 공격으로 판정돼 그쪽 실수로 셈`, 'carry'); }
      else if (m.k === 'vuln') push(-15, m.t, m.n, '실수 디버프', `「${m.n}」 — 기믹을 놓쳤을 때 붙는 디버프`, 'vuln');
    });
    else { (A.onlyMe || []).forEach(x => { for (let i = 0; i < x.hits; i++) push(-15, null, x.name, '실수 피격', '파티에서 거의 혼자 맞은 공격', 'hit'); }); (A.vulns || []).forEach(x => { for (let i = 0; i < x.n; i++) push(-15, null, x.name, '실수 디버프', '기믹을 놓쳤을 때 붙는 디버프', 'vuln'); }); }
    if (dc) {
      (dc.CL || []).forEach(c => { if (c.t >= cut || !c.v) return; const v = vOfC(c, id); if (!v || v.v === 'miss') return;
        if (v.blame && v.blame.length) push(0, c.t, c.n, '대상자 쪽 실수', v.why, 'blame'); else if (v.v === 'q' || v.chk) push(0, c.t, c.n, '같이 볼 장면', `한 가지 실수로 단정하기 어려운 장면 (감점 없음) — ${v.why}`, 'q'); });
      ((dc.AU && dc.AU.get(id)) || []).filter(a => a.k === 'v' && a.std && a.s < cut).forEach(a => push(0, a.s, a.n, '정석 디버프', `「${a.by}」${JO(a.by, '을')} 공략대로 처리하며 붙는 디버프 — 감점 없음`, 'std'));
    }
    (A.deaths || []).forEach(d => { const x = dc && (dc.D || []).find(y => y.id === id && Math.abs(y.d.t - d.t) < 50);
      if (x && x.cat === 'mech' && x.own) {
        // 그 사망으로 이어진 실수 피격은 사망 하나로 합침
        let kn = x.kb ? abName(S, x.kb.g) : d.by; { const m = /^「([^」]+)」/.exec(x.why || ''); if (m && /^(공격|attack)$/i.test(kn || '')) kn = m[1]; } // 마지막 타격이 자동 공격이면 원인 기술 이름으로
        for (let i = ev.length - 1; i >= 0; i--) { const e = ev[i]; if (e.pts === -15 && e.t != null && e.t >= d.t - 4500 && e.t <= d.t + 300 && (e.n === kn || e.k === 'hit')) ev.splice(i, 1); }
        push(-30, d.t, kn, '기믹 실수로 사망', x.why, 'death');
      } else push(0, d.t, x && x.kb ? abName(S, x.kb.g) : d.by, x ? `사망 · ${(CAT[x.cat] || CAT.etc)[0]}` : '사망 · 원인 분석 전', x ? x.why : '사망 원인 분석 전', 'death0');
    });
    (A.tail || []).forEach(d => push(0, d.t, d.by, '전멸 뒤 사망', '전멸이 시작된 뒤 쓰러져 점수에 반영하지 않음', 'tail'));
    // 같은 순간 같은 공격의 감점 없는 항목은 하나만
    const seen = new Set(), out = ev.filter(e => { if (e.pts) return true; const k = e.lab + '|' + e.n + '|' + Math.round((e.t || 0) / 1500); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (a.t || 0) - (b.t || 0));
    return { v: Math.max(0, 100 + out.reduce((a, e) => a + e.pts, 0)), ev: out, n: out.filter(e => e.pts < 0).length, ns: out.filter(e => e.pts < 0 && !e.guess).length };
  }
  /* 점수 = 실행 60% + 기믹 40% · 진도(보스 남은 HP)는 파티 공동이라 따로 보여 주기만
   *  실행(역할별 비중 · 없는 항목은 빼고 비중 다시 맞춤): 탱커 GCD 적용 35 · 재사용 기술 25 · 탱버 생존기 25 · 딜사이클 15
   *                                                     힐러 GCD 적용 30 · 재사용 기술 20 · 오버힐(GCD 힐) 20 · 딜사이클 15 · 파티 지원 15
   *                                                     딜러 GCD 적용 35 · 재사용 기술 25 · 딜사이클 25 · 시너지 15
   *                                                     근딜(측후방을 정확히 잰 판) GCD 적용 30 · 재사용 기술 25 · 딜사이클 20 · 시너지 15 · 측후방 10 */
  const EX_W = { T: [['GCD 적용', 35], ['재사용 기술', 25], ['탱버 생존기', 25], ['딜사이클', 15]], H: [['GCD 적용', 30], ['재사용 기술', 20], ['오버힐', 20], ['딜사이클', 15], ['파티 지원', 15]],
    D: [['GCD 적용', 35], ['재사용 기술', 25], ['딜사이클', 25], ['시너지 맞추기', 15]],
    // 근딜: 측후방을 정확히 잰 판(해석기 12-23부터 · 10번 이상 쓴 판)만. 다른 딜러와 옛 기록은 위 D 그대로
    M: [['GCD 적용', 30], ['재사용 기술', 25], ['딜사이클', 20], ['시너지 맞추기', 15], ['측후방', 10]] };
  const gradeOf = t => t >= 90 ? 'S' : t >= 80 ? 'A' : t >= 65 ? 'B' : t >= 50 ? 'C' : 'D';
  function scoreOf(S, A, id) {
    const job = (S.players.find(p => p.id === id) || {}).job || '', role = roleOf(job) === 'T' ? 'T' : roleOf(job) === 'H' ? 'H' : 'D';
    const u = A.cds.reduce((a, c) => a + c.uses, 0), m = A.cds.reduce((a, c) => a + c.max, 0);
    const val = { 'GCD 적용': pw(A.abc.up, C_GCD), '재사용 기술': A.cds.length ? (m ? pw(u / m, C_CD) : 100) : null, '딜사이클': A.jr ? A.jr.v * 100 : null,
      '시너지 맞추기': A.align.length ? A.align.filter(a => a.ok).length / A.align.length * 100 : null, '탱버 생존기': A.tbm && A.tbm.n ? A.tbm.ok / A.tbm.n * 100 : null,
      '오버힐': A.heal ? pw(1 - (A.heal.gcdOver != null ? A.heal.gcdOver : A.heal.over), C_OH) : null, '파티 지원': A.sup ? A.sup.v : null, '측후방': A.posi && A.posi.exact && A.posi.use ? A.posi.sv * 100 : null };
    const ex = EX_W[val['측후방'] != null ? 'M' : role].filter(([k]) => val[k] != null && !isNaN(val[k])).map(([k, w]) => [k, w, Math.max(0, Math.min(100, val[k]))]);
    const W = ex.reduce((a, x) => a + x[1], 0), exV = W ? ex.reduce((a, x) => a + x[1] * x[2], 0) / W : 100;
    const mc = A.mc || mechScore(S, A, id), total = Math.round(exV * 0.6 + mc.v * 0.4);
    const parts = ex.map(([k, w, v]) => ({ k, w: Math.round(60 * w / (W || 1) * 10) / 10, rw: w, v: Math.round(v), g: 'ex' })).concat([{ k: '기믹', w: 40, rw: 40, v: Math.round(mc.v), g: 'mc' }]);
    const f = S.fight || {};
    return { total, grade: gradeOf(total), parts, ex: Math.round(exV), mc: Math.round(mc.v), mev: mc.ev, role, prog: { kill: !!f.kill, pct: f.fightPercentage != null ? f.fightPercentage : null } };
  }
  function summary(S, A, id) {
    const sc = scoreOf(S, A, id), me = S.dmgRows.find(r => r.id === id), f = S.fight, p = S.players.find(x => x.id === id) || {};
    return { id: S.code + ':' + S.fid + (S.win ? '@' + S.win.i : ''), code: S.code, fid: S.fid, at: S.R.startTime + f.startTime, boss: f.name, zone: window.JamZoneKo ? window.JamZoneKo((f.gameZone && f.gameZone.name) || '', f.name) : '',
      kill: !!f.kill, pct: f.fightPercentage, job: jobKo(p.job), dur: S.dur, eff: A.abc.effDur, score: sc.total, grade: sc.grade, parts: sc.parts, ex: sc.ex, mc: sc.mc,
      up: A.abc.up, deaths: A.deaths.length, tail: (A.tail || []).length, mist: A.mist, dps: me ? me.total / (S.dur / 1000) : null, rank: (S.rank.get(lc(p.name)) || {}).pct,
      partyDeaths: S.deaths.length, pDeaths: S.deaths.map(d => ({ t: d.t, who: d.name, by: d.by })).sort((x, y) => x.t - y.t), firstDeath: S.deaths.slice().sort((x, y) => x.t - y.t).map(d => ({ t: d.t, who: d.name, by: d.by }))[0] || null,
      myDeaths: A.deaths.map(d => ({ t: d.t, by: d.by })), mistNames: A.onlyMe.map(x => x.name).concat(A.vulns.map(x => x.name)), idle: A.abc.idle, downMs: A.abc.downMs, v: SUM_V };
  }
  const SC_KEY = 'jamkeon.review.scores4';  // 직업 판정 수정 전 점수는 버림(전투 원본은 저장돼 있어 다시 계산해도 FFLogs 사용량 거의 없음)
  /* 점수 규칙 버전 — 점수 계산이 바뀌면 올림 → 저장해 둔 예전 점수는 버리고 다시 계산
   *   SCORE_V: ACT 점수(대시보드 jamkeon.act.scores · 트라이 비교 jamkeon.act.cmp4) · SUM_V: FFLogs 점수 요약
   *   8 / 3: 분석 순서로 남의 점수가 바뀌던 것 · 전멸 시작 사망 · 전멸 뒤 피격 · 기믹 실수 사건 단위 · 모든 화면 같은 경로
   *   9 / 4: 새 점수 체계(실행 60% + 기믹 40% · 역할별 실행 비중 · 힐러 파티 지원 · 디버프 대상자 폭발 · 정석 디버프 · 배운 쿨기 0회 · 전체 시간 DPS)
   *   12: 대상 지정 기믹에 여럿이 맞았을 때 자리 기록(누가 다가갔나)과 공략 기준으로 실수한 사람을 정함 */
  const SCORE_V = 14, SUM_V = 5;
  const scAll = () => { try { return JSON.parse(localStorage.getItem(SC_KEY) || '{}'); } catch (e) { return {}; } };
  const scGet = () => { const m = scAll(), o = {}; Object.keys(m).forEach(k => { if (m[k] && (m[k].v || 0) >= SUM_V) o[k] = m[k]; }); return o; };
  const scPut = x => { try { const m = scGet(); m[x.id] = x; localStorage.setItem(SC_KEY, JSON.stringify(m)); } catch (e) {} pushLater(); };
  /* 분석 점수를 비공개 저장소(survival_diary_data/ffscores.json)에도 둬서 다른 PC에서도 보이게 (관리자 로그인 때만) */
  const SYNC = 'ffscores.json', DD = () => window.JamAdmin && window.JamAdmin.on && window.JamAdmin.data;
  let pushT = null, pulled = null;
  function pushLater() {
    clearTimeout(pushT); if (!DD()) return;
    pushT = setTimeout(async () => { try { const r = await DD().getJson(SYNC).catch(() => null); const m = Object.assign({}, (r && r.m) || {}, scGet()); await DD().put(SYNC, JSON.stringify({ v: 1, m }), '회초리 분석 점수 동기화'); } catch (e) {} }, 5000);
  }
  // 저장소에만 있는 점수를 이 PC로 가져옴. 새로 가져온 개수를 돌려줌
  function pull() {
    if (pulled) return pulled;
    if (!DD()) return Promise.resolve(0);
    pulled = (async () => {
      try {
        const r = await DD().getJson(SYNC); const rm = (r && r.m) || {}, m = scGet(); let n = 0;
        Object.entries(rm).forEach(([k, v]) => { if (!v || (v.v || 0) < SUM_V) return; if (!m[k] || (v.v || 0) > (m[k].v || 0)) { m[k] = v; n++; } }); // 예전 규칙 점수는 안 가져옴
        if (n) localStorage.setItem(SC_KEY, JSON.stringify(m));
        if (Object.keys(m).length > Object.keys(rm).length) pushLater(); // 이 PC에만 있던 점수는 올림
        return n;
      } catch (e) { pulled = null; return 0; }
    })();
    return pulled;
  }
  // 화면 없이 분석만 (대시보드 일괄 분석용): 내 캐릭터 기준 요약
  /* 파티 피드백용 한 판 요약(digest): 사망·기믹 피격(맞은 자리)·큰 공격 경감·시너지·사람별 점수/동선 — 릴 전체를 모아 칭찬스티커·오답노트를 만듦 */
  async function digest(o) {
    const S = { opt: { gql: o.gql, cfg: o.cfg || { name: '' }, src: o.src || 'act', replay: o.replay }, code: o.code, fid: o.fid || 1, pc: new Map(), diag: {}, party: {} };
    await loadBase(S); await loadTime(S, false); await prepScore(S);
    const dc = S.dc && !S.dc.err ? S.dc : null, role = new Map(S.players.map(p => [p.id, roleOf(p.job)])), nmOf = new Map(S.players.map(p => [p.id, p.name]));
    const pos = (o.replay && o.replay.pos) || {};
    const PK = id => (o.replay && o.replay._num2act && o.replay._num2act[id]) || id;
    const pAt = (id, t) => { const P = pos[PK(id)]; if (!P || !P.length) return null; let b = null; for (const q of P) { if (q[0] * 1000 > t) break; b = q; } return b; };
    const AUTO = /^(공격|사격|attack|shot|auto-?attack|평타|combined dots|지속 피해.*|unknown_.*|빛의 치유|요정의 속삭임|빛의 순환|요정의 빛|embrace|whispering dawn|fey illumination)$/i; // 끝 몇 개 = 학자 요정(펫) 힐이 맞은 것처럼 잡히는 경우
    // 피할 수 있던 피격(1~2명만 · 탱커만 맞은 것 제외)과 그 순간 맞은 사람의 자리: 무리에서 떨어져 있었나(far) / 무리 안이었나(pack)
    const pain = new Map();
    const pg = n => pain.get(n) || pain.set(n, { n, hits: 0, deaths: 0, casts: 0, far: 0, pack: 0, ts: [], who: {} }).get(n);
    if (dc) {
      dc.CL.forEach(c => {
        if (AUTO.test(String(c.n || '').trim())) return;
        const mi = missIds(c, id => role.get(id)); if (!mi.length) return;
        const g = pg(c.n); g.casts++; g.hits += mi.length; g.ts.push(c.t);
        mi.forEach(tid => {
          const wp = S.players.find(p => p.id === tid); if (wp) g.who[wp.name] = (g.who[wp.name] || 0) + 1;
          const me = pAt(tid, c.t); if (!me) return;
          const oth = S.players.filter(p => p.id !== tid).map(p => pAt(p.id, c.t)).filter(q => q && (q[4] == null || q[4] > 0)); if (oth.length < 3) return;
          const cx = oth.reduce((a, q) => a + q[1], 0) / oth.length, cy = oth.reduce((a, q) => a + q[2], 0) / oth.length;
          const ds = oth.map(q => Math.hypot(q[1] - cx, q[2] - cy)).sort((a, b) => a - b), med = ds[Math.floor(ds.length / 2)], d = Math.hypot(me[1] - cx, me[2] - cy);
          if (d > Math.max(6, med * 2)) g.far++; else g.pack++;
        });
      });
      dc.D.forEach(x => { if (x.cat === 'mech') { const n = x.kb ? abName(S, x.kb.g) : x.d.by; if (AUTO.test(String(n || '').trim())) return; const g = pg(n); g.deaths++; if (x.name) g.who[x.name] = (g.who[x.name] || 0) + 1; if (!g.ts.length) g.ts.push(x.d.t); } });
    }
    // 공략 카드에 이름이 안 나오는 공격(쫄·부가 피해 등) → 같은 시간대(앞 12초·뒤 6초)에 나온, 카드에 있는 공격 이름으로 이어 줌 (예: 「피 빨기」 → 그 패턴의 카드)
    const al = {};
    try { const NL = window.JamNoteLink, rid = NL && dc && NL.raidOf(zoneOf(S)); if (rid) {
      const ok = new Map(), lk = n => ok.has(n) ? ok.get(n) : ok.set(n, !!NL.cardOf(rid, n)).get(n), L = dc.CL.filter(c => !AUTO.test(String(c.n || '').trim()));
      const want = new Set([...pain.keys(), ...dc.big.map(b => b.n), ...(dc.spl || []).map(q => q.n)]);
      want.forEach(n => { if (!n || lk(n)) return;
        const ts = L.filter(c => c.n === n).map(c => c.t).concat((pain.get(n) || { ts: [] }).ts), vote = new Map();
        ts.forEach(t => { let best = null, bd = 1e9; L.forEach(c => { if (c.n === n || !lk(c.n)) return; const dt = t - c.t; if (dt > 12000 || dt < -6000) return; const w = dt >= 0 ? dt : -dt * 2; if (w < bd) { bd = w; best = c.n; } }); if (best) vote.set(best, (vote.get(best) || 0) + 1); });
        const top = [...vote].sort((a, b) => b[1] - a[1])[0]; if (top) al[n] = top[0]; });
    } } catch (e) {}
    const W = bursts(S);
    const live = Math.max(1, S.dur - (S.downMs || 0));
    const players = [];
    for (const p of S.players) {
      try {
        const r = await scorePlayer(S, p.id), P = r.P, A = r.A, sc = r.SC, d = S.dmgRows.find(q => q.id === p.id);
        // 동선: 살아 있는 동안 분당 이동 거리
        let mv = null; { const Q = (pos[PK(p.id)] || []).filter(q => q[4] == null || q[4] > 0); if (Q.length > 5) { let L = 0; for (let i = 1; i < Q.length; i++) { const s = Math.hypot(Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]); if (s < 30) L += s; } const sec = (Q[Q.length - 1][0] - Q[0][0]); if (sec > 20) mv = L / (sec / 60); } }
        // 시너지: 이 사람이 쓴 시너지 중 첫 시너지와 4초 안에 맞춘 비율
        const mine = W.flatMap(w => w.u.filter(r => r.src === p.id).map(r => r.t - w.u[0].t)), miss = W.reduce((a, w) => a + w.miss.filter(r => r.src === p.id).length, 0);
        // 탱커: 큰 탱버를 생존기 켜고 받은 수
        const tb = dc ? dc.big.filter(b => b.tankMit && b.tankMit.some(x => x.who === p.name)) : [], tbOk = tb.filter(b => b.tankMit.some(x => x.who === p.name && x.on.length)).length;
        let tu = null; try { if (window.JamTutor && window.JamTutor.brief && dc) { S.target = p.id; S.P = P; S.A = A; S.SC = sc; tu = window.JamTutor.brief(S, tuApi); } } catch (e) { console.warn('[digest] tutor', p.name, e && e.message); }
        players.push({ tu, name: p.name, job: jobKo(p.job), jc: p.job, role: roleOf(p.job), score: sc.total, grade: sc.grade, parts: (sc.parts || []).map(x => ({ k: x.k, v: x.v })), up: A.abc.up, deaths: A.deaths.length, tail: A.tail.length, ...(A.posi && A.posi.exact && A.posi.use ? { psv: A.posi.sv } : {}),
          ex: sc.ex, mc: sc.mc, mist: A.mist, mistS: A.mc ? A.mc.ns : null, dps: d ? d.total / (S.dur / 1000) : null, mv, syn: mine.length, synOk: mine.filter(v => v <= 4000).length, synLead: mine.filter(v => v === 0).length, synMiss: miss, tb: tb.length, ...(() => { const B2 = dc ? dc.big.filter(b => !b.raid && b.ext) : [], E2 = dc && dc.EXT ? dc.EXT.find(x => x.name === p.name) : null; const T2 = dc && dc.TMU ? dc.TMU.find(x => x.name === p.name) : null; return { tmU: T2 ? T2.use : 0, tmC: T2 ? T2.can : 0, tmSk: T2 ? T2.sk : [], tbAll: B2.length, extTb: B2.filter(b => b.ext.includes(p.name)).length, ext: E2 ? E2.n : 0, extSk: E2 ? E2.sk : [] }; })(), tbOk, rz: (() => { const rp = o.replay && (o.replay.players || []).find(q => String(q.id) === String(PK(p.id))); return rp ? (rp.casts || []).filter(c => /^(레이즈|부활|소생술|버레이즈|어센드|에게이로|raise|resurrection|ascend|egeiro|verraise)$/i.test(String(c[2] || '').trim())).length : 0; })() });
      } catch (e) {}
    }
    // ACT 기록은 효과를 누가 걸었는지 없음 → 효과가 시작된 때 같은 이름의 기술을 쓴 사람을 시전자로 봄
    const byOf = b => { if ((b.by && b.by.length) || !b.raid || !o.replay || !b.party || !b.party.length) return b.by || [];
      const RP = o.replay.players || [], out = new Map();
      b.party.forEach(bn => { let s0 = null; RP.forEach(q => (q.buffs || []).forEach(a => { if (a.n !== bn) return; (a.b || []).forEach(r => { if (b.t >= r[0] - 250 && b.t <= r[1] + 250 && (s0 == null || r[0] > s0)) s0 = r[0]; }); }));
        if (s0 == null) return; let who = null, dt = 1e9, gid = '';
        RP.forEach(q => (q.casts || []).forEach(c => { const nm = String(c[2] || '').trim(); if (nm !== bn) return; const d = Math.abs(c[0] - s0); if (d <= 2500 && d < dt) { dt = d; who = q.name; gid = 'a' + c[1]; } }));
        if (who) out.set(who + '|' + bn, [who, bn, gid]); });
      return [...out.values()]; };
    const half = Math.ceil((S.players.length || 8) / 2);
    return { v: 6, al, id: o.code, kill: !!S.fight.kill, pct: S.fight.fightPercentage, dur: S.dur, size: S.players.length,
      deaths: dc ? dc.D.map(x => ({ t: x.d.t, cat: x.cat, sk: x.kb ? abName(S, x.kb.g) : x.d.by, n: x.n, name: x.name, role: role.get(x.id) || 'D' })) : S.deaths.map(d => ({ t: d.t, cat: 'etc', sk: d.by, n: 0, name: d.name, role: role.get(d.id) || 'D' })),
      wipe: dc && dc.wipe ? { t: dc.wipe.t, sk: dc.wipe.first.kb ? abName(S, dc.wipe.first.kb.g) : dc.wipe.first.d.by, cat: dc.wipe.first.cat, chain: dc.wipe.chain.length } : null,
      timeout: !S.fight.kill && S.deaths.length < half,
      mc: (() => { const M = {}, last = {}; const er = (o.replay && o.replay.er) || []; if (er.length) { er.forEach(r => { const n = String(r[1] || '').trim(); if (!n || AUTO.test(n)) return; const t = Math.round(r[0]); if (last[n] != null && t - last[n] <= 1500) return; last[n] = t; (M[n] = M[n] || []).push(t); }); } else if (dc) dc.CL.forEach(c => { if (AUTO.test(String(c.n || '').trim())) return; (M[c.n] = M[c.n] || []).push(Math.round(c.t)); }); return Object.entries(M); })(),
      pain: [...pain.values()].map(g => ({ n: g.n, hits: g.hits, deaths: g.deaths, casts: g.casts, far: g.far, pack: g.pack, who: g.who, t: g.ts.length ? Math.min(...g.ts) : null })),
      big: dc ? dc.big.map(b => ({ n: b.n, t: b.t, raid: b.raid, hit: b.hit, party: b.party, by: byOf(b), en: b.en, shield: b.shield, dead: b.dead.length, tankNoMit: b.tankMit ? b.tankMit.filter(x => !x.on.length).length : 0 })) : [],
      burst: { n: W.length, synced: W.filter(w => !w.miss.length && w.u.every(r => r.t - w.u[0].t <= 4000)).length, late: W.reduce((a, w) => a + w.u.filter(r => r.t - w.u[0].t > 4000).length, 0), miss: W.reduce((a, w) => a + w.miss.length, 0) },
      spl: dc && dc.spl ? dc.spl.map(q => ({ n: q.n, t: q.t, c: q.carN, x: q.exN, d: q.deadN })) : [],
      healDeaths: dc ? dc.D.filter(x => x.cat === 'heal').length : 0, live, players, nm: [...nmOf.values()] };
  }
  // 파티 피드백 화면에 넘겨 주는 도구들
  const tuApi = { mechEvents, deathSplit, esc, mmss, num, pct, jobTag, roleOf, jobKo, ROLE_C, JO, zoneOf: S => zoneOf(S), nl: (S, n) => nl(S, n), render: S => render(S), swap: S => swap(S), abName: (S, g) => abName(S, g), icon: (S, g) => icon(S, g), loadDC: S => loadDC(S), tname, tjob, lvOf: S => lvOf(S), bursts: S => bursts(S), CAT, FORCED, VULN, BURST, HEALER, RBUF, gdSet: S => gdSet(S) };
  const fbApi = { mechEvents, deathSplit, esc, mmss, num, pct, jobTag, jobIc, roleOf, jobKo, ROLE_C, digest, zoneOf: S => zoneOf(S), nl: (S, n) => nl(S, n), render: S => render(S), swap: S => swap(S), JO };
  async function analyzeOnly(opt) {
    const S = { opt, code: opt.code, fid: opt.fid, pc: new Map(), diag: {} };
    await loadBase(S); await loadTime(S, false);
    // 파티 점수(대시보드·트라이 비교)는 「나」를 못 찾아도(다른 PC에서 다른 캐릭터로 저장한 판) 파티원 전원 점수를 냄 — 그땐 아무도 「나」로 표시하지 않음
    const me0 = S.players.find(p => lc(p.name) === lc(opt.cfg.name)), me = me0 || (opt.party ? S.players[0] : null); if (!me) return null;
    const r = await scorePlayer(S, me.id), A = r.A; // 전투 화면과 같은 경로 (피격 기록·플레이어 기록 같은 방식)
    const x = summary(S, A, me.id);
    if (opt.party) {  // 파티원 전원 점수도 (트라이 비교용)
      x.party = [];
      for (const p of S.players) {
        try {
          const q = p.id === me.id ? r : await scorePlayer(S, p.id), Ap = q.A, sc = q.SC, d = S.dmgRows.find(z => z.id === p.id);
          x.party.push({ id: p.id, name: p.name, job: jobKo(p.job), role: roleOf(p.job), me: !!me0 && p.id === me.id, score: sc.total, grade: sc.grade, parts: sc.parts, ex: sc.ex, mc: sc.mc, up: Ap.abc.up, deaths: Ap.deaths.length, tail: Ap.tail.length,
            mist: Ap.mist, dps: d ? d.total / (S.dur / 1000) : null });
        } catch (e) {}
      }
      x.v = 4;  // 4: 직업 바꾼 사람(같은 이름의 여러 캐릭터)을 한 사람으로 묶어 직업 판정
    }
    x.sv = SCORE_V; x.dur = S.dur;
    if (opt.keepS) Object.defineProperty(x, '_S', { value: S, enumerable: false }); // 시험용(화면 없이 판정 근거 보기)
    if (!opt.noStore) scPut(x); return x;
  }
  // ACT 한 판 점수 (대시보드·트라이 비교 공용) — 전투 화면(act-fight.js)과 똑같이 피격·위치 기록(replay)까지 넘겨 같은 점수가 나오게
  const scoreAct = (sum, meName, keepS) => analyzeOnly({ code: sum.id, fid: 1, gql: window.JamActFight.build(sum), cfg: { name: meName || '' }, party: true, noStore: true, src: 'act', replay: sum, keepS });
  window.JamFight = { _scorePlayer: (S, id) => scorePlayer(S, id), open, analyzeOnly, scoreAct, deathSplit, mechEvents, SCORE_V, ACT_SC: 'jamkeon.act.scores', scores: scGet, pull, digest, glass, glassMove, fbApi };
})();
