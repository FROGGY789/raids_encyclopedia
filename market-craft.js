/* market-craft.js — 💰 장터 「⚒️ 제작 수익」(2단계) + 「⛏️ 채집」(4단계, 같은 화면 틀)
 *
 * 채집 = 캐서 바로 팔면 남는 돈(1개) = 판매가 × (1 − 판매세). 채집템은 시장 판매량이 수천~수만 개라
 *   「하루 벌이(남는 돈 × 시장 하루 판매량)」가 혼자 벌 수 있는 돈과 너무 달라서 빼고, 대신 「하루 n개 팔림」을 보여 줌
 * 데이터: data/gather-all.json + gather-all-d{0..31}.json (재료 없음)
 *
 * 「🪙 교환」(5단계) = 위쪽 스위치로 두 화면 (원본 exchange · exchangeCraft 와 같은 식)
 *   교환템 팔기: 화폐 1개당 = 개당 남는 돈 × 받는 개수 ÷ 교환가          data/exchange.json (+ -d{n}, 교환 장소 sources)
 *   교환 재료로 만들기: 화폐 1개당 = 1개 남는 돈 × 결과 개수 ÷ 드는 화폐   data/exchangeCraft-{nq|hq|all}.json (레벨은 제작 설정)
 *
 * market.js 가 제작 탭을 처음 열 때 받음. 계산은 원본(don_duruwa web/main.js compute · applyMakes · loadLive)과 같은 식:
 *   남는 돈(1개) = 판매가 × (1 − 판매세) − 재료비(1개)      수익률 = 남는 돈 ÷ 재료비      하루 잠재 이익 = 남는 돈 × 하루 판매량
 * 데이터: data/craft-{nq|hq|all}.json (순위표) + data/craft-…-d{0..31}.json (상세, 누를 때만)
 * ⚡ 지금 시세: Universalis 에서 그 템 · 재료 매물만 바로 다시 받음
 */
(function () {
  'use strict';
  const SHARDS = 32, HQ_OFF = 10000000, UNI = 'https://universalis.app/api/v2';
  const QK = { NQ: 'nq', HQ: 'hq', '통합': 'all' };
  const CATS_C = [['all', '전체'], ['가구', '가구'], ['장비', '장비'], ['재료', '재료'], ['소모품', '소모품'], ['기타', '기타']];
  const SORTS_C = [['net', '💰 많이 남는 순'], ['margin', '📈 수익률 순'], ['daily', '⏱ 하루 벌이 순']];
  const ICON_C = { 가구: '🪑', 재료: '🧱', 소모품: '🍲', 기타: '📦', 무기: '⚔️', 방어구: '🛡️', 액세서리: '💍', 도구: '🔨', 장비: '🎽' };
  // 채집: 원본 GATHER_CATS (일반 = 언제든 · 시간 한정 = 정해진 시간에만 · 크리스탈)
  const CATS_G = [['all', '전체'], ['일반', '언제든'], ['시간 한정', '시간 한정'], ['크리스탈', '크리스탈']];
  const SORTS_G = [['net', '💰 개당 많이 남는 순'], ['perDay', '🔥 잘 팔리는 순']];
  const DAILY_TIP = '시장 전체 하루 판매량 × 1개당 남는 돈이에요. 다른 판매자랑 나눠 팔기 때문에 실제로 버는 돈은 이보다 적어요. 얼마나 큰 시장인지 비교하는 순위용 숫자로 보세요.';
  const ICON_G = { 일반: '⛏️', '시간 한정': '⏰', 크리스탈: '💎' };
  // 교환: 화폐 종류(원본 EXCHANGE_CATS) · 처음엔 팔기=군표, 만들기=제작자·채집가 화폐부터 (화폐마다 값어치가 달라서)
  const CATS_X = [['군표', '군표'], ['제작자·채집가 화폐', '제작자·채집가 화폐'], ['알라그 석판', '알라그 석판'], ['기타 화폐', '기타 화폐'], ['all', '전체']];
  const CATS_XC = CATS_X.filter(c => c[0] !== '기타 화폐');
  const SORTS_X = [['perCur', '🪙 화폐 1개당 많이 남는 순'], ['net', '💰 개당 많이 남는 순'], ['perDay', '🔥 잘 팔리는 순']];
  const ICON_X = { 군표: '🎖', '제작자·채집가 화폐': '🪙', '알라그 석판': '🔷', '기타 화폐': '🎟' };
  const curShort = c => String(c || '').replace(/용 화폐: /, ' ').replace(/^알라그 석판: (.+)$/, '석판($1)');
  // 목록 초록 칸용 아주 짧은 화폐 이름 (쿠로의 상장: 금상 → 금상)
  const curTiny = c => { const t = curShort(c); const i = t.lastIndexOf(': '); return i >= 0 ? t.slice(i + 2) : t; };
  const perTxt = v => v == null || !isFinite(v) ? '-' : (v < 0 ? '−' : '') + (Math.abs(v) >= 100 ? gil(Math.abs(v)) : Math.abs(v) >= 10 ? Math.abs(v).toFixed(1) : Math.abs(v).toFixed(2));
  const MKEY = 'jamkeon.mkt.make';
  const perDayTxt = v => !v ? '0' : v >= 10 ? gil(v) : v >= 1 ? v.toFixed(1) : v.toFixed(2);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gil = v => v == null || !isFinite(v) ? '-' : Math.round(v).toLocaleString('ko-KR');
  const sgn = v => v == null ? '-' : (v > 0 ? '+' : v < 0 ? '−' : '') + gil(Math.abs(v));
  const pct = v => v == null || !isFinite(v) ? '-' : (v >= 1000 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(0)) + '%';
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const choKey = k => { let o = ''; for (const ch of k) { const c = ch.charCodeAt(0); o += c >= 0xac00 && c <= 0xd7a3 ? CHO[((c - 0xac00) / 588) | 0] : ch; } return o; };
  const JJ = { 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
  const skey = s => String(s).toLowerCase().replace(/\s/g, '').replace(/[ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ]/g, c => JJ[c]);
  // 원본 데이터 문장(반말 · 개굴)을 우리 말투(~요)로
  const YO = { 팔렸다: '팔렸어요', 올려라: '올리세요', 뺐다: '뺐어요', 넣었다: '넣었어요', 난다: '나요', 밀린다: '밀려요', 남는다: '남아요', 한다: '해요', 있다: '있어요', 없다: '없어요', 잡았다: '잡았어요', 판다: '팔아요', 봐라: '보세요', 떨어졌다: '떨어졌어요', 정도다: '정도예요', 이득이다: '이득이에요', 나온다: '나와요', 캔다: '캐요', 된다: '돼요', 해라: '하세요', 사라: '사세요', 팔아라: '파세요', 기다려라: '기다리세요', 쌌다: '쌌어요', 비싸다: '비싸요', 싸다: '싸요', 많다: '많아요', 적다: '적어요', 걸린다: '걸려요', 오른다: '올라요', 내린다: '내려요' };
  const yo = t => t.replace(/([가-힣]+)(?=[.!?)]|\s*$|\s*[·(—])/g, w => YO[w] || (/[았었였]다$/.test(w) ? w.slice(0, -1) + '어요' : /(이)다$/.test(w) && w.length > 2 ? w.slice(0, -1) + '에요' : w));
  const tidy = s => yo(String(s == null ? '' : s).replace(/\s*개굴(?=[.!,)·\s]|$)/g, ''));

  const css = `
.mkc{--good:#1f9d55;--goodbg:#e3f6ea;--bad:#d93d42;--badbg:#fde8e8;--warn:#b86e00;--warnbg:#fff1d6;--info:#3a5bd9;--infobg:#e7ecff;--soft:#f4f2fa}
.mkc .hero{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(0,1fr));gap:12px;margin-bottom:14px}
.mkc .hero>div{padding:18px 20px;min-width:0}
.mkc .hero .k{font-size:12.5px;font-weight:600;color:var(--sub)}
.mkc .hero .v{font-size:28px;font-weight:750;letter-spacing:-.04em;margin-top:6px;font-variant-numeric:tabular-nums;line-height:1.1}
.mkc .hero .v small{font-size:14px;font-weight:600;color:var(--sub);margin-left:3px}
.mkc .hero .d{font-size:12.5px;font-weight:500;color:var(--sub);margin-top:6px;line-height:1.45}
.mkc .best{background:linear-gradient(135deg,#2b2350,#4b3bd6)!important;color:#fff;cursor:pointer;border:0!important}
.mkc .best .k,.mkc .best .d{color:#d9d3ff}
.mkc .best .nm{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:19px;font-weight:700;letter-spacing:-.03em;min-width:0}
.mkc .best .nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mkc .best .ic{background:#ffffff26;box-shadow:inset 0 0 0 1px #fff4}
.mkc .best .v{color:#8ff0b5}
/* 도구 줄 */
.mkc .tools{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center;padding:12px;margin-bottom:12px}
.mkc .q{flex:1 1 260px;display:flex;align-items:center;gap:8px;padding:0 14px;border-radius:14px;background:var(--soft);min-width:0}
.mkc .q input{all:unset;flex:1;min-width:0;padding:12px 0;font-size:15px;font-weight:500;color:var(--ink)}
.mkc .q input::placeholder{color:#9a96aa;font-weight:500}
.mkc .q button{all:unset;cursor:pointer;font-size:13px;color:var(--sub);padding:4px}
.mkc .sw{display:inline-flex;gap:2px;padding:3px;border-radius:12px;background:#ece9f4;max-width:100%;overflow-x:auto;scrollbar-width:none}
.mkc .sw button{all:unset;cursor:pointer;border-radius:9px;padding:8px 12px;font-size:13px;font-weight:600;color:#4b4760;white-space:nowrap}
.mkc .sw button.on{background:#fff;color:var(--ac);box-shadow:0 2px 8px -4px #2a2a6a66}
.mkc .sw button:focus-visible,.mkc .chip:focus-visible,.mkc .row:focus-visible{outline:2px solid #4b3bd6;outline-offset:1px}
.mkc .lbl{font-size:12px;font-weight:600;color:var(--sub);margin-right:-4px}
.mkc .chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}
.mkc .chip{all:unset;cursor:pointer;border:1px solid var(--line);background:#fff;border-radius:999px;padding:8px 14px;font-size:13.5px;font-weight:600;color:#3b3650;display:inline-flex;gap:6px;align-items:center}
.mkc .chip b{font-weight:700;font-variant-numeric:tabular-nums;color:var(--sub);font-size:12.5px}
.mkc .chip.on{border-color:var(--ac);background:var(--ac);color:#fff}.mkc .chip.on b{color:#cfc8ff}
.mkc .chip.sub{padding:6px 12px;font-size:12.5px}
.mkc .chip{box-sizing:border-box;height:36px;padding:0 14px;line-height:normal;white-space:nowrap}
.mkc .chip.sub{height:31px;padding:0 12px}
.mkc .chips .fsum{line-height:1.25;padding-top:1px}
.mkc .fbtn{margin-left:auto}
.mkc .fsum{font-size:12.5px;font-weight:500;color:var(--sub);line-height:1.5}
.mkc .fsum b{color:var(--ink);font-weight:600}
.mkc .fpan{padding:16px 18px;margin:-4px 0 12px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 18px}
.mkc .fpan label{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13.5px;font-weight:600;padding:6px 0;border-bottom:1px solid #f0eef5}
.mkc .fpan label small{display:block;font-size:11.5px;font-weight:500;color:var(--sub);margin-top:2px}
.mkc .fpan input{font:inherit;font-size:14px;font-weight:600;width:92px;padding:7px 9px;border-radius:10px;border:1px solid var(--line);text-align:right;background:#fff;color:var(--ink);font-variant-numeric:tabular-nums}
.mkc .fpan .fend{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-end}
/* 목록 + 상세 */
.mkc .grid{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:14px;align-items:start}
.mkc .list{padding:8px 10px 12px}
.mkc .rhead,.mkc .row{display:grid;grid-template-columns:34px 44px minmax(0,1fr) 92px 132px 108px;gap:12px;align-items:center}
.mkc .rhead{padding:10px 12px 6px;font-size:12px;font-weight:600;color:#8d89a0}.mkc .rhead .r{text-align:right}
.mkc .row{padding:11px 12px;border-radius:16px;cursor:pointer;transition:background .15s;position:relative}
.mkc .row:hover{background:#f4f2fa}.mkc .row.sel{background:#efecff;box-shadow:inset 0 0 0 2px #b9adff}
.mkc .row.fcr:not(.sel){box-shadow:inset 0 0 0 1.5px #ddd3ff}
.mkc .det .fcbox{display:grid;gap:6px;padding:12px 14px;border-radius:14px;background:#f1edff;color:#3d2d9c;font-size:13px;margin:0 0 12px}
.mkc .det .fcbox>b{font-size:13.5px}.mkc .det .fcbox .fcl{display:flex;justify-content:space-between;gap:10px;white-space:nowrap;font-variant-numeric:tabular-nums}
.mkc .det .fcbox small{color:#6b5fb0;font-size:12px}
@media(prefers-color-scheme:dark){.mkc .row.fcr:not(.sel){box-shadow:inset 0 0 0 1.5px #4a3d8a}.mkc .det .fcbox{background:#262040;color:#cfc3ff}.mkc .det .fcbox small{color:#a99ce0}}
.mkc .row .no{font-size:16px;font-weight:700;color:#a39fb3;text-align:center;font-variant-numeric:tabular-nums}
.mkc .row .no.t{color:var(--gold)}
.mkc .ic{width:44px;height:44px;border-radius:13px;flex:none;display:grid;place-items:center;font-size:22px;background:linear-gradient(135deg,#f1eefb,#e6e1f7)}
.mkc .nm{min-width:0}
.mkc .nm>b{display:block;font-size:16px;font-weight:650;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mkc .tags{display:flex;gap:5px;flex-wrap:nowrap;margin-top:5px;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}
.mkc .tg{font-style:normal;font-size:11.5px;font-weight:600;border-radius:7px;padding:0 7px;height:22px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:3px;line-height:normal;background:#f1eff6;color:#4f4a66;white-space:nowrap}
.mkc .tg.hq{background:#fff1c2;color:#7a5700}.mkc .tg.good{background:var(--goodbg);color:#17703e}.mkc .tg.bad{background:var(--badbg);color:#b3262b}
.mkc .tg.warn{background:var(--warnbg);color:#8f5200}.mkc .tg.info{background:var(--infobg);color:#2f47ad}.mkc .tg.book{background:#efe6ff;color:#5b34b0}
.mkc .spd{font-variant-numeric:tabular-nums}
.mkc .spd b{display:block;font-size:14.5px;font-weight:700}.mkc .spd small{font-size:11.5px;font-weight:500;color:var(--sub)}
.mkc .spd i{display:block;height:5px;border-radius:3px;background:#ece9f4;margin-top:5px;overflow:hidden}.mkc .spd i u{display:block;height:100%;background:#7c6cf0;border-radius:3px}
.mkc .pr{text-align:right;font-variant-numeric:tabular-nums;min-width:0}
.mkc .pr b{display:block;font-size:16px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
.mkc .pr small{display:block;font-size:12px;font-weight:500;color:var(--sub);white-space:nowrap;margin-top:2px}
.mkc .pill{justify-self:end;text-align:center;border-radius:12px;padding:7.25px 9px 6.75px;min-width:96px;background:var(--good);color:#fff;font-variant-numeric:tabular-nums}
.mkc .pill b{display:block;font-size:15px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
.mkc .pill small{display:block;font-size:11.5px;font-weight:600;opacity:.9}
.mkc .pill{max-width:100%;min-width:0}
.mkc.xx .rhead,.mkc.xx .row{grid-template-columns:34px 44px minmax(0,1fr) 92px 120px 128px}.mkc .pill small.cu{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.02em}
.mkc .pill.mid{background:#4aa878}.mkc .pill.low{background:#8fcfaa;color:#0f4a2a}.mkc .pill.neg{background:var(--bad)}.mkc .pill.na{background:#ece9f4;color:var(--sub)}
.mkc .row.dim{opacity:.62}
.mkx-mode{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}
.mkx-mode button{all:unset;cursor:pointer;display:flex;gap:14px;align-items:center;padding:14px 18px;border-radius:20px;background:#ffffffb0;border:1.5px solid #fff;box-shadow:0 14px 34px -28px #2a2a6a;transition:background .2s,color .2s}
.mkx-mode button:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mkx-mode button b{display:block;font-size:16.5px;font-weight:700;letter-spacing:-.02em}
.mkx-mode button small{display:block;font-size:12.5px;color:#6f6c78;font-weight:500;margin-top:3px;line-height:1.45}
.mkx-mode button .e{font-size:28px}
.mkx-mode button.on{background:linear-gradient(135deg,#2b2350,#4b3bd6);color:#fff;border-color:transparent}.mkx-mode button.on small{color:#d9d3ff}
.mkc .where{display:grid;gap:6px}.mkc .where div{background:var(--soft);border-radius:12px;padding:9px 12px;font-size:13px;line-height:1.5}
.mkc .where b{display:block;font-size:13.5px}
.mkc .xchg{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin:12px 0 0;padding:12px 14px;border-radius:16px;background:#f6f2ff;font-size:14px;font-weight:600}
.mkc .xchg .ar{color:#8d89a0;font-weight:500}.mkc .xchg .cur{background:#efe6ff;color:#5b34b0;border-radius:9px;padding:4px 9px}
.mkc .pill small.dup{display:none}
.mkc .why{grid-column:3/-1;font-size:12px;font-weight:500;color:#8f5200;background:var(--warnbg);border-radius:9px;padding:5px 9px;margin-top:-2px}
.mkc .btn2.more{display:flex;justify-content:center;width:100%;margin-top:6px;height:38px;line-height:38px;padding:1px 16px 0;box-sizing:border-box;white-space:nowrap}@media(max-resolution:.85dppx){.mkc .btn2.more{padding-top:0}}
.mkc .empty{padding:36px 18px;text-align:center;color:var(--sub);font-size:14px;line-height:1.7}
.mkc .loading{padding:46px 18px;text-align:center;color:var(--sub);font-size:14px;font-weight:500}
.mkc .spin{display:inline-block;width:18px;height:18px;border:3px solid #ddd8f0;border-top-color:#4b3bd6;border-radius:50%;animation:mkcS .8s linear infinite;vertical-align:-4px;margin-right:8px}
@keyframes mkcS{to{transform:rotate(1turn)}}
/* 상세 */
.mkc .det{padding:20px 20px 22px;position:sticky;top:70px;max-height:calc(100vh - 86px);overflow:auto;scrollbar-width:thin}
.mkc .det .x{display:none}
.mkc .det h2{margin:0;font-size:22px;font-weight:700;letter-spacing:-.03em;display:flex;gap:12px;align-items:center;line-height:1.25}
.mkc .det h2 .ic{width:48px;height:48px;font-size:24px}
.mkc .det .meta{font-size:13px;font-weight:500;color:var(--sub);margin:8px 0 0;line-height:1.5}
.mkc .big{margin:16px 0 4px;padding:16px 18px;border-radius:18px;background:var(--goodbg);display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mkc .big.neg{background:var(--badbg)}.mkc .big.na{background:var(--soft)}
.mkc .big .k{font-size:13px;font-weight:600;color:#17703e}.mkc .big.neg .k{color:#b3262b}.mkc .big.na .k{color:var(--sub)}
.mkc .big .v{font-size:34px;font-weight:800;letter-spacing:-.04em;color:#12663a;font-variant-numeric:tabular-nums;line-height:1.05;margin-top:4px}
.mkc .big.neg .v{color:#b3262b}.mkc .big.na .v{color:var(--sub);font-size:22px}
.mkc .big .v small{font-size:15px;margin-left:3px}
.mkc .big .r{text-align:right;font-size:13px;font-weight:600;color:#17703e;line-height:1.5}.mkc .big.neg .r{color:#b3262b}
.mkc .usex{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mkc .ug{display:grid;gap:6px;align-content:start;min-width:0}.mkc .uh{font-size:12px;font-weight:800;color:var(--sub)}
.mkc .use{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:9px;align-items:center;padding:8px 10px;border-radius:14px;background:var(--soft);transition:background .15s,transform .15s}.mkc .use:hover{background:#ece8fb;transform:translateY(-1px)}.mkc .use:focus-visible{outline:2px solid #5b4be0}
.mkc .use .ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;overflow:hidden;background:#fff;font-size:17px}.mkc .use .ic img{width:100%;height:100%}.mkc .use .un{min-width:0}.mkc .use .un b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mkc .use .un small{display:block;font-size:11px;color:var(--sub);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mkc .use .uv{text-align:right;white-space:nowrap}.mkc .use .uv b{display:block;font-size:13.5px;font-weight:800;font-variant-numeric:tabular-nums}.mkc .use .uv b.p{color:var(--good)}.mkc .use .uv b.m{color:var(--bad)}.mkc .use .uv small{display:block;font-size:10.5px;color:var(--sub);font-weight:600}
.mkc .usex .none{margin:0;font-size:12.5px;color:var(--sub);padding:8px 2px}.mkc .uft{margin:6px 0 0;font-size:11.5px;color:var(--sub);font-weight:600}
@media(max-width:1300px){.mkc .usex{grid-template-columns:1fr}}
.mkc.cc .rhead,.mkc.cc .row{grid-template-columns:34px 44px minmax(0,1fr) 92px 132px 108px 36px}
.mkc .cplus{all:unset;box-sizing:border-box;cursor:pointer;width:34px;height:34px;padding-bottom:2px;border-radius:11px;display:grid;place-items:center;font-size:18px;font-weight:900;background:#f1eff8;color:#4b3bd6;transition:background .15s,color .15s,transform .15s}
.mkc .cplus:hover{background:#e6e1fb;transform:scale(1.06)}.mkc .cplus.on{background:#4b3bd6;color:#fff;font-size:15px}.mkc .cplus:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mkc .addbar{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin:14px 0 0;padding:10px 12px;border-radius:16px;background:var(--soft);font-size:13.5px;font-weight:600}
.mkc .addbar .btn2{margin-left:auto}.mkc .cstep-l{color:var(--sub)}
.mkc .cstep{display:inline-flex;align-items:stretch;border:1px solid var(--line);border-radius:11px;overflow:hidden;background:#fff}
.mkc .cstep button{all:unset;cursor:pointer;width:32px;box-sizing:border-box;padding-bottom:2px;display:grid;place-items:center;font-weight:800;color:#4b4760;background:#f6f5fa;font-size:15px}.mkc .cstep button:hover{background:#ece8fb}.mkc .cstep button:focus-visible{outline:2px solid #4b3bd6;outline-offset:-2px}
.mkc .cstep input{all:unset;width:44px;text-align:center;font-weight:800;font-size:14px;color:var(--ink);padding:6px 0;font-variant-numeric:tabular-nums;-moz-appearance:textfield}.mkc .cstep input::-webkit-inner-spin-button,.mkc .cstep input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
@media(prefers-color-scheme:dark){.mkc .cplus{background:#2a2734;color:#cfc6ff}.mkc .cplus.on{background:#cfc6ff;color:#16151a}.mkc .cstep{background:#15141b;border-color:#34313f}.mkc .cstep button{background:#262330;color:#d6d2e4}}
@media(prefers-color-scheme:dark){.mkc .use .ic{background:#2a2734}.mkc .use:hover{background:#2f2a44}}
.mkc .facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0 4px}
.mkc .facts div{background:var(--soft);border-radius:12px;padding:9px 10px;min-width:0}
.mkc .facts span{display:block;font-size:11.5px;font-weight:600;color:var(--sub)}
.mkc .facts b{display:block;font-size:15px;font-weight:700;margin-top:3px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mkc .sec{font-size:14.5px;font-weight:700;margin:22px 0 10px;display:flex;justify-content:space-between;align-items:baseline;gap:10px;letter-spacing:-.01em}
.mkc .sec small{font-weight:500;color:var(--sub);font-size:12px;text-align:right}
.mkc .wf{display:grid;gap:7px}
.mkc .wf div{display:grid;grid-template-columns:82px minmax(0,1fr) 96px;gap:10px;align-items:center;font-size:13.5px;font-weight:600}
.mkc .wf i{display:block;height:16px;border-radius:6px;min-width:3px}
.mkc .wf b{text-align:right;font-variant-numeric:tabular-nums}
.mkc .wf .tot{border-top:1.5px dashed #d8d4e6;padding-top:9px;margin-top:2px}
.mkc .wf .tot b{font-size:17px}
.mkc .bdg{display:grid;gap:6px}
.mkc .bdg div{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:start;font-size:12.5px;line-height:1.5;color:#4b4760;font-weight:500}
.mkc .chart{width:100%;height:auto;display:block;touch-action:pan-y;cursor:crosshair}
.mkc .ctip{position:absolute;left:0;top:0;pointer-events:none;background:#2b2640;color:#fff;font-size:12px;font-weight:600;line-height:1.35;padding:6px 10px;border-radius:9px;white-space:nowrap;box-shadow:0 6px 18px rgba(30,20,70,.22);z-index:5}
.mkc .ctip small{display:block;font-size:11px;font-weight:500;color:#cfc8f5}
.mkc .srv{display:grid;gap:6px}
.mkc .srv div{display:grid;grid-template-columns:70px minmax(0,1fr) 84px 84px;gap:8px;align-items:center;font-size:13px;font-weight:600;padding:3px 0}
.mkc .srv div.h{font-size:11.5px;color:var(--sub);padding:0}
.mkc .srv i{display:block;height:12px;border-radius:5px;background:#cfc8f5}.mkc .srv .top i{background:#7c6cf0}
.mkc .srv b{text-align:right;font-variant-numeric:tabular-nums}.mkc .srv .n{font-size:12.5px}
.mkc .srv .cur{background:#f4f2fa;border-radius:9px;padding:3px 6px;margin:0 -6px}
.mkc .mats{display:grid;gap:2px}
.mkc .mat{display:grid;grid-template-columns:minmax(0,1fr) auto 86px;gap:8px 10px;align-items:center;padding:8px 6px;border-radius:10px;font-size:13.5px}
.mkc .mat:nth-child(odd){background:#faf9fd}
.mkc .mat .mn{min-width:0;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mkc .mat .mn b{font-weight:600}
.mkc .mat .mi{width:22px;height:22px;border-radius:6px;flex:none;overflow:hidden;display:inline-block}.mkc .ic{overflow:hidden}
.mkc .mat .q2{font-weight:600;color:var(--sub);font-variant-numeric:tabular-nums;white-space:nowrap;font-size:12.5px}
.mkc .mat .sub2{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.mkc .mat .sub2 small{display:block;font-size:11px;font-weight:500;color:var(--sub)}
.mkc .mat.d1{padding-left:24px}.mkc .mat.d2{padding-left:42px}.mkc .mat.d3{padding-left:60px}
.mkc .mat.d1 .mn::before,.mkc .mat.d2 .mn::before,.mkc .mat.d3 .mn::before{content:"└";color:#b4afc6;font-weight:500}
.mkc .src{font-size:11.5px;font-weight:600;border-radius:7px;padding:3px 7px;white-space:nowrap}
.mkc .src.mb{background:var(--infobg);color:#2f47ad}.mkc .src.npc{background:#eef4e6;color:#3f6b1c}.mkc .src.mk{background:#fff1c2;color:#7a5700}.mkc .src.ex{background:#efe6ff;color:#5b34b0}.mkc .src.gt{background:#e1f5f2;color:#126b5e}.mkc .src.no{background:var(--badbg);color:#b3262b}
.mkc .tgl{all:unset;cursor:pointer;font-size:11.5px;font-weight:600;color:#4b3bd6;border:1px solid #cfc8f5;border-radius:7px;padding:2px 7px;white-space:nowrap}
.mkc .tgl:hover{background:#efecff}
.mkc .tk{all:unset;box-sizing:border-box;cursor:pointer;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;border:1px solid #d9cfff;color:#5b34b0;background:#fff;white-space:nowrap;line-height:1.4}
.mkc .tk:hover{background:#f4f0ff}.mkc .tk.on{background:#dff6e8;border-color:#bfe8cf;color:#147a43}.mkc .tk:focus-visible,.mkc .star:focus-visible{outline:2px solid #4b3bd6;outline-offset:1px}
.mkc .tk.big{font-size:13px;padding:7px 13px}
.mkc .star{all:unset;box-sizing:border-box;cursor:pointer;font-size:13px;font-weight:700;padding:6px 12px;border-radius:999px;border:1px solid #f1d47a;background:#fff8e1;color:#8a6200;white-space:nowrap;flex:none}
.mkc .star.on{background:#ffe9a8;border-color:#e8bf45;color:#6b4a00}
.mkc .dh{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.mkc .dh h2{flex:1 1 200px;min-width:0}
.mkc .gab{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;height:22px;padding:0 8px;line-height:1;border-radius:999px;border:1px solid #d9cfff;background:#fff;color:#5b34b0;font-size:11.5px;font-weight:700;white-space:nowrap;cursor:pointer}
.mkc .gab:hover{background:#f4f0ff}.mkc .gab.on{background:#efeaff;border-color:#cfc3ff;color:#4b3bd6}.mkc .gab:focus-visible{outline:2px solid #4b3bd6;outline-offset:1px}
.mkc .gab.big{height:33px;padding:0 13px;font-size:13px}
@media(prefers-color-scheme:dark){.mkc .gab{background:#1f1d28;border-color:#4a4378;color:#cfc6ff}.mkc .gab.on{background:#2e2950}}
@media(prefers-color-scheme:dark){.mkc .tk{background:#1f1d28;border-color:#4a4378;color:#cfc6ff}.mkc .tk.on{background:#173826;border-color:#2a6b45;color:#8fe0b1}.mkc .star{background:#3b3214;border-color:#6b5a20;color:#f2d27a}.mkc .star.on{background:#5a4a14;color:#ffe08a}}
.mkc .live{margin-top:10px;padding:14px 16px;border-radius:16px;border:1.5px solid #cfc8f5;background:#faf9ff}
.mkc .live .lh{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13.5px;font-weight:700}
.mkc .live .lh small{font-weight:500;color:var(--sub);font-size:12px}
.mkc .live .lg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}
.mkc .live .lg div{background:#fff;border-radius:12px;padding:9px 10px;box-shadow:inset 0 0 0 1px #ece9f4}
.mkc .live .lg span{display:block;font-size:11.5px;font-weight:600;color:var(--sub)}
.mkc .live .lg b{display:block;font-size:16px;font-weight:700;margin-top:2px;font-variant-numeric:tabular-nums}
.mkc .live .note{font-size:12px;color:var(--sub);font-weight:500;margin-top:8px;line-height:1.5}
.mkc .btn2{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:999px;background:var(--ac);color:#fff;font-size:13.5px;font-weight:600}
.mkc .btn2.ghost{background:#fff;color:var(--ac);box-shadow:inset 0 0 0 1.5px #cfc8f5}
.mkc .btn2[disabled]{opacity:.55;cursor:wait}
.mkc details.ev{margin-top:4px}
.mkc details.ev summary{cursor:pointer;font-size:13.5px;font-weight:700;padding:8px 0;list-style:none}
.mkc details.ev summary::-webkit-details-marker{display:none}
.mkc details.ev summary::before{content:"▸ ";color:var(--sub)}.mkc details.ev[open] summary::before{content:"▾ "}
.mkc .evw{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
.mkc .evw>div{background:var(--soft);border-radius:12px;padding:10px 11px;font-size:12.5px;line-height:1.55}
.mkc .evw h4{margin:0 0 4px;font-size:13px;font-weight:700}
.mkc .evw .od{color:#b3262b;text-decoration:line-through}
.mkc .legend{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;font-weight:500;color:var(--sub);margin-top:10px}
.mkc .shade{display:none}
@keyframes mkcIn{from{opacity:0;transform:translateY(6px)}}@keyframes mkcDrop{from{opacity:0;transform:translateY(-8px)}}@keyframes mkcUp{to{opacity:0;transform:translateY(-8px)}}
.mkc .det.swap>*{animation:mkcIn .26s cubic-bezier(.2,.8,.2,1) both}
.mkc .det.swap>:nth-child(n+4){animation-delay:.04s}.mkc .det.swap>:nth-child(n+8){animation-delay:.08s}
.mkc .list.swap .row{animation:mkcIn .24s cubic-bezier(.2,.8,.2,1) both}
.mkc .list.swap .row:nth-of-type(2){animation-delay:.02s}.mkc .list.swap .row:nth-of-type(3){animation-delay:.04s}.mkc .list.swap .row:nth-of-type(4){animation-delay:.06s}.mkc .list.swap .row:nth-of-type(5){animation-delay:.08s}.mkc .list.swap .row:nth-of-type(n+6){animation-delay:.1s}
.mkc .fpan.in{animation:mkcDrop .22s cubic-bezier(.2,.8,.2,1) both}.mkc .fpan.out{animation:mkcUp .17s ease both}
.mkc details.ev[open] .evw{animation:mkcIn .22s ease both}
.mkc .chip,.mkc .sw button{transition:background .2s,color .2s,border-color .2s,box-shadow .2s}
.mkc .pill,.mkc .row{transition:background .18s,box-shadow .18s}
@media(prefers-reduced-motion:reduce){.mkc *{animation:none!important;transition:none!important}}
@media(max-width:1100px){.mkc.cc .rhead,.mkc.cc .row{grid-template-columns:30px 40px minmax(0,1fr) 120px 104px 36px}.mkc.xx .rhead,.mkc.xx .row{grid-template-columns:30px 40px minmax(0,1fr) 110px 124px}.mkc .pill small.dup{display:block}.mkc .rhead,.mkc .row{grid-template-columns:30px 40px minmax(0,1fr) 120px 104px}.mkc .rhead .c-spd,.mkc .row .spd{display:none}.mkc .ic{width:40px;height:40px;font-size:20px}}
@media(max-width:960px){
  .mkc .hero{grid-template-columns:repeat(2,minmax(0,1fr))}.mkc .hero .best{grid-column:1/-1}
  .mkc .grid{grid-template-columns:minmax(0,1fr)}
  .mkc .det{position:fixed;left:0;right:0;bottom:0;top:auto;max-height:88vh;z-index:90;border-radius:24px 24px 0 0;transform:translateY(105%);transition:transform .35s cubic-bezier(.2,.8,.2,1);box-shadow:0 -20px 60px -20px #1a1440aa;padding-top:14px}
  .mkc .det.open{transform:none}
  .mkc .det.card{background:#fff}
  .mkc .det .x{display:flex;justify-content:center;position:sticky;top:-14px;margin:-14px -20px 6px;padding:10px 0 8px;background:inherit;z-index:2;border-radius:24px 24px 0 0}
  .mkc .det .x button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:600;color:var(--sub)}
  .mkc .det .x button::before{content:"";width:44px;height:5px;border-radius:3px;background:#d6d2e4}
  .mkc .shade{display:block;position:fixed;inset:0;background:#160f3a55;z-index:89;opacity:0;pointer-events:none;transition:opacity .3s}
  .mkc .shade.on{opacity:1;pointer-events:auto}
  .mkc .fpan{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:560px){
  .mkc.xx .row{grid-template-columns:24px 38px minmax(0,1fr) auto}
  .mkx-mode small{display:none}.mkx-mode button{padding:12px 14px;gap:10px}.mkx-mode button .e{font-size:22px}.mkx-mode button b{font-size:15px}
  .mkc .hero .v{font-size:22px}.mkc .hero>div{padding:14px 15px}
  .mkc .rhead{display:none}
  .mkc .row{grid-template-columns:24px 38px minmax(0,1fr) auto;gap:8px 10px;padding:11px 8px}
  .mkc .row .pr{grid-column:3;grid-row:2;text-align:left;display:flex;flex-wrap:wrap;gap:0 8px;align-items:baseline}
  .mkc .row .pr b{font-size:14px;display:inline}.mkc .row .pr small{display:inline;margin:0}
  .mkc .row .pill{grid-column:4;grid-row:1/3;min-width:84px;padding:7px 7px}
  .mkc .row .pill b{font-size:14px}
  .mkc .ic{width:38px;height:38px;font-size:19px;border-radius:11px}
  .mkc .nm>b{font-size:15px}
  .mkc .why{grid-column:1/-1}
  .mkc.cc .row{grid-template-columns:24px 38px minmax(0,1fr) auto 34px}.mkc.cc .row .cplus{grid-column:5;grid-row:1/3;width:32px;height:32px}
  .mkc .addbar .btn2{margin-left:0}
  .mkc .fpan{grid-template-columns:minmax(0,1fr)}
  .mkc .facts{grid-template-columns:repeat(2,minmax(0,1fr))}
  .mkc .srv div{grid-template-columns:58px minmax(0,1fr) 76px 70px;gap:6px}
  .mkc .live .lg{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .mkc .fbtn{margin-left:0}
  .mkc .big .r{text-align:left}
}
@media(prefers-color-scheme:dark){
  .mkc{--goodbg:#173a27;--badbg:#3d1d22;--warnbg:#3b2c12;--infobg:#1f2847;--soft:#262330}
  .mkc .q input{color:var(--ink)}.mkc .sw{background:#2a2734}.mkc .sw button{color:#c9c5d8}.mkc .sw button.on{background:#3a3650;color:#fff}
  .mkc .chip{background:#1f1d28;border-color:#34313f;color:#d6d2e4}.mkc .chip.on{background:#cfc6ff;color:#16151a;border-color:#cfc6ff}.mkc .chip.on b{color:#4b3bd6}
  .mkc .row:hover{background:#262330}.mkc .row.sel{background:#2e2950;box-shadow:inset 0 0 0 2px #6f60d8}
  .mkc .ic{background:linear-gradient(135deg,#2e2a40,#262236)}
  .mkc .tg{background:#2a2734;color:#cfcbe0}.mkc .tg.hq{background:#3b3214;color:#f2d27a}.mkc .tg.good{color:#8fe0b1}.mkc .tg.bad{color:#ff9ea2}.mkc .tg.warn{color:#f5c97a}.mkc .tg.info{color:#a9b9ff}.mkc .tg.book{background:#2f2450;color:#cdb8ff}
  .mkc .big .k,.mkc .big .r{color:#8fe0b1}.mkc .big .v{color:#a6f0c4}.mkc .big.neg .k,.mkc .big.neg .r,.mkc .big.neg .v{color:#ff9ea2}
  .mkc .mat:nth-child(odd){background:#211f2a}.mkc .srv .cur{background:#262330}.mkc .srv i{background:#4a4378}
  .mkc .live{background:#1c1a26;border-color:#3d3666}.mkc .live .lg div{background:#15141b;box-shadow:inset 0 0 0 1px #2a2734}
  .mkc .fpan label{border-color:#2a2734}.mkc .fpan input{background:#15141b}.mkc .btn2.ghost{background:#1f1d28;color:#cfc6ff}.mkc .btn2{color:#16151a}
  .mkc .bdg div{color:#c9c5d8}.mkc .src.npc{background:#22301a;color:#b7e08e}.mkc .src.mk{background:#3b3214;color:#f2d27a}.mkc .src.ex{background:#2f2450;color:#cdb8ff}.mkc .src.gt{background:#163631;color:#8fe0d2}.mkc .src.mb{color:#a9b9ff}
  .mkx-mode button{background:#1f1d28cc;border-color:#2a2734;color:#e9e6f5}.mkx-mode button small{color:#a9a5b8}.mkc .xchg{background:#241f38}.mkc .xchg .cur{background:#2f2450;color:#cdb8ff}
  .mkc .tgl{color:#cfc6ff;border-color:#4a4378}.mkc .det.card.open,.mkc .det.card{background:#1f1d28}.mkc .spd i{background:#2a2734}
}
/* 글씨 가운데: 줄 높이 = 알약 높이. padding-top 은 배율 80·90·100·125% 에서 픽셀로 재어 고름 (기본 1.5px · 잰 결과 짝수 높이 작은 글씨는 0 이 맞음) */
.mkc .tg.tg{line-height:22px;padding-top:0;padding-bottom:0}
.mkc .gab.gab{line-height:22px;padding-top:0;padding-bottom:0}.mkc .gab.big.big{line-height:33px;padding-top:.5px}
.mkc .tk.tk{display:inline-flex;align-items:center;justify-content:center;height:24px;line-height:24px;padding-top:0;padding-bottom:0;word-break:keep-all}
.mkc .tk.big.big{height:34px;line-height:34px;padding-top:1px}
.mkc .chip.chip{line-height:36px;padding-top:1px;padding-bottom:0}.mkc .chip.sub.sub{line-height:31px}
`;
  let st = null;
  const DS = {};
  // 채집템 → 그걸 재료로 쓰는 레시피 (jtree.json: 레시피 → [완성품, 재료id, 1회 수량, 깊이, ...] · 깊이 0 = 바로 넣는 재료)
  let JTP = null, USE = null;
  function useIndex(A) {
    return JTP || (JTP = A.getJSON('jtree.json').then(t => { const m = new Map(); for (const [rid, a] of Object.entries(t.r || {})) for (let i = 1; i + 2 < a.length; i += 3) { const id = a[i], l = m.get(id) || m.set(id, []).get(id), o = l.find(u => u.rid === +rid), amt = a[i + 2] === 0 ? a[i + 1] : null; if (!o) l.push({ rid: +rid, amt }); else if (amt && !o.amt) o.amt = amt; } USE = m; return m; }).catch(e => { JTP = null; throw e; }));
  }
  let MAKE = load(MKEY, {}), makeVer = 1;
  // 🛒 사기 ↔ 🔨 만들기 선택은 모든 탭이 같이 씀 (⚒️ 제작 수익 · 🛒 장바구니) — 바뀌면 'jam:mkt-make'
  function setMakeAll(id, to) { if (to) MAKE[id] = to; else delete MAKE[id]; save(MKEY, MAKE); makeVer++; dispatchEvent(new CustomEvent('jam:mkt-make', { detail: { id, to } })); }
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  // P = 'craft' | 'gather' — 같은 화면 틀을 두 탭이 따로 씀 (상태 · 검색어 · 고른 템은 탭마다 따로)
  function make(P) {
  const G = P === 'gather', EX = P === 'exchange', EC = P === 'exchangeCraft', XX = EX || EC;
  const SIMPLE = G || XX, NOCOST = G || EX;  // SIMPLE: 수익률·재료 넉넉함 필터 없음 · NOCOST: 재료 없음(판매세만 뺌)
  const CATS = G ? CATS_G : EX ? CATS_X : EC ? CATS_XC : CATS_C, SORTS = G ? SORTS_G : XX ? SORTS_X : SORTS_C, ICON = G ? ICON_G : XX ? ICON_X : ICON_C;
  const UKEY = 'jamkeon.mkt.' + P + 'Ui', FKEYS = SIMPLE ? ['minSales', 'minProfit', 'maxListings', 'maxDays'] : ['minSales', 'minProfit', 'minMargin', 'maxListings', 'maxDays', 'matRatio'];
  let A = null, host = null;
  const UI = Object.assign({ cat: EX ? '군표' : EC ? '제작자·채집가 화폐' : 'all', sub: '', fopen: false }, load(UKEY, {}));
  if (!CATS.some(c => c[0] === UI.cat)) UI.cat = CATS[0][0];
  let q = '', sel = null, more = 40, liveMap = {}, sheet = false, anim = {};
  const saveUi = () => save(UKEY, { cat: UI.cat, sub: UI.sub, fopen: UI.fopen });

  /* ---------- 데이터 ---------- */
  // 채집은 HQ 표가 비어 있어서 NQ·HQ 통합 표(gather-all) 하나만 씀
  const dsName = S => G ? 'gather-all' : EX ? 'exchange' : (EC ? 'exchangeCraft-' : 'craft-') + (QK[S.quality] || 'nq');
  function dataset(name) {
    if (DS[name]) return DS[name].ready;
    const ds = DS[name] = { name, rows: null, badges: [], fields: [], details: {}, shards: {}, mk: {} };
    ds.ready = A.getJSON(name + '.json').then(d => {
      ds.fields = d.fields; ds.badges = d.badges;
      ds.rows = d.rows.map(r => Object.assign(r, { badges: (r.badges || []).map(i => d.badges[i]).filter(Boolean), _k: skey(r.name), _c: choKey(skey(r.name)), _v: {} }));
      return ds;
    }).catch(e => { delete DS[name]; throw e; });
    return ds.ready;
  }
  function view(ds, r, k) {
    if (r._v[k]) return r._v[k];
    const a = r.v[k]; if (!a) return (r._v[k] = { sell: null, sales: 0, soldQty: 0, listings: 0, badges: [] });
    const o = {}; ds.fields.forEach((f, i) => { o[f] = a[i]; }); o.badges = (o.badges || []).map(i => ds.badges[i]).filter(Boolean);
    return (r._v[k] = o);
  }
  function loadDetail(ds, id) {
    const n = id % SHARDS;
    return ds.shards[n] || (ds.shards[n] = A.getJSON(`${ds.name}-d${n}.json`).then(sh => { Object.assign(ds.details, sh); }).catch(e => { delete ds.shards[n]; throw e; }));
  }

  /* ---------- 🔨 만들기 ↔ 🛒 사기 (원본 applyMakes 그대로) ---------- */
  function applyMakes(d, resultAmount) {
    const alts = d.alts || {};
    const tree = rows => { const top = [], stack = []; for (const r of rows) { const n = Object.assign({}, r, { kids: [] }); while (stack.length && stack[stack.length - 1].depth >= r.depth) stack.pop(); (stack.length ? stack[stack.length - 1].kids : top).push(n); stack.push(n); } return top; };
    let changed = false;
    const choose = (n, seen) => {
      const alt = alts[n.id], want = MAKE[n.id], made = n.source === '직접 제작';
      if (alt) n.other = { to: made ? 'buy' : 'craft', unit: alt.unit, src: alt.src, st: alt.st, bk: alt.bk };
      if (alt && want && (want === 'craft') !== made && !seen.has(n.id)) {
        changed = true;
        const back = { to: made ? 'craft' : 'buy', unit: n.unit, src: n.source, st: alt.st, bk: alt.bk };
        if (want === 'buy') Object.assign(n, { source: alt.src, unit: alt.unit, world: alt.world || '', sold: alt.sold, listings: alt.listings, ra: undefined, kids: [] });
        else Object.assign(n, { source: '직접 제작', unit: alt.unit, world: '', ra: alt.ra, kids: tree(alt.kids || []) });
        n.other = back; n.picked = true;
      }
      const next = new Set(seen).add(n.id);
      n.kids.forEach(k => choose(k, next));
    };
    const top = tree(d.materials || []);
    top.forEach(n => choose(n, new Set()));
    const needs = n => { if (!n.kids.length) return; const crafts = Math.ceil(n.need / (n.ra || 1) - 1e-9); n.kids.forEach(k => { k.need = k.amount * crafts; needs(k); }); };
    const units = n => { if (!n.kids.length) return n.unit; let sum = 0; for (const k of n.kids) { const u = units(k); if (u == null) { sum = null; break; } sum += u * k.amount; } if (changed) n.unit = sum == null ? null : sum / (n.ra || 1); return n.unit; };
    top.forEach(n => { needs(n); units(n); });
    const materials = [], shop = {}, makes = {};
    const flat = (n, depth, qty, via) => {
      n.subtotal = n.unit != null ? n.unit * n.amount : null;
      const row = Object.assign({}, n); delete row.kids;
      materials.push(Object.assign(row, { depth }));
      if (n.source === '직접 제작' && n.kids.length) {
        const mk = makes[n.id] || (makes[n.id] = { id: n.id, name: n.name, t: n.t, qty: 0, ra: n.ra || 1, via: via.slice(), unit: n.unit, buyUnit: n.other && n.other.to === 'buy' ? n.other.unit : null });
        mk.qty += qty;
        n.kids.forEach(k => flat(k, depth + 1, (qty * k.amount) / (n.ra || 1), [n.name].concat(via)));
        return;
      }
      const world = n.source === '거래소' ? (n.world && !n.world.startsWith('매물 없음') ? n.world.split(' (')[0] : '서버 미정') : '';
      const key = `${n.id}|${n.source}|${world}`;
      const s = shop[key] || (shop[key] = { id: n.id, name: n.name, qty: 0, unit: n.unit, source: n.source, world, g: n.g, gl: n.gl, tm: n.tm, t: n.t, via: [], craftUnit: n.other && n.other.to === 'craft' ? n.other.unit : null });
      s.canCraft = s.craftUnit != null; s.qty += qty;
      if (via.length && !s.via.some(v => v.join() === via.join())) s.via.push(via.slice());
    };
    top.forEach(n => flat(n, 0, n.amount, []));
    const cost = top.length && top.every(n => n.unit != null) ? top.reduce((a, n) => a + n.unit * n.amount, 0) / resultAmount : null;
    return { materials, shopping: Object.values(shop), makes: Object.values(makes), cost, changed };
  }
  function detailOf(ds, r) {
    const d = ds.details[r.id]; if (!d) return null;
    const c = ds.mk[r.id];
    if (c && c.ver === makeVer) return c;
    const m = applyMakes(d, r.resultAmount || 1); m.ver = makeVer; m.d = d;
    return (ds.mk[r.id] = m);
  }
  function setMake(id, to) { setMakeAll(id, to); draw(); }
  addEventListener('jam:mkt-make', () => { liveMap = {}; });

  /* ---------- 계산 (원본 compute 와 같은 식) ---------- */
  function compute(ds) {
    const S = A.settings(), F = S[P], CF = S.craft, meta = A.meta(), tax = A.taxRate(S), days = meta.hours / 24, key = S.server, now = Date.now() / 1000;
    const PT = periodTxt(meta);
    const out = [];
    for (const r of ds.rows) {
      // 교환템 팔기는 레벨 없음 · 교환 재료로 만들기는 제작 설정의 레시피·직업 레벨 (r.level = 레시피 레벨, r.job = 화폐)
      const scope = EX ? true : EC ? r.level >= CF.levelMin && r.level <= CF.levelMax && r.level <= (CF.jobLevels[r.craftJob] != null ? CF.jobLevels[r.craftJob] : 100)
        : r.level >= F.levelMin && r.level <= F.levelMax && r.level <= (F.jobLevels[r.job] != null ? F.jobLevels[r.job] : 100);
      const m = NOCOST ? null : detailOf(ds, r), cost = NOCOST ? 0 : m && m.changed && m.cost != null ? m.cost : r.cost;
      const s = view(ds, r, key);
      const net = s.sell != null && cost != null ? s.sell * (1 - tax) - cost : null;
      const margin = !SIMPLE && net != null && cost > 0 ? (net / cost) * 100 : null;
      const daily = net != null ? (net * (s.soldQty || 0)) / days : null;
      const perCur = net == null || !XX ? null : EX ? (net * (r.resultAmount || 1)) / (r.level || 1) : (net * (r.resultAmount || 1)) / (r.spend || 1);
      let reasons = null;
      if (net != null) {
        reasons = [];
        if ((s.sales || 0) < F.minSales) reasons.push(`${PT} 판매 ${s.sales || 0}건 (기준 ${F.minSales}건↑)`);
        if (!SIMPLE && (r.matRatio == null ? Infinity : r.matRatio) < F.matRatio) reasons.push(`재료가 시장에 부족 (필요량의 ${r.matRatio.toFixed(1)}배 · 기준 ${F.matRatio}배↑)`);
        if (!SIMPLE && (margin == null ? -Infinity : margin) < F.minMargin) reasons.push(margin == null ? '수익률 계산 불가' : `수익률 ${pct(margin)} (기준 ${F.minMargin}%↑)`);
        if (net < F.minProfit) reasons.push(`${SIMPLE ? '개당 ' : ''}남는 돈 ${gil(net)}길 (기준 ${gil(F.minProfit)}길↑)`);
        if ((s.listings || 0) > F.maxListings) reasons.push(`매물 ${s.listings}건 (기준 ${F.maxListings}건↓)`);
        if (F.maxDays && (s.sellDays == null || s.sellDays > F.maxDays)) reasons.push(s.sellDays == null ? '팔리는 데 걸리는 날 모름' : `다 팔리는 데 ~${Math.ceil(s.sellDays)}일 (기준 ${F.maxDays}일↓)`);
      }
      out.push({ r, s, cost, net, margin, daily, perCur, scope, reasons, passes: scope && net != null && !reasons.length, stale: (r.updated || 0) < now - S.staleHours * 3600, perDay: (s.soldQty || 0) / days });
    }
    return { all: out, tax, key, S, meta };
  }
  const periodTxt = m => m.hours % 24 === 0 ? `${m.hours / 24}일` : `${m.hours}시간`;
  // 교환 「제작자·채집가 화폐」는 화폐 이름 앞머리로 제작자 | 채집가 나눔 (원본엔 없는 세부 분류)
  const subOf = r => XX && r.cat === '제작자·채집가 화폐' ? (/^제작자/.test(r.job || '') ? '제작자' : /^채집가/.test(r.job || '') ? '채집가' : '') : r.sub;
  const catOk = x => UI.cat === 'all' || (x.r.cat === UI.cat && (!UI.sub || subOf(x.r) === UI.sub));
  function sorted(list, by) { return list.slice().sort((a, b) => (b[by] == null ? -Infinity : b[by]) - (a[by] == null ? -Infinity : a[by])); }
  function matchQ(r, qq) { const k = skey(qq); if (!k) return true; return /^[ㄱ-ㅎ]+$/.test(k) ? r._c.includes(k) : r._k.includes(k); }

  /* ---------- 그리기 도우미 ---------- */
  const emojiOf = r => XX ? ICON_X[r.cat] || '🎟' : G ? (r.cat === '크리스탈' ? '💎' : r.job === '광부' ? '⛏️' : '🌿') : ICON[r.cat === '장비' ? (r.sub || '장비') : r.cat] || '📦';
  // 실물 템 아이콘 (XIVAPI) · 못 받으면 분류 이모지
  const iconOf = (r, big) => A.icon ? A.icon(r.item || (r.id % HQ_OFF), emojiOf(r), big) : emojiOf(r);
  const nameHq = r => r.id >= HQ_OFF || r.hq === true;
  function tierTag(r) { return r.tier ? `<i class="tg">${r.tier}차 제작</i>` : ''; }
  function badgeTone(b) { return b.kind === 'odd' ? 'bad' : b.kind === 'stale' ? 'warn' : b.kind === 'world' ? 'info' : b.kind === 'book' ? 'book' : 'good'; }
  function badgeTag(b) { return `<i class="tg ${badgeTone(b)}" title="${esc(tidy(b.tip || b.detail || ''))}">${esc(b.text)}</i>`; }
  function pillCls(x) { if (x.net == null) return 'na'; if (x.net < 0) return 'neg'; if (XX) { const k = curMax > 0 ? (x.perCur || 0) / curMax : 0; return k >= 0.66 ? '' : k >= 0.33 ? 'mid' : 'low'; } if (G) return x.net >= 1000 ? '' : x.net >= 300 ? 'mid' : 'low'; return x.margin >= 50 ? '' : x.margin >= 20 ? 'mid' : 'low'; }
  let curMax = 0;
  // 교환 비율 꼬리표: 팔기 = 「군표 200개 → 1개」, 만들기 = 「자화 400개 → 푸딩 살 2개」
  const rateTag = r => EX ? `<i class="tg book">${esc(curShort(r.job))} ${gil(r.level)}개 → ${gil(r.resultAmount || 1)}개</i>` : EC ? `<i class="tg">${esc(r.craftJob)} Lv${r.level}</i><i class="tg book">${esc(curShort(r.job))} ${gil(r.spend)}개 → ${esc(r.mat || '')} ${gil(r.matQty || 0)}개</i>` : '';
  // 🛒 장바구니 + (제작 수익 목록 줄 끝) — 이미 담겨 있으면 ✓
  const CC = P === 'craft';
  const cartPlus = r => { if (!CC || !A.cart) return ''; const on = A.cart.has(r.id); return `<button type="button" class="cplus${on ? ' on' : ''}" data-cadd="${r.id}" aria-pressed="${on}" aria-label="${esc(r.name)} ${on ? '장바구니에서 빼기' : '장바구니에 1회 담기'}" title="${on ? '🛒 장바구니에 있어요 · 누르면 빼요' : '🛒 장바구니에 1회 담기'}">${on ? '✓' : '+'}</button>`; };
  // ⏰ 시간제 채집터 알람 (채집 도우미 gath-alarm.js) — 채집 탭을 열 때만 채집터 색인(nodes.json)을 받음
  let GA = null, GIX = null, gaBusy = false, gaFail = false;
  function gaIdx() {
    if (!G || GIX || gaBusy || gaFail) return; const L = window.JamHub && window.JamHub.gathAlarm; if (!L) return;
    gaBusy = true; L().then(a => { GA = a; return a.index(); }).then(m => { GIX = m; gaBusy = false; draw(); }, () => { gaBusy = false; gaFail = true; });
  }
  const gaNodes = r => GIX && GIX.get(r.item || r.id);
  const gaBtn = (r, big) => { const L = gaNodes(r); if (!L || !GA) return ''; const on = L.every(n => GA.has(n.id)); return `<button type="button" class="gab${on ? ' on' : ''}${big ? ' big' : ''}" data-galarm="${r.item || r.id}" aria-pressed="${on}" title="${on ? '알람을 걸어 뒀어요 · 누르면 꺼요' : '뜨기 전에 알려 드려요'}">${on ? '🔔 알람 걸림' : '⏰ 알람'}</button>`; };
  function gaToggle(id) {
    const L = GIX && GIX.get(id); if (!L || !GA) return;
    if (L.every(n => GA.has(n.id))) { L.forEach((n, i) => GA.remove(n.id, i < L.length - 1)); GA.notice('알람을 껐어요'); }
    else { GA.addMany(L, id); GA.notice(L.length > 1 ? `${L.length}곳에 알람을 걸었어요` : '알람을 걸었어요', { t: '채집 도우미에서 보기', go: L.length > 1 ? { tab: 'alarm' } : { id: L[0].id } }); }
  }
  function rowHtml(x, i, dim) {
    const r = x.r, on = sel === r.id, spdW = Math.min(100, Math.round(Math.sqrt(x.perDay || 0) * 18));
    const bds = (x.stale ? [{ kind: 'stale', text: '⚠ 오래된 시세' }] : []).concat(r.badges).concat(x.s.badges || []).slice(0, 2);
    return `<div class="row${on ? ' sel' : ''}${dim ? ' dim' : ''}" data-id="${r.id}" tabindex="0" role="button" aria-label="${esc(r.name)}">
      <div class="no${i < 3 && !dim ? ' t' : ''}">${dim ? '·' : i + 1}</div><div class="ic" aria-hidden="true">${iconOf(r)}</div>
      <div class="nm"><b>${esc(r.name)}</b><span class="tags">${G ? gaBtn(r) : ''}${nameHq(r) ? '<i class="tg hq">✨ HQ</i>' : ''}${XX ? rateTag(r) : `<i class="tg">${esc(r.job)} Lv${r.level}${r.stars ? ' ' + '★'.repeat(r.stars) : ''}</i>`}${bds.map(badgeTag).join('')}</span></div>
      <div class="spd"><b>${perDayTxt(x.perDay)}개<small>/일</small></b><small>매물 ${gil(x.s.listings)}건</small><i><u style="width:${spdW}%"></u></i></div>
      <div class="pr"><b>${gil(x.s.sell)}<small style="display:inline;margin-left:2px">길</small></b><small>${NOCOST ? `세금 뒤 ${gil(x.s.sell == null ? null : x.s.sell * (1 - (lastC ? lastC.tax : 0)))}` : `재료비 ${gil(x.cost)}`}</small></div>
      <div class="pill ${pillCls(x)}">${XX && x.net != null ? `<b>${perTxt(x.perCur)}길</b><small class="cu" title="${esc(r.job)} 1개당">${esc(curTiny(r.job))}${curTiny(r.job).length > 7 ? '' : ' 1개당'}</small></div>` : `<b>${x.net == null ? '시세 없음' : sgn(x.net)}</b>${x.net == null ? '' : `<small${G ? ' class="dup"' : ''}>${G ? `하루 ${perDayTxt(x.perDay)}개` : pct(x.margin)}</small>`}</div>`}
${cartPlus(r)}
      ${dim && x.why ? `<div class="why">${esc(x.why)}</div>` : ''}</div>`;
  }
  function filterSummary(S, meta) {
    const F = S[P], PT = periodTxt(meta), a = [];
    a.push(`<b>${PT} ${F.minSales}건↑</b> 팔림`); a.push(`${SIMPLE ? '개당 ' : ''}남는 돈 <b>${gil(F.minProfit)}길↑</b>`); if (!SIMPLE) a.push(`수익률 <b>${F.minMargin}%↑</b>`);
    a.push(`매물 <b>${F.maxListings}건↓</b>`); if (F.maxDays) a.push(`<b>${F.maxDays}일</b> 안에 다 팔림`); if (!SIMPLE && F.matRatio) a.push(`재료 넉넉 <b>${F.matRatio}배↑</b>`);
    return a.join(' · ');
  }
  function fpanHtml(S, meta) {
    const F = S[P], PT = periodTxt(meta);
    const f = (k, t, sm, lo, hi, step) => `<label>${t}<small>${sm}</small><input type="number" data-f="${k}" min="${lo}" max="${hi}" step="${step || 1}" value="${esc(F[k])}"></label>`;
    return `<div class="card fpan">
      ${f('minSales', `${PT} 판매 건수 ≥`, '너무 안 팔리는 템 빼기', 0, 999)}
      ${f('minProfit', SIMPLE ? '개당 남는 돈 ≥ (길)' : '남는 돈 ≥ (길)', G ? '1개 캐서 팔 때 (세금 뺀 값)' : EX ? '1개 팔 때 (세금 뺀 값)' : '1개 만들어 팔 때', -1000000, 10000000, G || EX ? 50 : 500)}
      ${SIMPLE ? '' : f('minMargin', '수익률 ≥ (%)', '재료비 대비 남는 비율', -100, 10000, 5)}
      ${f('maxListings', '지금 매물 ≤ (건)', '경쟁 매물이 너무 많으면 빼기', 0, 9999)}
      ${f('maxDays', '다 팔리는 날 ≤ (0=안 봄)', '내 것까지 팔리는 데 걸리는 날', 0, 365)}
      ${SIMPLE ? '' : f('matRatio', '재료 넉넉함 ≥ (배)', '재료 판매량 ÷ 필요량 (NPC·채집 제외)', 0, 100, 0.5)}
      <div class="fend"><button type="button" class="btn2 ghost" data-freset="1">필터 기본값</button><button type="button" class="btn2 ghost" data-fall="1">필터 전부 풀기</button></div></div>`;
  }
  let CW = 360, chartTr = null, chartGeo = null, rzT = 0;
  function fitChart() {
    const sv = host && host.isConnected && host.querySelector('svg.chart'); if (!sv || !chartTr) return;
    const pe = sv.parentElement, cs = getComputedStyle(pe), w = Math.floor(pe.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)); if (w > 120 && Math.abs(w - CW) > 4) { CW = w; sv.outerHTML = chart(chartTr); }
    bindChart();
  }
  // 마우스 대면(폰은 누르면) 그날 가격·팔린 개수 말풍선
  function bindChart() {
    const sv = host && host.querySelector('svg.chart'); if (!sv || sv._hov || !chartTr || !chartGeo) return; sv._hov = 1;
    const tr = chartTr, G = chartGeo, pe = sv.parentElement;
    if (getComputedStyle(pe).position === 'static') pe.style.position = 'relative';
    let tip = pe.querySelector(':scope > .ctip'); if (!tip) { tip = document.createElement('div'); tip.className = 'ctip'; pe.appendChild(tip); } tip.hidden = true;
    const hl = sv.querySelector('.hov line'), hc = sv.querySelector('.hov circle'), hg = sv.querySelector('.hov');
    const hide = () => { tip.hidden = true; hg.style.display = 'none'; };
    const show = e => {
      const r = sv.getBoundingClientRect(); if (!r.width) return;
      const k = r.width / G.W, x = (e.clientX - r.left) / k;
      const i = G.n === 1 ? 0 : Math.max(0, Math.min(G.n - 1, Math.round((x - G.pl) / (G.W - G.pl - G.pr) * (G.n - 1))));
      const v = tr.m[i], u = tr.u[i] || 0, cx = G.X(i), cy = v == null ? null : G.Y(v);
      hg.style.display = ''; hl.setAttribute('x1', cx); hl.setAttribute('x2', cx);
      if (cy == null) hc.style.display = 'none'; else { hc.style.display = ''; hc.setAttribute('cx', cx); hc.setAttribute('cy', cy); }
      tip.innerHTML = `${esc(tr.d[i])} · ${v == null ? '안 팔림' : gil(v) + ' 길'}<small>${v == null ? '이날 거래 없음' : '그날 판매 중간값 · ' + u + '개 팔림'}</small>`;
      tip.hidden = false;
      const pr = pe.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      const ax = r.left - pr.left - pe.clientLeft + pe.scrollLeft + cx * k, ay = r.top - pr.top - pe.clientTop + pe.scrollTop + (cy == null ? G.pt : cy) * k;
      const lx = pe.scrollLeft + Math.max(4, Math.min(pe.clientWidth - tw - 4, ax - pe.scrollLeft - tw / 2));
      let ty = ay - th - 10; if (ty < pe.scrollTop) ty = ay + 12;
      tip.style.transform = `translate(${lx}px,${ty}px)`;
    };
    sv.addEventListener('pointermove', show); sv.addEventListener('pointerdown', show);
    sv.addEventListener('pointerleave', hide); sv.addEventListener('pointercancel', hide);
  }
  addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(fitChart, 150); });
  function chart(tr) {
    if (!tr || !tr.d || !tr.m || !tr.m.some(v => v != null)) return '<div class="empty" style="padding:16px">이 기간엔 팔린 기록이 없어요.</div>';
    chartTr = tr;
    // 칸 실제 폭(CW)으로 그림 → 넓은 화면에서도 글자 크기 그대로 (fitChart 가 폭 바뀌면 다시 그림)
    const W = CW, H = 170, pl = 8, pr = 8, pt = 22, pb = 34, gap = 18, n = tr.d.length, ms = tr.m.filter(v => v != null);
    let lo = Math.min(...ms), hi = Math.max(...ms); if (hi === lo) { hi *= 1.05; lo *= 0.95; } if (hi === lo) hi = lo + 1;
    const umax = Math.max(1, ...tr.u), X = i => pl + (W - pl - pr) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => pt + (H - pt - pb - gap) * (1 - (v - lo) / (hi - lo));
    const pts = tr.m.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = pts.length > 1 ? `${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - pb} L${pts[0][0].toFixed(1)} ${H - pb}Z` : '';
    const bw = Math.max(3, (W - pl - pr) / n * 0.5);
    const bars = tr.u.map((u, i) => u ? `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${(H - pb + 14 - 12 * u / umax).toFixed(1)}" width="${bw.toFixed(1)}" height="${(12 * u / umax).toFixed(1)}" rx="1.5" fill="#cfc8f5"/>` : '').join('');
    chartGeo = { W, H, pl, pr, pt, n, X, Y };
    const last = pts[pts.length - 1], imax = tr.m.indexOf(Math.max(...ms)), imin = tr.m.indexOf(Math.min(...ms));
    const lab = (i, v, up) => `<text x="${Math.min(W - 4, Math.max(4, X(i))).toFixed(1)}" y="${(Y(v) + (up ? -6 : 14)).toFixed(1)}" font-size="10.5" font-weight="600" fill="${up ? '#1f9d55' : '#d93d42'}" text-anchor="${X(i) < 40 ? 'start' : X(i) > W - 40 ? 'end' : 'middle'}">${gil(v)}</text>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="날짜별 판매가 추이"><defs><linearGradient id="mkcG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c6cf0" stop-opacity=".28"/><stop offset="1" stop-color="#7c6cf0" stop-opacity="0"/></linearGradient></defs>
      <line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="#e7e4ef"/>${area ? `<path d="${area}" fill="url(#mkcG)"/>` : ''}<path d="${line}" fill="none" stroke="#5b4be0" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" fill="#5b4be0"/>`).join('')}<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4.5" fill="#5b4be0" stroke="#fff" stroke-width="2"/>
      ${ms.length > 1 ? lab(imax, tr.m[imax], true) + (imin !== imax ? lab(imin, tr.m[imin], false) : '') : ''}${bars}
      <text x="${pl}" y="${H - 4}" font-size="10.5" font-weight="500" fill="#8d89a0">${esc(tr.d[0])}</text><text x="${W - pr}" y="${H - 4}" font-size="10.5" font-weight="500" fill="#8d89a0" text-anchor="end">${esc(tr.d[n - 1])}</text>
      <text x="${W / 2}" y="${H - 4}" font-size="10" font-weight="500" fill="#a7a3b8" text-anchor="middle">막대 = 그날 팔린 개수</text>
      <g class="hov" style="display:none;pointer-events:none"><line x1="0" x2="0" y1="${pt - 6}" y2="${H - pb}" stroke="#5b4be0" stroke-opacity=".35" stroke-dasharray="3 3"/><circle r="5" fill="#fff" stroke="#5b4be0" stroke-width="2.4"/></g></svg>`;
  }
  function srcTag(m) {
    const s = m.source;
    if (s === '거래소') return m.world && !String(m.world).startsWith('매물 없음') ? `<span class="src mb">🛒 ${esc(String(m.world).split(' (')[0])}</span>` : '<span class="src no">🛒 매물 없음</span>';
    if (s === 'NPC') return '<span class="src npc">🏪 NPC</span>';
    if (s === '직접 제작') return `<span class="src mk">🔨 직접 제작${m.ra > 1 ? ` ×${m.ra}` : ''}</span>`;
    if (s === '교환') return `<span class="src ex">🪙 교환${m.world ? ' · ' + esc(m.world) : ''}</span>`;
    if (/채집/.test(s || '')) return `<span class="src gt">⛏ ${esc(s)}</span>`;
    return `<span class="src">${esc(s || '-')}</span>`;
  }
  // 📈 담기 버튼 (재료 줄 · 채집 · 교환 상세) — 이미 트래킹 중이면 ✓
  let trFrom = '';
  const trkBtn = (id, name, qty, big) => { if (!id || !A.track) return ''; const on = A.track.has(id); return `<button type="button" class="tk${on ? ' on' : ''}${big ? ' big' : ''}" data-trk="${id}" data-trn="${esc(name)}" data-trq="${Math.max(1, Math.ceil(qty || 1))}" title="${on ? '📈 재료 트래킹에 있어요' : '📈 재료 트래킹에 담아서 쌀 때 알림 받기'}">${on ? '✓ 트래킹 중' : '📈 담기'}</button>`; };
  function matHtml(m) {
    const d = Math.min(3, m.depth || 0), gtag = m.g ? `<i class="tg info" title="${esc(m.g)} Lv${m.gl || ''}">⛏ ${esc(m.g)}${m.gl ? ' ' + m.gl : ''}${m.tm ? ' ⏰' : ''}</i>` : '';
    const tg = m.other ? `<button type="button" class="tgl" data-mk="${m.id}" data-to="${m.other.to}" title="${m.other.to === 'craft' ? '직접 만들면' : '사면'} 개당 ${gil(m.other.unit)}길">${m.other.to === 'craft' ? '🔨 만들기로' : '🛒 사기로'} (${gil(m.other.unit)})</button>` : '';
    const mi = m.id && A.icon ? A.icon(m.id, '', false) : '';
    return `<div class="mat d${d}"><div class="mn">${mi ? `<span class="mi" aria-hidden="true">${mi}</span>` : ''}<b>${esc(m.name)}</b>${srcTag(m)}${gtag}${tg}${trkBtn(m.id, m.name, m.need || m.amount)}</div><div class="q2">${gil(m.amount)}개 × ${gil(m.unit)}</div><div class="sub2">${gil(m.subtotal)}<small>길</small></div></div>`;
  }
  function wfHtml(sell, tax, cost, net, x) {
    const noCost = NOCOST;
    if (sell == null) return '';
    const mx = Math.max(sell, cost || 0, 1), w = v => Math.max(1.5, Math.min(100, (Math.abs(v || 0) / mx) * 100)).toFixed(1) + '%';
    return `<div class="wf"><div><span>판매가</span><i style="width:${w(sell)};background:#5b4be0"></i><b>${gil(sell)}</b></div>
      <div><span>− 판매세 ${Math.round(tax * 100)}%</span><i style="width:${w(sell * tax)};background:#f0a35e"></i><b>−${gil(sell * tax)}</b></div>
      ${noCost ? '' : `<div><span>− 재료비</span><i style="width:${w(cost)};background:#e5747a"></i><b>−${gil(cost)}</b></div>`}
      <div class="tot"><span>= 남는 돈</span><i style="width:${w(net)};background:${net >= 0 ? '#1f9d55' : '#d93d42'}"></i><b style="color:${net >= 0 ? 'var(--good)' : 'var(--bad)'}">${sgn(net)}</b></div>${XX && x && x.perCur != null ? `<div class="tot"><span>${(x.r.resultAmount || 1) > 1 ? `×${x.r.resultAmount}개 ` : ''}÷ ${esc(curShort(x.r.job))} ${gil(EX ? x.r.level : x.r.spend)}</span><i style="width:2%;background:#7c6cf0"></i><b style="color:#5b34b0">${perTxt(x.perCur)} / 개</b></div>` : ''}</div>`;
  }
  function srvHtml(ds, x, C) {
    const meta = C.meta, rows = (meta.servers || []).filter(s => s.key !== 'dc').map(s => { const v = view(ds, x.r, s.key); const net = v.sell != null && x.cost != null ? v.sell * (1 - C.tax) - x.cost : null; return { s, v, net, per: net == null || !XX ? null : net * (x.r.resultAmount || 1) / ((EX ? x.r.level : x.r.spend) || 1) }; });
    const mx = Math.max(1, ...rows.map(o => o.v.sell || 0)), best = rows.reduce((a, o) => o.net != null && (!a || o.net > a.net) ? o : a, null);
    return `<div class="srv"><div class="h"><span>서버</span><span>판매가</span><b>판매가</b><b>${XX ? esc(curShort(x.r.job)) + ' 1개당' : '남는 돈'}</b></div>${rows.map(o => `<div class="${o === best ? 'top' : ''}${o.s.key === C.key ? ' cur' : ''}"><span>${o === best ? '👑 ' : ''}${esc(o.s.name)}</span><i style="width:${((o.v.sell || 0) / mx * 100).toFixed(1)}%"></i><b>${gil(o.v.sell)}</b><b class="n" style="color:${o.net == null ? 'var(--sub)' : o.net >= 0 ? 'var(--good)' : 'var(--bad)'}">${o.net == null ? '-' : XX ? perTxt(o.per) : sgn(o.net)}</b></div>`).join('')}</div>
      <div class="legend"><span>👑 = 남는 돈이 제일 많은 서버</span>${NOCOST ? '<span>남는 돈 = 판매가에서 판매세만 뺀 값</span>' : ''}<span>각 서버 판매가는 그 서버 ${periodTxt(meta)} 판매 기준</span></div>`;
  }
  function evHtml(d) {
    const W = (d && d.evidence && d.evidence.worlds) || []; if (!W.length) return '';
    return `<details class="ev"><summary>서버별 최근 거래 · 지금 싼 매물</summary><div class="evw">${W.map(w => `<div><h4>${esc(w.world)}${w.home ? ' (기본)' : ''}</h4>
      <div>중앙값 <b>${gil(w.median)}</b> · 판매 ${w.sales}건${w.dropped ? ` · 이상 거래 ${w.dropped}건 뺌` : ''}</div>
      ${(w.recent || []).slice(0, 4).map(s => `<div class="${s.odd ? 'od' : ''}">${esc(s.when)} · ${gil(s.price)}${s.qty > 1 ? ' ×' + s.qty : ''}${s.hq ? ' HQ' : ''}</div>`).join('') || '<div>최근 판매 없음</div>'}
      ${(w.cheap || []).length ? `<div style="margin-top:4px;color:var(--sub)">매물: ${(w.cheap || []).slice(0, 3).map(c => gil(c.price) + (c.qty > 1 ? '×' + c.qty : '')).join(' · ')}</div>` : ''}</div>`).join('')}</div></details>`;
  }
  function liveHtml(x, C) {
    const L = liveMap[x.r.id];
    if (!L) return `<button type="button" class="btn2 ghost" data-live="1">⚡ 지금 시세로 다시 계산</button>`;
    if (L.loading) return `<div class="live"><div class="lh"><span><span class="spin"></span>지금 시세 받는 중…</span></div></div>`;
    if (L.err) return `<div class="live"><div class="lh"><span>⚡ 지금 시세를 못 받았어요</span><button type="button" class="btn2 ghost" data-live="1">다시</button></div><div class="note">${esc(L.err)}</div></div>`;
    const d = L.data, cur = d.worlds.find(w => w.key === C.key) || d.worlds[0];
    return `<div class="live"><div class="lh"><span>⚡ 방금 받은 시세 <small>${esc(d.time)} · ${esc(cur.name)} 기준</small></span><button type="button" class="btn2 ghost" data-live="1" style="padding:6px 12px">새로</button></div>
      <div class="lg"><div><span>판매가 (중앙값)</span><b>${gil(d.sell)}</b></div><div><span>${NOCOST ? '최저 매물 (지금)' : '재료비 (지금 매물)'}</span><b>${gil(NOCOST ? cur.min : d.cost)}</b></div>${XX ? `<div><span>${esc(curShort(x.r.job))} 1개당</span><b style="color:${d.net == null ? 'inherit' : d.net >= 0 ? 'var(--good)' : 'var(--bad)'}">${d.net == null ? '-' : perTxt(d.net * (x.r.resultAmount || 1) / ((EX ? x.r.level : x.r.spend) || 1))}</b></div>` : `<div><span>남는 돈</span><b style="color:${d.net == null ? 'inherit' : d.net >= 0 ? 'var(--good)' : 'var(--bad)'}">${sgn(d.net)}</b></div>`}</div>
      <div class="srv" style="margin-top:10px"><div class="h"><span>서버</span><span></span><b>최저 매물</b><b>7일 중앙값</b></div>${d.worlds.filter(w => w.key !== 'dc').map(w => `<div class="${w.key === C.key ? 'cur' : ''}"><span>${esc(w.name)}</span><span style="font-size:11.5px;color:var(--sub);font-weight:500">매물 ${w.listings} · 업로드 ${esc(w.uploaded)}</span><b>${gil(w.min)}</b><b class="n">${gil(w.median7)}</b></div>`).join('')}</div>
      <div class="note">${NOCOST ? '판매가는 방금 받은 최근 7일 판매 중앙값, 남는 돈은 판매세만 뺀 값이에요. 매시간 표보다 더 최신이에요.' : ''}</div>${NOCOST ? '' : `<div class="note">재료비는 지금 올라온 매물을 필요한 만큼 싼 것부터 샀다고 치고 다시 셌어요 (구매세 ${Math.round((C.meta.buyerTax || 0.05) * 100)}% 포함). 매시간 표보다 더 최신이에요.</div>`}</div>`;
  }
  let useBusy = false, useErr = null;
  function usesHtml(r, C) {
    if (!G) return '';
    const cname = 'craft-' + (QK[C.S.quality] || 'nq'), cds = DS[cname];
    const head = `<div class="sec">🔨 이걸로 만들면 <small>${esc(C.S.quality)} 제작 시세 · 중간재료로 들어가는 것까지</small></div>`;
    if (!USE || !cds || !cds.rows) {
      if (!useBusy && !useErr) { useBusy = true; Promise.all([useIndex(A), dataset(cname)]).then(() => { useBusy = false; draw(); }, e => { useBusy = false; useErr = e; draw(); }); }
      return head + (useErr ? `<div class="why">제작 정보를 못 받았어요 (${esc(useErr.message)}) <button type="button" class="btn2 ghost" data-useretry="1">다시</button></div>` : '<div class="loading"><span class="spin"></span>이 재료로 만드는 템 찾는 중… (처음 한 번)</div>');
    }
    const byId = cds._byId || (cds._byId = new Map(cds.rows.map(o => [o.id, o])));
    const L = (USE.get(r.item || r.id) || []).map(u => { const row = byId.get(u.rid); if (!row) return null; const s = view(cds, row, C.key); return { u, row, s, net: s.sell != null && row.cost != null ? s.sell * (1 - C.tax) - row.cost : null }; }).filter(Boolean);
    if (!L.length) return head + '<div class="usex"><p class="none">이걸 재료로 쓰는 제작 레시피가 없어요.</p></div>';
    const prof = L.filter(o => o.net != null && (o.s.sales || 0) > 0).sort((a, b) => b.net - a.net).slice(0, 2);
    const lst = L.filter(o => (o.s.listings || 0) > 0).sort((a, b) => b.s.listings - a.s.listings).slice(0, 2);
    const it = (o, v) => `<button type="button" class="use" data-craftq="${esc(o.row.name)}" title="⚒️ 제작 수익에서 열기"><span class="ic" aria-hidden="true">${iconOf(o.row)}</span><span class="un"><b>${esc(o.row.name)}</b><small>${esc(o.row.job)} Lv${o.row.level} · ${o.u.amt ? `1회 ${gil(o.u.amt)}개 넣음` : '중간재료 거쳐 들어감'}</small></span><span class="uv">${v}</span></button>`;
    return head + `<div class="usex"><div class="ug"><div class="uh">💰 제일 많이 남는 제작품</div>${prof.length ? prof.map(o => it(o, `<b class="${o.net >= 0 ? 'p' : 'm'}">${sgn(o.net)}길</b><small>개당 남는 돈</small>`)).join('') : '<p class="none">최근 팔린 제작품이 없어요</p>'}</div>
      <div class="ug"><div class="uh">🏪 매물이 제일 많은 제작품</div>${lst.length ? lst.map(o => it(o, `<b>${gil(o.s.listings)}건</b><small>지금 매물</small>`)).join('') : '<p class="none">매물이 없어요</p>'}</div></div>
      <p class="uft">레시피 ${gil(L.length)}개에 쓰여요 · 누르면 ⚒️ 제작 수익에서 열려요</p>`;
  }
  // ☆ 즐겨찾기 → ⭐ 즐겨찾기 탭 · 제작 수익 = 완성품(레시피, 📈 「⭐ 완성품 기준」에도 나옴) · 채집 · 교환 = 그냥 템
  const favBtn = r => {
    if (!A.track || !A.track.fav) return '';
    if (P === 'craft') { const on = A.track.fav.has(r.id % HQ_OFF); return `<button type="button" class="star${on ? ' on' : ''}" data-fav="${r.id % HQ_OFF}" data-favi="${r.item || ''}" data-favn="${esc(r.name)}" aria-pressed="${on}" title="⭐ 누르면 ⭐ 즐겨찾기 탭 · 재료 트래킹 「완성품 기준」에 담겨요">${on ? '★ 즐겨찾기' : '☆ 즐겨찾기'}</button>`; }
    if (!A.track.fav.hasItem) return '';
    const id = r.item || r.id, on = A.track.fav.hasItem(id);
    return `<button type="button" class="star${on ? ' on' : ''}" data-favit="${id}" data-favr="${r.id}" aria-pressed="${on}" title="⭐ 누르면 ⭐ 즐겨찾기 탭에 담겨요">${on ? '★ 즐겨찾기' : '☆ 즐겨찾기'}</button>`;
  };
  function favItem(r) {
    const o = { id: r.item || r.id, n: r.name, k: G ? 'gather' : 'exchange' };
    if (G) Object.assign(o, { job: r.job, lv: r.level });
    else Object.assign(o, { cur: r.job, den: EX ? r.level : r.spend, ra: r.resultAmount || 1, cost: EC ? r.cost : 0, mk: EC ? 1 : 0, job: EC ? r.craftJob : '', lv: EC ? r.level : null });
    return o;
  }
  // 상세: 만들 횟수 − n + · 「🛒 장바구니에 담기」 (담겨 있으면 「🛒 n회 담김 · 고치기」)
  const cartN = {};
  function addBar(r) {
    if (!CC || !A.cart) return '';
    const inC = A.cart.get(r.id), n = cartN[r.id] != null ? cartN[r.id] : inC ? inC.times : 1, ra = r.resultAmount || 1;
    const btn = !inC ? `<button type="button" class="btn2" data-cset="${r.id}">🛒 장바구니에 담기</button>`
      : n === inC.times ? `<button type="button" class="btn2 ghost" data-cgo="1" title="🛒 장바구니 탭에서 고쳐요">🛒 ${gil(inC.times)}회 담김 · 고치기</button>`
      : `<button type="button" class="btn2" data-cset="${r.id}">🛒 ${gil(n)}회로 고치기</button>`;
    return `<div class="addbar"><span class="cstep-l">만들 횟수</span><span class="cstep"><button type="button" data-cstep="-1" aria-label="한 번 덜">−</button><input type="number" min="1" max="999" value="${n}" data-cn="${r.id}" aria-label="만들 횟수"><button type="button" data-cstep="1" aria-label="한 번 더">+</button></span><span class="cstep-l">회${ra > 1 ? ` (${gil(n * ra)}개)` : ''}</span>${btn}</div>`;
  }
  function detHtml(ds, x, C) {
    if (!x) return `<div class="empty">왼쪽 목록에서 템을 누르면<br>남는 돈 계산 · 가격 추이 · 서버별 값${NOCOST ? '' : ' · 재료'}${XX ? ' · 교환 장소' : ''}${NOCOST && !XX ? '이' : '가'} 여기 나와요.</div>`;
    const r = x.r, m = NOCOST ? null : detailOf(ds, r), meta = C.meta; let d = m && m.d;
    trFrom = '⚒️ ' + r.name;
    if (NOCOST) d = ds.details[r.id] || null;
    const cur = XX ? curShort(r.job) : '', den = EX ? r.level : r.spend;
    const tr = d && d.views && d.views[C.key] && d.views[C.key].trend;
    // 교환 장소(📍)는 아래 「어디서 바꾸나」에 따로 있어서 알아둘 것에선 뺌
    const bds = (r.badges || []).concat(x.s.badges || []).filter(b => !(XX && /^📍/.test(b.text || '')));
    const bigX = () => `<div class="big${x.net < 0 ? ' neg' : ''}"><div><div class="k">${esc(cur)} 1개당</div><div class="v">${x.perCur >= 0 ? '+' : ''}${perTxt(x.perCur)}<small>길</small></div></div><div class="r">${EX ? `1개 팔면 남는 돈 ${sgn(x.net)}길` : `1회 만들어 팔면 ${sgn(x.net * (r.resultAmount || 1))}길`}<br>하루 ${perDayTxt(x.perDay)}개 팔림 (시장 전체)</div></div>`;
    // 교환 흐름: 화폐 → 받는 것 → 팔면
    const flow = !XX ? '' : `<div class="xchg"><span class="cur">${ICON_X[r.cat] || '🎟'} ${esc(cur)} ${gil(den)}개</span><span class="ar">→</span><span>${EX ? `${esc(r.name)} ${gil(r.resultAmount || 1)}개` : `${esc(r.mat || '')} ${gil(r.matQty || 0)}개`}</span>${EC ? `<span class="ar">+ 나머지 재료 ${gil(x.cost * (r.resultAmount || 1))}길 →</span><span>${esc(r.name)} ${gil(r.resultAmount || 1)}개</span>` : ''}${x.net != null ? `<span class="ar">→ 팔면</span><span>${sgn(x.net * (r.resultAmount || 1))}길</span>` : ''}</div>`;
    const srcs = (d && d.sources) || [];
    const where = !XX ? '' : `<div class="sec">📍 어디서 바꾸나</div>${srcs.length ? `<div class="where">${srcs.map(t => { const i = t.indexOf(' — '), a = i >= 0 ? t.slice(0, i).trim() : '', b = i >= 0 ? t.slice(i + 3) : t; return `<div>${a ? `<b>${esc(a)}</b>` : ''}${esc(b)}</div>`; }).join('')}</div>` : d ? '<div class="legend">교환 장소 정보가 없어요.</div>' : '<div class="loading"><span class="spin"></span>받는 중…</div>'}`;
    const big = x.net == null ? `<div class="big na"><div><div class="k">남는 돈</div><div class="v">시세가 없어서 계산 못 해요</div></div></div>`
      : XX ? bigX() : `<div class="big${x.net < 0 ? ' neg' : ''}"><div><div class="k">1개 ${G ? '캐서' : '만들어'} 팔면 남는 돈</div><div class="v">${sgn(x.net)}<small>길</small></div></div><div class="r">${G ? `하루 ${perDayTxt(x.perDay)}개 팔림 (시장 전체)<br>지금 매물 ${gil(x.s.listings)}건` : `수익률 ${pct(x.margin)}<br><span title="${DAILY_TIP}" style="cursor:help">하루 벌이 ${sgn(x.daily)}길 ⓘ</span><br><small style="font-size:11.5px;font-weight:500;opacity:.8">시장 전체 판매량 기준 · 실제론 더 적어요</small>`}</div></div>`;
    const srvName = ((meta.servers || []).find(s => s.key === C.key) || {}).name || '통합';
    return `<div class="x"><button type="button" data-close="1">닫기</button></div>
      <div class="dh"><h2><span class="ic" aria-hidden="true">${iconOf(r, true)}</span><span>${esc(r.name)}${nameHq(r) ? ' <i class="tg hq" style="vertical-align:3px">✨ HQ</i>' : ''}</span></h2>${favBtn(r)}${window.JamMarketFC && window.JamMarketFC.sellBtn ? window.JamMarketFC.sellBtn(r.item || r.id) : ''}${G || EX ? trkBtn(r.item || r.id, r.name, 99, true) : ''}${G ? gaBtn(r, true) : ''}</div>
      <p class="meta">${EX ? `${esc(r.job)}로 교환 · NQ로 받음 · ${esc(srvName)} 기준</p>` : EC ? `${esc(r.craftJob)} Lv${r.level}${r.stars ? ' ' + '★'.repeat(r.stars) : ''}${r.resultAmount > 1 ? ` · 한 번에 ${r.resultAmount}개` : ''} · ${esc(r.job)} 재료 · ${esc(srvName)} 기준</p>` : `${esc(r.job)} Lv${r.level}${r.stars ? ' ' + '★'.repeat(r.stars) : ''} · ${G ? esc(r.cat === '일반' ? '언제든 캘 수 있음' : r.cat === '시간 한정' ? '⏰ 정해진 시간에만 캘 수 있음' : r.cat) : esc(r.cat)}${r.sub ? ' · ' + esc(r.sub) : ''}${r.resultAmount > 1 ? ` · 한 번에 ${r.resultAmount}개` : ''}${tierTag(r) ? ` · ${r.tier}차 제작템` : ''} · ${esc(srvName)} 기준</p>`}
      ${addBar(r)}${flow}${big}
      <div class="facts"><div><span>하루 판매</span><b>${perDayTxt(x.perDay)}개</b></div><div><span>지금 매물</span><b>${gil(x.s.listings)}건</b></div><div><span>최저 매물</span><b>${gil(x.s.minListing)}</b></div><div><span>다 팔리는 데</span><b>${x.s.sellDays == null ? '-' : '~' + Math.ceil(x.s.sellDays) + '일'}</b></div></div>
      ${!x.scope ? `<div class="why" style="margin-top:8px">내 설정 레벨 밖이에요 (${esc(EC ? r.craftJob : r.job)} Lv${r.level}) — ⚙️ 내 설정에서 바꿀 수 있어요.</div>` : x.reasons && x.reasons.length ? `<div class="why" style="margin-top:8px">지금 필터에서 빠져요: ${esc(x.reasons.join(' · '))}</div>` : ''}
      <div class="sec">돈 계산 <small>판매가는 ${periodTxt(meta)} 판매 중앙값·매물 보정</small></div>${wfHtml(x.s.sell, C.tax, x.cost, x.net, x)}
      <div style="margin-top:12px">${liveHtml(x, C)}</div>${EX ? where : ''}${usesHtml(r, C)}
      ${bds.length ? `<div class="sec">알아둘 것</div><div class="bdg">${bds.map(b => `<div>${badgeTag(b)}<span>${esc(tidy(b.tip || b.detail || ''))}</span></div>`).join('')}</div>` : ''}
      <div class="sec">가격 추이 <small>${tr && tr.change != null ? `처음보다 <b style="color:${tr.change >= 0 ? 'var(--good)' : 'var(--bad)'}">${tr.change >= 0 ? '+' : ''}${tr.change.toFixed(1)}%</b>` : esc(srvName) + ' · 날마다 중앙값'}</small></div>
      ${d ? chart(tr) : '<div class="loading"><span class="spin"></span>상세 받는 중…</div>'}
      <div class="sec">서버별로 팔면 <small>${NOCOST ? '판매세 뺀 값' : '재료비는 같다고 보고'}</small></div>${srvHtml(ds, x, C)}
      ${NOCOST ? '' : `<div class="sec">재료 <small>${m ? `1회 재료비 ${gil(x.cost * (r.resultAmount || 1))}길` : ''}</small></div>
      ${m ? `<div class="mats">${m.materials.map(matHtml).join('')}</div><div class="legend"><span>🛒 거래소(제일 싼 서버)</span><span>🏪 NPC 상점</span><span>🔨 직접 제작</span><span>⛏ 채집 가능</span>${EC ? '<span>🪙 교환 재료는 길 대신 화폐로 셈</span>' : ''}<span>버튼으로 사기 ↔ 만들기 바꾸면 모든 계산에 반영</span></div>${d.detailDesc ? `<div class="legend">${esc(tidy(d.detailDesc))}</div>` : ''}` : '<div class="loading"><span class="spin"></span>재료 받는 중…</div>'}`}
      ${EC ? where : ''}${evHtml(d)}`;
  }

  function heroX(hp, inScope, top, bestDaily, avgM) {
    const catName = UI.cat === 'all' ? '화폐' : UI.cat, n = inScope.filter(catOk).length, ra = r => r.resultAmount || 1;
    return `<div class="card best" data-id="${top ? top.r.id : ''}" role="button" tabindex="0"><div class="k">🏆 ${esc(catName)} 1개당 제일 남는 ${EX ? '교환' : '제작'}</div>${top ? `<div class="nm"><span class="ic">${iconOf(top.r, true)}</span><span>${esc(top.r.name)}</span></div><div class="v">+${perTxt(top.perCur)}<small style="color:#d9d3ff">길 / ${esc(curShort(top.r.job))} 1개</small></div><div class="d">${EX ? `${esc(curShort(top.r.job))} ${gil(top.r.level)}개 → ${gil(ra(top.r))}개 · 1개 팔면 ${sgn(top.net)}길` : `${esc(curShort(top.r.job))} ${gil(top.r.spend)}개 + ${gil(top.cost * ra(top.r))}길 → 1회 ${sgn(top.net * ra(top.r))}길`}</div>` : '<div class="d" style="margin-top:10px">지금 필터를 통과한 템이 없어요</div>'}</div>
        <div class="card"><div class="k">✅ 추천 목록</div><div class="v">${gil(hp.length)}<small>개</small></div><div class="d">${EX ? `${esc(catName)}로 바꿀 수 있는 ${gil(n)}개 중 필터 통과` : `내 제작 레벨로 만들 수 있는 ${gil(n)}개 중 필터 통과`}</div></div>
        <div class="card"><div class="k">📈 상위 20개 보통</div><div class="v">${avgM == null ? '-' : perTxt(avgM)}<small>길 / 1개</small></div><div class="d">${esc(catName)} 1개당 (중앙값)</div></div>
        <div class="card"><div class="k">🔥 제일 잘 팔리는 템</div><div class="v" style="font-size:22px">${bestDaily ? perDayTxt(bestDaily.perDay) + '<small>개/일</small>' : '-'}</div><div class="d">${bestDaily ? `${esc(bestDaily.r.name)} · 1개당 ${perTxt(bestDaily.perCur)}길` : ''}</div></div>`;
  }
  /* ---------- 화면 ---------- */
  let lastC = null, lastDs = null, dsErr = null;
  function draw() {
    if (!host || !host.isConnected) return;
    const S = A.settings(), meta = A.meta(); if (!meta) return;
    const name = dsName(S), ds = DS[name];
    if (dsErr && dsErr.name === name) { host.innerHTML = `<div class="mkc"><div class="card empty">시세표를 못 받았어요.<br><small>${esc(dsErr.e.message)}</small><br><button type="button" class="btn2" data-reload="1" style="margin-top:10px">다시 시도</button></div></div>`; return; }
    if (!ds || !ds.rows) {
      host.innerHTML = `<div class="mkc"><div class="card loading"><span class="spin"></span>${G ? '채집' : EX ? '교환템' : EC ? esc(S.quality) + ' 교환 재료 제작' : esc(S.quality) + ' 제작'} 시세표 받는 중… (약 ${G ? '0.9' : EX ? '1.8' : EC ? (S.quality === '통합' ? '1.7' : '0.9') : '1'}MB, 처음 한 번)</div></div>`;
      dataset(name).then(() => { dsErr = null; draw(); }, e => { dsErr = { name, e }; draw(); });
      return;
    }
    const C = compute(ds); lastC = C; lastDs = ds;
    gaIdx();
    const by = SORTS.some(o => o[0] === S[P].sort) ? S[P].sort : 'net';
    const inScope = C.all.filter(x => x.scope);
    const pass = sorted(inScope.filter(x => x.passes), by);
    const catCount = c => pass.filter(x => c === 'all' || x.r.cat === c).length;
    let list, dimmed = [];
    if (q) {
      const hit = C.all.filter(x => matchQ(x.r, q));
      list = sorted(hit.filter(x => x.passes && catOk(x)), by);
      dimmed = hit.filter(x => !x.passes || !catOk(x)).sort((a, b) => (b.net != null) - (a.net != null) || (b.s.sales || 0) - (a.s.sales || 0)).slice(0, 30).map(x => Object.assign(x, { why: !x.scope ? `내 설정 레벨 밖 (${x.r.job} Lv${x.r.level})` : x.net == null ? (tidy(x.r.reason) || '최근 판매 기록이 없어요') : !catOk(x) ? `${x.r.cat} 분류 (지금 ${UI.cat} 보는 중)` : x.reasons.join(' · ') }));
    } else list = pass.filter(catOk);
    // 교환은 화폐마다 값어치가 달라서 위 카드도 지금 고른 화폐 분류 안에서만
    const hp = XX ? pass.filter(catOk) : pass;
    curMax = XX ? Math.max(0, ...hp.slice(0, 50).map(x => x.perCur || 0)) : 0;
    const top = hp[0], bestDaily = sorted(hp, G || XX ? 'perDay' : 'daily')[0];
    const t20 = hp.slice(0, 20).map(x => (XX ? x.perCur : G ? x.net : x.margin) || 0).sort((a, b) => a - b), avgM = t20.length ? (t20.length % 2 ? t20[t20.length >> 1] : (t20[t20.length / 2 - 1] + t20[t20.length / 2]) / 2) : null;
    if (sel == null || !C.all.some(x => x.r.id === sel)) sel = (list[0] || {}).r ? list[0].r.id : null;
    const selX = C.all.find(x => x.r.id === sel) || null;
    if (selX && !ds.details[selX.r.id]) loadDetail(ds, selX.r.id).then(() => { if (sel === selX.r.id) draw(); }, () => {});
    const subs = UI.cat === '장비' ? (meta.subs && meta.subs['장비']) || [] : XX && UI.cat === '제작자·채집가 화폐' ? ['제작자', '채집가'] : [];
    const subAll = UI.cat === '장비' ? '장비 전체' : '전체', subIc = s => s === '제작자' ? '⚒️' : s === '채집가' ? '⛏️' : ICON[s] || '';
    const sortLbl = (SORTS.find(s => s[0] === by) || SORTS[0])[1];
    const scroll = host.querySelector('.det') ? host.querySelector('.det').scrollTop : 0, qFocus = document.activeElement && document.activeElement.matches && document.activeElement.matches('.mkc .q input');
    const html = `<div class="mkc${XX ? ' xx' : ''}${CC && A.cart ? ' cc' : ''}">
      <div class="hero">${XX ? heroX(hp, inScope, top, bestDaily, avgM) : `
        <div class="card best" data-id="${top ? top.r.id : ''}" role="button" tabindex="0"><div class="k">🏆 지금 제일 ${G ? '돈 되는 채집' : '남는 장사'} · ${esc(sortLbl.replace(/^\S+ /, ''))}</div>${top ? `<div class="nm"><span class="ic">${iconOf(top.r, true)}</span><span>${esc(top.r.name)}</span></div><div class="v">${sgn(top.net)}<small style="color:#d9d3ff">길 / 1개</small></div><div class="d">${G ? `${esc(top.r.job)} Lv${top.r.level}` : `수익률 ${pct(top.margin)}`} · 하루 ${perDayTxt(top.perDay)}개 팔림</div>` : '<div class="d" style="margin-top:10px">지금 필터를 통과한 템이 없어요</div>'}</div>
        <div class="card"><div class="k">✅ 추천 목록</div><div class="v">${gil(pass.length)}<small>개</small></div><div class="d">내 레벨로 ${G ? '캘' : '만들'} 수 있는 ${gil(inScope.length)}개 중 필터 통과</div></div>
        <div class="card"><div class="k">📈 상위 20개 보통 ${G ? '개당 남는 돈' : '수익률'}</div><div class="v">${avgM == null ? '-' : G ? gil(avgM) + '<small>길</small>' : pct(avgM)}</div><div class="d">${G ? '판매세 뺀 값 (중앙값)' : '재료비 대비 남는 비율 (중앙값)'}</div></div>
        ${G ? `<div class="card"><div class="k">🔥 제일 잘 팔리는 템</div><div class="v" style="font-size:22px">${bestDaily ? perDayTxt(bestDaily.perDay) + '<small>개/일</small>' : '-'}</div><div class="d">${bestDaily ? `${esc(bestDaily.r.name)} · 개당 ${sgn(bestDaily.net)}길` : ''}</div></div>` : `<div class="card" title="${DAILY_TIP}"><div class="k">⏱ 하루 벌이 1위 <span style="cursor:help">ⓘ</span></div><div class="v" style="font-size:22px">${bestDaily ? sgn(bestDaily.daily) + '<small>길/일</small>' : '-'}</div><div class="d">${bestDaily ? esc(bestDaily.r.name) : ''}<br>시장 전체 판매량 기준</div></div>`}`}
      </div>
      <div class="card tools">
        <label class="q"><span aria-hidden="true">🔍</span><input type="search" placeholder="${EX ? '교환템 이름 · 초성으로 찾기 (예: 마테리쟈, 암흑물질)' : EC ? '만들 템 이름 · 초성으로 찾기' : G ? '채집템 이름 · 초성으로 찾기 (예: 구리 광석, ㄹㅂㄷ)' : '템 이름 · 초성으로 찾기 (예: 모그리, ㅁㄱㄹ)'}" value="${esc(q)}" aria-label="템 이름으로 찾기">${q ? '<button type="button" data-qx="1" aria-label="지우기">✕</button>' : ''}</label>
        <span class="lbl">서버</span><span class="sw" data-sw="server">${(meta.servers || []).map(s => `<button type="button" data-v="${esc(s.key)}" class="${s.key === C.key ? 'on' : ''}">${esc(s.name)}</button>`).join('')}</span>
        ${G || EX ? '' : `<span class="lbl">품질</span><span class="sw" data-sw="quality">${['NQ', 'HQ', '통합'].map(v => `<button type="button" data-v="${v}" class="${v === S.quality ? 'on' : ''}">${v}</button>`).join('')}</span>`}
      </div>
      <div class="chips">${CATS.map(([k, t]) => `<button type="button" class="chip${UI.cat === k ? ' on' : ''}" data-cat="${k}">${k === 'all' ? '✦' : ICON[k] || ''} ${t} <b>${gil(catCount(k))}</b></button>`).join('')}
        <span class="sw fbtn" data-sw="sort">${SORTS.map(([k, t]) => `<button type="button" data-v="${k}" class="${k === by ? 'on' : ''}"${k === 'daily' ? ` title="${DAILY_TIP}"` : ''}>${t}</button>`).join('')}</span></div>
      ${subs.length ? `<div class="chips"><button type="button" class="chip sub${!UI.sub ? ' on' : ''}" data-sub="">${subAll}</button>${subs.map(s => `<button type="button" class="chip sub${UI.sub === s ? ' on' : ''}" data-sub="${esc(s)}">${subIc(s)} ${esc(s)} <b>${gil(pass.filter(x => x.r.cat === UI.cat && subOf(x.r) === s).length)}</b></button>`).join('')}</div>` : ''}
      <div class="chips"><button type="button" class="chip" data-fopen="1" aria-expanded="${UI.fopen}">⚙ 필터 ${UI.fopen ? '접기' : '바꾸기'}</button><span class="fsum">${filterSummary(S, meta)} · 판매세 <b>${Math.round(C.tax * 100)}%</b></span></div>
      ${UI.fopen ? fpanHtml(S, meta) : ''}
      <div class="grid"><div class="card list">
        <div class="rhead"><span>#</span><span></span><span>템</span><span class="c-spd">팔리는 속도</span><span class="r">${NOCOST ? '판매가 / 세금 뒤' : '판매가 / 재료비'}</span><span class="r">${XX ? '화폐 1개당' : '1개당 남는 돈'}</span>${CC && A.cart ? '<span title="장바구니">🛒</span>' : ''}</div>
        ${q ? `<div class="fsum" style="padding:4px 12px 8px">「${esc(q)}」 추천 목록에 ${list.length}개${dimmed.length ? ` · 빠진 것 ${dimmed.length}개 (이유 같이 표시)` : ''}</div>` : ''}
        ${list.slice(0, more).map((x, i) => rowHtml(x, i)).join('') || (q && dimmed.length ? '' : `<div class="empty">${q ? (XX ? `「${esc(q)}」 이름의 ${EX ? '교환템' : '교환 재료 레시피'}이 없어요.<br><small>다른 화폐 분류(전체)도 눌러 보세요.</small>` : G ? `「${esc(q)}」 이름의 채집템이 없어요.<br><small>채집 순위에는 광부 · 원예가로 캐는 템만 있어요.</small>` : `「${esc(q)}」 이름으로 만들 수 있는 레시피가 없어요.<br><small>제작 수익 순위에는 만들 수 있는 템만 있어요.</small>`) : '이 조건에 맞는 템이 없어요.<br>⚙ 필터를 풀거나 다른 분류를 골라 보세요.'}</div>`)}
        ${list.length > more ? `<button type="button" class="btn2 ghost more" data-more="1">더 보기 (${gil(list.length - more)}개 남음)</button>` : ''}
        ${dimmed.map(x => rowHtml(x, 0, true)).join('')}
      </div>
      <div class="card det${sheet && !anim.sheet ? ' open' : ''}" aria-live="polite">${detHtml(ds, selX, C)}</div></div>
      <div class="shade${sheet && !anim.sheet ? ' on' : ''}" data-close="1"></div></div>`;
    // 검색칸에 치는 중이면 검색칸 줄(.tools)은 그대로 두고 나머지만 바꿈 (다시 만들면 한글 조합 중인 글자가 끊김)
    const oldRoot = host.querySelector(':scope>.mkc'), oldTools = qFocus && oldRoot && oldRoot.querySelector(':scope>.tools');
    if (oldTools) {
      const tmp = document.createElement('div'); tmp.innerHTML = html;
      const nr = tmp.firstElementChild, nt = nr.querySelector(':scope>.tools');
      [...oldRoot.children].forEach(c => { if (c !== oldTools) c.remove(); });
      let before = true; [...nr.children].forEach(c => { if (c === nt) { before = false; return; } if (before) oldRoot.insertBefore(c, oldTools); else oldRoot.appendChild(c); });
      const lab = oldTools.querySelector('.q'), x = lab && lab.querySelector('[data-qx]');
      if (q && !x) lab.insertAdjacentHTML('beforeend', '<button type="button" data-qx="1" aria-label="지우기">✕</button>'); else if (!q && x) x.remove();
    } else host.innerHTML = html;
    const det = host.querySelector('.det'); if (det && scroll && !anim.det) det.scrollTop = scroll;
    // 가벼운 움직임: 상세는 살짝 떠오르고, 목록은 위에서부터 차례로, 필터는 아래로 펼침, 폰 상세는 아래에서 올라옴
    if (!RM) {
      if (anim.det && det) det.classList.add('swap');
      if (anim.list) { const l = host.querySelector('.list'); if (l) l.classList.add('swap'); }
      if (anim.fopen) { const f = host.querySelector('.fpan'); if (f) f.classList.add('in'); }
    }
    if (anim.sheet) requestAnimationFrame(() => requestAnimationFrame(() => { const d2 = host.querySelector('.det'), s2 = host.querySelector('.shade'); if (d2) d2.classList.add('open'); if (s2) s2.classList.add('on'); }));
    anim = {};
    fitChart();
    fcDeco();
    if (qFocus && !oldTools) { const i = host.querySelector('.q input'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  }

  /* ---------- 🏠 우리 부대: 부대원이 이미 파는 템에 배지 (market-fc.js) ---------- */
  let fcSeq = 0;
  function fcDeco() {
    const FC = window.JamMarketFC; if (!FC || !FC.on() || !lastC || !host) return;
    const byId = new Map(lastC.all.map(x => [String(x.r.id), x.r.item])), rows = [...host.querySelectorAll('.list .row[data-id]')].slice(0, 120);
    const items = rows.map(r => byId.get(r.dataset.id)).filter(Boolean), my = ++fcSeq;
    const selItem = sel != null ? byId.get(String(sel)) : null;
    FC.fetch(selItem ? items.concat(selItem) : items).then(() => {
      if (my !== fcSeq) return;
      rows.forEach(row => {
        if (!row.isConnected || row.querySelector('.fcb')) return;
        const b = FC.badge(FC.sellers(byId.get(row.dataset.id))); if (!b) return;
        const t = row.querySelector('.tags'); if (t) t.insertAdjacentHTML('afterbegin', b); row.classList.add('fcr');
      });
      const det = host.querySelector('.det'), s = selItem && FC.sellers(selItem);
      if (det && s && (s.mine.length || s.mates.length) && !det.querySelector('.fcbox')) {
        const by = new Map(); s.mates.concat(s.mine).forEach(o => { const k = (o.fc.me ? '나' : o.fc.nick) + '|' + o.wn; const v = by.get(k) || { me: o.fc.me, nick: o.fc.me ? '내 매물' : o.fc.nick, wn: o.wn, q: 0, p: o.p }; v.q += o.q; v.p = Math.min(v.p, o.p); by.set(k, v); });
        det.insertAdjacentHTML('afterbegin', `<div class="fcbox"><b>🏠 ${s.mates.length ? '부대원이 팔고 있어요' : '내 매물이 올라가 있어요'}</b>${[...by.values()].map(v => `<div class="fcl"><span>${esc(v.nick)} · ${esc(v.wn)}</span><span>${gil(v.q)}개 · <b>${gil(v.p)}길</b></span></div>`).join('')}${s.mates.length && !s.mine.length ? '<small>같은 템을 올리면 부대원끼리 값 경쟁이 돼요.</small>' : ''}</div>`);
      }
    }).catch(() => {});
  }

  /* ---------- ⚡ 지금 시세 (원본 loadLive · liveMaterials) ---------- */
  async function liveFor(x, C) {
    const meta = C.meta, dc = encodeURIComponent(meta.dc), id = x.r.item, days = 7;
    const sellingHq = x.r.hq;
    const [cur, hist] = await Promise.all([
      fetch(`${UNI}/${dc}/${id}?listings=100&entries=0`).then(r => { if (!r.ok) throw new Error('시세 응답 ' + r.status); return r.json(); }),
      fetch(`${UNI}/history/${dc}/${id}?entriesWithin=${meta.hours * 3600}&entriesToReturn=999`).then(r => r.ok ? r.json() : { entries: [] })
    ]);
    const want = l => sellingHq == null || !!l.hq === sellingHq;
    const names = {}; (meta.servers || []).forEach(s => { if (s.key !== 'dc') names[s.key] = s.name; });
    const ls = (cur.listings || []).filter(want), ss = (hist.entries || []).filter(want);
    const med = a => { if (!a.length) return null; const s = a.slice().sort((p, q2) => p - q2), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const ago = t => { const s = Math.max(0, Date.now() / 1000 - t); return s < 3600 ? Math.max(1, Math.floor(s / 60)) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; };
    const one = key => {
      const l = key === 'dc' ? ls : ls.filter(o => String(o.worldID) === key), s = key === 'dc' ? ss : ss.filter(o => String(o.worldID) === key);
      const s7 = s.filter(o => o.timestamp >= Date.now() / 1000 - days * 86400), up = key === 'dc' ? cur.lastUploadTime : (cur.worldUploadTimes || {})[key];
      return { key, name: key === 'dc' ? '통합' : names[key] || key, min: l.length ? Math.min(...l.map(o => o.pricePerUnit)) : null, listings: l.length, median: med(s.map(o => o.pricePerUnit)), median7: med(s7.map(o => o.pricePerUnit)), uploaded: up ? ago(up / 1000) : '기록 없음' };
    };
    const worlds = ['dc'].concat(Object.keys(names)).map(one), cw = worlds.find(w => w.key === C.key) || worlds[0];
    // 재료: 지금 매물로 필요한 만큼 싼 것부터 (구매세 포함), 직접 만드는 중간재료는 하위 재료가 바뀐 비율만큼
    let cost = x.cost;
    const m = NOCOST ? null : detailOf(lastDs, x.r);
    if (m && m.materials) {
      const buy = m.materials.filter(o => o.source === '거래소' && o.id), ids = [...new Set(buy.map(o => o.id))];
      if (ids.length) {
        const res = await fetch(`${UNI}/${dc}/${ids.join(',')}?listings=100&entries=0`); if (!res.ok) throw new Error('재료 시세 응답 ' + res.status);
        const data = await res.json(), items = ids.length === 1 ? { [ids[0]]: data } : data.items || {}, bt = meta.buyerTax != null ? meta.buyerTax : 0.05;
        const price = (iid, need) => { const L = ((items[iid] || {}).listings || []).slice().sort((a, b) => a.pricePerUnit - b.pricePerUnit); let got = 0, spent = 0; for (const l of L) { const t = Math.min(l.quantity, need - got); got += t; spent += t * l.pricePerUnit; if (got >= need) break; } return got ? (spent / got) * (1 + bt) : null; };
        const now = m.materials.map(o => Object.assign({}, o, { now: o.unit }));
        for (let i = now.length - 1; i >= 0; i--) {
          const o = now[i];
          if (o.source === '거래소' && o.id) { const p = price(o.id, o.need || o.amount); if (p != null) o.now = p; continue; }
          let j = i + 1, a0 = 0, a1 = 0; while (j < now.length && now[j].depth > o.depth) { if (now[j].depth === o.depth + 1) { a0 += (now[j].unit || 0) * now[j].amount; a1 += (now[j].now || 0) * now[j].amount; } j++; }
          if (j > i + 1 && a0 > 0 && o.unit != null) o.now = o.unit * (a1 / a0);
        }
        const tp = now.filter(o => o.depth === 0), o0 = tp.reduce((a, o) => a + (o.unit || 0) * o.amount, 0), o1 = tp.reduce((a, o) => a + (o.now || 0) * o.amount, 0);
        if (x.cost != null && o0 > 0) cost = x.cost * (o1 / o0);
      }
    }
    const sell = cw.median7 != null ? cw.median7 : cw.median;
    const t = new Date();
    return { time: `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`, sell, cost, net: sell != null && cost != null ? sell * (1 - C.tax) - cost : null, worlds };
  }

  /* ---------- 이벤트 ---------- */
  let qT = 0;
  function bind() {
    host.addEventListener('click', e => {
      const t = e.target;
      { const ga = t.closest('[data-galarm]'); if (ga) { e.stopPropagation(); gaToggle(+ga.dataset.galarm); return; } }
      { const cq = t.closest('[data-craftq]'); if (cq) { A.go('craft', { q: cq.dataset.craftq }); return; } }
      { const tk = t.closest('[data-trk]'); if (tk && A.track) { if (!A.track.has(tk.dataset.trk)) A.track.add({ id: +tk.dataset.trk, n: tk.dataset.trn, qty: +tk.dataset.trq, from: tk.closest('.mat') ? trFrom : G ? '⛏️ 채집' : '🪙 교환' }); else A.track.add({ id: +tk.dataset.trk, n: tk.dataset.trn }); draw(); return; } }
      { const ca = t.closest('[data-cadd]'); if (ca && A.cart) { e.stopPropagation(); const id = +ca.dataset.cadd, x = lastC && lastC.all.find(o => o.r.id === id); if (A.cart.has(id)) A.cart.remove(id); else if (x) A.cart.set({ id, rid: id % HQ_OFF, item: x.r.item, n: x.r.name }, 1); delete cartN[id]; draw(); return; } }
      { const cs = t.closest('[data-cstep]'); if (cs && sel != null) { const inC = A.cart && A.cart.get(sel), cur = cartN[sel] != null ? cartN[sel] : inC ? inC.times : 1; cartN[sel] = Math.max(1, Math.min(999, cur + +cs.dataset.cstep)); draw(); return; } }
      { const cs = t.closest('[data-cset]'); if (cs && A.cart) { const id = +cs.dataset.cset, x = lastC && lastC.all.find(o => o.r.id === id), inp = host.querySelector('[data-cn]'), n = inp ? Math.max(1, Math.min(999, Math.round(+inp.value) || 1)) : 1; if (x) A.cart.set({ id, rid: id % HQ_OFF, item: x.r.item, n: x.r.name }, n); delete cartN[id]; draw(); return; } }
      if (t.closest('[data-cgo]')) { A.go('cart'); return; }
      { const fi = t.closest('[data-favit]'); if (fi && A.track && A.track.fav.toggleItem) { const x = lastC && lastC.all.find(o => o.r.id === +fi.dataset.favr); if (x) A.track.fav.toggleItem(favItem(x.r)); draw(); return; } }
      { const fv = t.closest('[data-fav]'); if (fv && A.track) { A.track.fav.toggle({ rid: +fv.dataset.fav, item: +fv.dataset.favi, n: fv.dataset.favn }); draw(); return; } }
      if (t.closest('[data-useretry]')) { useErr = null; draw(); return; }
      const row = t.closest('.row[data-id], .best[data-id]');
      if (row && row.dataset.id) { const was = sel; sel = +row.dataset.id; const wasSheet = sheet; sheet = matchMedia('(max-width:960px)').matches; anim.det = was !== sel || (sheet && !wasSheet); anim.sheet = sheet && !wasSheet; draw(); if (!sheet) { const d = host.querySelector('.det'); if (d) d.scrollTop = 0; } else { const d = host.querySelector('.det'); if (d) d.scrollTop = 0; } return; }
      if (t.closest('[data-close]')) { sheet = false; const d = host.querySelector('.det'), s = host.querySelector('.shade'); if (d) d.classList.remove('open'); if (s) s.classList.remove('on'); return; }
      const sw = t.closest('[data-sw] [data-v]');
      if (sw) { anim.list = true; const k = sw.parentNode.dataset.sw, S = A.settings(); if (k === 'sort') S[P].sort = sw.dataset.v; else S[k] = sw.dataset.v; A.saveSet(S, true); more = 40; draw(); return; }
      const c = t.closest('[data-cat]'); if (c) { anim.list = true; UI.cat = c.dataset.cat; UI.sub = ''; saveUi(); more = 40; draw(); return; }
      const sb = t.closest('[data-sub]'); if (sb) { anim.list = true; UI.sub = sb.dataset.sub; saveUi(); more = 40; draw(); return; }
      if (t.closest('[data-fopen]')) { const f = host.querySelector('.fpan'); UI.fopen = !UI.fopen; saveUi(); if (!UI.fopen && f && !RM) { f.classList.add('out'); setTimeout(draw, 170); } else { anim.fopen = UI.fopen; draw(); } return; }
      if (t.closest('[data-freset]') || t.closest('[data-fall]')) {
        const S = A.settings(), D = A.defaults()[P];
        if (t.closest('[data-freset]')) FKEYS.forEach(k => { S[P][k] = D[k]; });
        else Object.assign(S[P], SIMPLE ? { minSales: 0, minProfit: -1000000, maxListings: 9999, maxDays: 0 } : { minSales: 0, minProfit: -1000000, minMargin: -100, maxListings: 9999, maxDays: 0, matRatio: 0 });
        A.saveSet(S, true); draw(); return;
      }
      if (t.closest('[data-more]')) { more += 60; draw(); return; }
      if (t.closest('[data-qx]')) { q = ''; draw(); return; }
      if (t.closest('[data-reload]')) { dsErr = null; draw(); return; }
      const mk = t.closest('[data-mk]'); if (mk) { const id = +mk.dataset.mk, to = mk.dataset.to; const base = (lastDs.details[sel] && (lastDs.details[sel].materials || []).find(o => o.id === id)); const isDefault = base && ((base.source === '직접 제작') === (to === 'craft')); setMake(id, isDefault ? null : to); return; }
      if (t.closest('[data-live]')) {
        const x = lastC && lastC.all.find(o => o.r.id === sel); if (!x) return;
        const id = x.r.id; liveMap[id] = { loading: true }; draw();
        liveFor(x, lastC).then(d => { liveMap[id] = { data: d }; draw(); }, err => { liveMap[id] = { err: err.message || String(err) }; draw(); });
      }
    });
    host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.row[data-id], .best[data-id]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && sheet) { sheet = false; draw(); } });
    host.addEventListener('input', e => { if (e.target.matches('.q input')) { clearTimeout(qT); const v = e.target.value; qT = setTimeout(() => { q = v.trim(); more = 40; anim.list = true; draw(); }, 220); } });
    host.addEventListener('change', e => {
      const cn = e.target.closest('[data-cn]'); if (cn) { cartN[+cn.dataset.cn] = Math.max(1, Math.min(999, Math.round(+cn.value) || 1)); draw(); return; }
      const f = e.target.closest('[data-f]'); if (!f) return;
      const v = +f.value; if (!isFinite(v)) { draw(); return; }
      const S = A.settings(); S[P][f.dataset.f] = Math.max(+f.min, Math.min(+f.max, v)); A.saveSet(S, true); draw();
    });
  }
  // 알람 목록이 바뀔 때만 다시 그림 (울릴 때마다 그리지 않게)
  let gaSig = '';
  if (G) addEventListener('jam:gath-alarm', () => { if (!GA || !GIX) return; const sg = GA.list().map(a => a.id).sort().join(); if (sg === gaSig) return; gaSig = sg; if (host && host.isConnected) draw(); });
  if (P === 'craft') addEventListener('jam:mkt-cart', () => { if (host && host.isConnected) draw(); });
  // 다른 탭(⭐ 즐겨찾기)에서 빼거나 담으면 ☆ 상태도 같이
  addEventListener('jam:mkt-track', () => { if (host && host.isConnected && sel != null) draw(); });
  function mount(el, api) {
    A = api; addCss();
    if (host !== el) { host = el; bind(); }
    const p = A.pending && A.pending(P); if (p && p.q) { q = p.q; sel = null; more = 40; }
    draw();
    if (A.icons && !A.iconsReady()) A.icons().then(() => draw());
  }
  // 📈 재료 트래킹이 같은 시세표를 씀 (data = 지금 설정 품질의 표를 받아 둠 · view = 서버별 숫자)
  // 🛒 장바구니도 같은 상세 조각 · 사기/만들기 계산을 씀 (loadDetail · detailOf · makeOf/setMake)
  return { mount, applyMakes, dataset: () => lastDs, redraw: draw, css: addCss, data(api) { if (!A) A = api; return dataset(dsName(A.settings())); }, view: (ds, r, k) => view(ds, r, k),
    loadDetail: (ds, id) => loadDetail(ds, id), detailOf: (ds, r) => detailOf(ds, r), makeOf: id => MAKE[id] || null, setMake: setMakeAll };
  }
  window.JamMarketCraft = make('craft');
  window.JamMarketGather = make('gather');
  // 🪙 교환 탭: 위쪽 큰 스위치로 「교환템 팔기 ↔ 교환 재료로 만들기」 (원본의 두 화면을 한 탭에)
  const XI = { sell: make('exchange'), make: make('exchangeCraft') }, XKEY = 'jamkeon.mkt.exMode';
  window.JamMarketExchange = {
    mount(el, api) {
      addCss();
      let mode = load(XKEY, 'sell'); if (!XI[mode]) mode = 'sell';
      const btn = (k, e, t, d) => `<button type="button" data-xm="${k}" class="${mode === k ? 'on' : ''}" aria-pressed="${mode === k}"><span class="e" aria-hidden="true">${e}</span><span><b>${t}</b><small>${d}</small></span></button>`;
      const draw = () => {
        el.innerHTML = `<div class="mkx-mode">${btn('sell', '🪙', '교환템 팔기', '화폐로 바꾼 템을 그대로 팔면 화폐 1개당 몇 길')}${btn('make', '🧪', '교환 재료로 만들기', '화폐로 바꾼 재료 넣고 만들어 팔면 화폐 1개당 몇 길')}</div><div class="mkx-in"></div>`;
        XI[mode].mount(el.querySelector('.mkx-in'), api);
      };
      if (!el._xm) { el._xm = 1; el.addEventListener('click', e => { const b = e.target.closest('[data-xm]'); if (!b || b.dataset.xm === mode) return; mode = b.dataset.xm; save(XKEY, mode); draw(); }); }
      draw();
    }
  };
})();
