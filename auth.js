/* auth.js — 계정 · 탭별 권한 (로그인 · 가입 신청 · 수락 대기 · 관리 화면)
 *
 * ▶ 설정: 아래 AUTH_URL 에 계정 서버(Cloudflare Worker) 주소를 넣으면 켜져요 (worker/README.md).
 *   비워 두면 이 파일은 아무것도 안 하고, 사이트는 예전 방문자 비밀번호 입장 화면 그대로예요.
 *
 * 켜지면
 * - 가입하지 않아도 들어옴(손님): 공략 · 장터 · 도구를 보고 쓰고, 고친 것은 이 브라우저에만 저장. 공격대 · 앨범은 아이콘만 보이고 안 열림
 *   손님 권한은 guestCan 한 곳에서 정함 · 계정이 필요한 자리에는 작은 안내(.ja-need)가 붙고, 누르면 로그인 창 (닫으면 보던 화면 그대로)
 * - 로그인(닉네임 · 서버 · 비밀번호) / 가입 신청 → 주인이 수락하면 계정 저장 · 권한이 생김 (수락 전에는 손님과 같음)
 * - 역할: 주인 · 수호자(공략 + 장터) · 공대마다 공대원 / 공대장 (한 사람이 여러 공대에 다른 역할로)
 * - JamAuth.can('탭 아이디') → 'h' 숨김 · 'v' 보기 · 'w' 쓰기. 메뉴 · 탭 · 버튼을 화면에서 숨기거나(h) 막음(v)
 * - 공대 열쇠: 서버가 내가 속한 공대 열쇠만 내려줌 (JamAuth.squadKeys) → act-live.js 가 공대별 암호문만 풀어 봄
 * - 점수 가리기: JamAuth.seeScore(이름) — 공대원은 내 점수만, 공대장 · 주인은 그 공대 전원. 화면 코드는 모두 이것 하나로 확인
 * - 장터를 처음 열 때 직업 레벨을 한 번 물어서 계정에 저장 (장터 › 내 설정과 같이 맞춤)
 *
 * 공략 파일(notes-*.js 등)은 누구나 받을 수 있어요.
 * 공격대 기록은 공대별 암호문으로만 올라가고, 열쇠는 그 공대 사람에게만 가요.
 */
(function () {
  'use strict';
  const AUTH_URL = 'https://jamkeon-auth.cyl7013.workers.dev'; // ← 계정 서버 주소 (예: https://jamkeon-auth.내이름.workers.dev). 비우면 꺼짐
  const BASE = String(window.JAM_AUTH_URL != null ? window.JAM_AUTH_URL : AUTH_URL).trim().replace(/\/+$/, '');
  window.JAM_AUTH_URL = BASE;
  if (!BASE) { // 꺼짐: 예전 그대로
    window.JamAuth = { active: false, ready: true, can: () => 'w', scope: () => 'all', fixTab: (a, t) => t, fixFight() {}, isAdmin: () => false,
      seeScore: () => true, seeAll: () => true, myName: () => '', isMe: () => false, isOwner: () => false, setCtx() {}, ctx: () => null, squadKeys: () => null, legacyKey: () => null, fcGet: async () => ({ fc: null, off: true }), fcSave: async () => ({}), syncGroups: async () => null, roleIn: () => null, squads: () => ({}), groups: () => [], seedOk: () => false };
    return;
  }

  const LS = 'jamkeon.auth', VKEY = 'jamkeon.visitorKey', MKT = 'jamkeon.mkt.set';
  const SERVERS = ['모그리', '초코보', '카벙클', '톤베리', '펜리르'];
  const CRAFT = ['목수', '대장장이', '갑주제작', '보석공예', '가죽공예', '재봉사', '연금술사', '요리사'], GATHER = ['광부', '원예가', '어부'], JOBS = CRAFT.concat(GATHER);
  const ROLE_KO = { guard: '수호자', sqm: '공대원', sql: '공대장' }, SQ_KO = { member: '공대원', lead: '공대장' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || {}; } catch (e) { return {}; } };
  const lsSet = v => { try { if (v) localStorage.setItem(LS, JSON.stringify(v)); else localStorage.removeItem(LS); } catch (e) {} };
  let st = lsGet(); // { t: 토큰, me: 마지막 /api/me, nick, server }
  const ready = () => !!(st.t && st.me && st.me.status === 'active' && !(st.me.user && st.me.user.must_change));

  /* ---------- 서버 ---------- */
  async function api(method, path, data) {
    let r;
    try { r = await fetch(BASE + path, { method, headers: Object.assign({}, data ? { 'Content-Type': 'application/json' } : {}, st.t ? { Authorization: 'Bearer ' + st.t } : {}), body: data ? JSON.stringify(data) : undefined, cache: 'no-store' }); }
    catch (e) { const er = new Error('계정 서버에 연결하지 못했어요'); er.status = 0; throw er; }
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { const er = new Error(j && j.error === 'suspended' ? '정지된 계정이에요.\n운영진에게 문의 부탁드립니다.' : (j && j.message) || `서버 응답 ${r.status}`); er.status = r.status; er.code = j && j.error; throw er; }
    return j || {};
  }

  /* ---------- 권한 ---------- */
  const nz = s => String(s || '').replace(/\s*\(나\)\s*$/, '').trim().normalize('NFC').toLowerCase();
  const RANK = { h: 0, v: 1, w: 2 }, MAXV = a => a.reduce((m, x) => (RANK[x] > RANK[m] ? x : m), 'h');
  const groupOf = k => k.startsWith('fight.') ? 'review' : k === 'squad.edit' ? 'admin' : k.split('.')[0];
  const SOFT = ['gath', 'tmap', 'ach', 'book', 'mob', 'sub', 'quest', 'gear', 'field', 'hw', 'find', 'etc']; // 서버 권한 표에 없으면 「보기」로 치는 묶음 (Worker 를 다시 올리기 전에도 안 사라지게)
  const ALIAS = { logs: 'review.logs', squad: 'review.squad', dash: 'review.dash', board: 'review.board', live: 'review.live', share: 'review.share',
    price: 'market.price', craft: 'market.craft', gather: 'market.gather', exchange: 'market.exchange', track: 'market.track', fav: 'market.favcart', cart: 'market.favcart',
    party: 'fight.basic', coach: 'fight.basic', fb: 'fight.fb', prog: 'fight.prog', tl: 'fight.timeline', rp: 'fight.timeline', tutor: 'fight.tutor' };
  // 손님(로그인 안 함 · 수락 전): 계정이나 소속이 있어야 하는 것만 숨김 · 이 브라우저에 저장하는 것은 고칠 수 있음 · 모르는 칸은 숨김
  const G_OPEN = SOFT.concat('notes', 'market'), G_ACC = /\.sync$|^(gath\.craftsync|gear\.save|gear\.bis|market\.fc|sub\.fc)$/, G_EDIT = ['market', 'market.favcart', 'market.set', 'gear', 'gear.calc', 'sub', 'sub.make'];
  const guestCan = k => { k = ALIAS[k] || k; return !G_OPEN.includes(groupOf(k)) || G_ACC.test(k) ? 'h' : G_EDIT.includes(k) ? 'w' : 'v'; };
  function can(k) {
    if (!ready()) return guestCan(k);
    if (k === 'squad.edit') return st.me.user.owner ? 'w' : 'h'; // 공격대에 전투 담기 · 공대 만들기는 주인만
    const P = st.me.perms || {}; k = ALIAS[k] || k;
    if (k in P) return P[k];
    if (k === 'tmap.gath' && 'tmap.spot' in P) return P['tmap.spot']; // 워커를 다시 올리기 전에는 「상자 위치 찾기」 권한을 따라가요
    if (k === 'gath.ocean' && 'gath.crystal' in P) return P['gath.crystal']; // 워커를 다시 올리기 전에는 「크리스탈 루트」 권한을 따라가요
    if (k === 'gath.dmc' && 'gath.crystal' in P) return P['gath.crystal']; // 워커를 다시 올리기 전에는 「크리스탈 루트」 권한을 따라가요
    if (k === 'gath.wx' && 'gath.timed' in P) return P['gath.timed']; // 워커를 다시 올리기 전에는 「시간제 채집」 권한을 따라가요
    if (k === 'gath.intu' && 'gath.fish' in P) return P['gath.fish']; // 워커를 다시 올리기 전에는 「도감 (낚시)」 권한을 따라가요
    if (k === 'gath.craft') return 'gath.timed' in P ? P['gath.timed'] : 'v'; // 워커를 다시 올리기 전에는 「시간제 채집」 권한을 따라가요
    if (k === 'etc.sync') return 'h'; // 워커를 다시 올리기 전: 초코보 염색은 이 브라우저에만 저장
    if (k === 'gath.craftsync') return 'h'; // 워커를 다시 올리기 전: 제작 도우미 리스트는 이 브라우저에만 저장
    if (k === 'gath.oach') return can('gath.ocean'); // 워커를 다시 올리기 전에는 「먼바다 낚시」 권한을 따라가요
    if (k === 'book.hunt' && 'book.sslog' in P) return P['book.sslog']; // 워커를 다시 올리기 전에는 「탐험수첩」 권한을 따라가요
    if (k === 'etc.phr') return can('etc'); // 워커를 다시 올리기 전에는 「기타」 권한을 따라가요
    if (k === 'etc.macro' || k === 'etc') return 'gear.macro' in P ? P['gear.macro'] : 'book.macro' in P ? P['book.macro'] : 'v'; // 워커를 다시 올리기 전에는 직업(수첩)에 있던 「매크로」 권한을 따라가요
    if (k === 'book.card') return can('book.coll'); // 워커를 다시 올리기 전에는 「수집 도감」 권한을 따라가요
    if ((k === 'book.craft' || k === 'book.coll') && 'book.sslog' in P) return P['book.sslog']; // 워커를 다시 올리기 전: 제작수첩 · 수집 도감은 탐험수첩 권한을 따라가요
    if (['quest.tool', 'quest.msq', 'quest.ult', 'quest.jobgear', 'quest.bq', 'quest.unlock', 'quest.tribe', 'quest.dol'].includes(k) && 'quest.relic' in P) return P['quest.relic']; // 워커를 다시 올리기 전: 새 퀘스트 탭은 고대무기 권한을 따라가요
    if ((k === 'field.bz' || k === 'field.cr') && 'field.eureka' in P) return P['field.eureka']; // 워커를 다시 올리기 전: 보즈야 · 초승달 탭은 에우레카 탭 권한을 따라가요
    if (k === 'hw.fc' && !(k in P)) return 'hw.view' in P && P['hw.view'] === 'h' ? 'h' : 'v'; // 워커를 다시 올리기 전: 패션체크 탭은 숙제 보기를 따라가요
    if (k === 'sub.make') return P['sub.route'] === 'h' ? 'h' : 'w'; // 워커를 다시 올리기 전: 잠수함 제작은 이 브라우저에만 저장
    if (k === 'sub.fc' && !(k in P)) return 'sub.sync' in P ? (P['sub.sync'] === 'h' ? 'h' : 'v') : 'v'; // 워커를 다시 올리기 전: 부대 잠수함은 「보기」로 (계정 서버에 주소가 없으면 화면이 알아서 이 브라우저 저장으로 돌아가요)
    if (groupOf(k) === 'album' && !Object.keys(P).some(x => groupOf(x) === 'album')) return st.me.user.owner ? 'w' : 'h'; // 연말 앨범: 공개 전까지 주인만 (워커를 올리기 전에도 · 기본값도 전부 숨김)
    const kids = Object.keys(P).filter(x => groupOf(x) === k);
    if (kids.length) return MAXV(kids.map(x => P[x]));
    // 새로 생긴 묶음(채집 도우미 · 보물지도): 계정 서버가 아직 예전 코드라 칸이 아예 없으면 지금처럼 보이게
    const g = groupOf(k); if (SOFT.includes(g) && !Object.keys(P).some(x => groupOf(x) === g)) return k === 'gear.calc' ? 'w' : 'v'; // 장비 계산표는 워커 전에도 편집 가능 (저장은 이 브라우저)
    return 'h';
  }
  /* ---------- 공대 · 점수 보기 ----------
   * 공대 소속 st.me.squads = {공대id: 'member' 공대원 | 'lead' 공대장} · 기록 범위 st.me.scopes = {sqm: {score, tutor}, sql: {…}}
   * 지금 보는 공대(ctx): 공격대 카드 · 전투를 열 때 act-live.js 가 setCtx(공대id). 모르면 내가 속한 모든 공대 기준(가장 좁게) */
  const isOwner = () => ready() && !!st.me.user.owner;
  const mySquads = () => (ready() && !isOwner() && st.me.squads) || {};
  let ctxG = null;
  const noSquad = () => ready() && !isOwner() && !Object.keys(mySquads()).length;
  const roleIn = g => !ready() ? null : isOwner() ? 'owner' : mySquads()[g] || null;
  function scopeIn(k, g) {
    const r = roleIn(g); if (r === 'owner') return 'all'; if (!r) return 'none';
    const col = r === 'lead' ? 'sql' : 'sqm', v = ((st.me.scopes || {})[col] || {})[k];
    return v === 'all' || v === 'mine' ? v : (col === 'sql' ? 'all' : 'mine');
  }
  function scope(k, g) {
    if (!ready()) return 'none'; if (isOwner()) return 'all';
    if (g === undefined) g = ctxG;
    if (g) return scopeIn(k, g);
    const v = Object.keys(mySquads()).map(x => scopeIn(k, x)); if (!v.length) return 'none';
    return v.every(x => x === 'all') ? 'all' : 'mine';
  }
  // 「나」 = 공대 안 이름(주인이 관리 › 사람별에서 이어 준 전투 기록 속 이름) · 비어 있으면 계정 닉네임
  const myName = () => (ready() && (String(st.me.user.raid_name || '').trim() || st.me.user.nick)) || '';
  const isMe = name => !!(ready() && name != null && nz(name) && nz(name) === nz(myName()));
  // 이 사람의 개인 점수를 보여 줘도 되나: 주인 · 내 이름 · 이 공대의 「점수: 공대원 전부」(공대장 기본)
  const seeScore = (name, g) => !!ready() && (isOwner() || isMe(name) || scope('score', g) === 'all');
  const seeAll = g => !!ready() && (isOwner() || scope('score', g) === 'all');
  const squadKeys = () => (ready() && st.me.squad_keys) || {};
  const legacyKey = () => (isOwner() && st.me.legacy_key) || null;
  // 주인: 공대 목록을 계정 서버에 맞춰 두고 공대마다 열쇠를 받음 (공대를 새로 만들면 그 열쇠도)
  let syncP = null, syncSig = '';
  function syncGroups(groups, force) {
    if (!isOwner()) return Promise.resolve(null);
    const G = (groups || []).filter(g => g && g.id).map(g => ({ id: String(g.id), name: String(g.name || '') })), sig = JSON.stringify(G);
    const have = squadKeys(); if (!force && sig === syncSig && G.every(g => have[g.id])) return syncP || Promise.resolve({ squad_keys: have });
    syncSig = sig;
    return (syncP = api('PUT', '/api/admin/groups', { groups: G }).then(r => { st.me.squad_keys = r.squad_keys || {}; st.me.groups = r.groups || []; st.me.seed_ok = !!r.seed_ok; lsSet(st); return r; }).catch(e => { syncSig = ''; throw e; }));
  }
  const isAdmin = () => ready() && !!(st.me.user.owner || can('admin.users') !== 'h');
  const canAdminWrite = () => ready() && !!(st.me.user.owner || can('admin.users') === 'w');
  const myNick = () => (st.me && st.me.user && st.me.user.nick) || '';
  const RV_ORDER = ['squad', 'logs', 'dash', 'board'], MK_ORDER = ['price', 'craft', 'gather', 'exchange', 'track', 'cart', 'fav', 'fc', 'set'];
  // 채집 도우미 탭 → 권한 칸 (지금 · 곧 / 전체 목록 / 즐겨찾기는 한 칸)
  const GT_ORDER = ['now', 'all', 'log', 'fav', 'crystal', 'dmc', 'ocean', 'intu'], GT_K = { now: 'gath.timed', all: 'gath.timed', fav: 'gath.timed', alarm: 'gath.alarm', log: 'gath.fish', crystal: 'gath.crystal', dmc: 'gath.dmc', ocean: 'gath.ocean', intu: 'gath.intu' };
  // 보물지도 탭 → 권한 칸
  const TM_ORDER = ['gath', 'spot', 'kind', 'reward', 'ach'];
  // 숨긴 탭으로 들어가려 하면 볼 수 있는 첫 탭으로
  function fixTab(area, t) {
    if (area === 'review') {
      const k = t === 'live' ? 'review.live' : RV_ORDER.includes(t) ? 'review.' + t : null;
      if (!k || can(k) !== 'h') return t;
      return RV_ORDER.find(x => can('review.' + x) !== 'h') || 'set';
    }
    if (area === 'market') {
      const mk = x => x === 'fav' || x === 'cart' ? 'market.favcart' : 'market.' + x;
      if (!MK_ORDER.includes(t) || can(mk(t)) !== 'h') return t;
      return MK_ORDER.find(x => can(mk(x)) !== 'h') || t;
    }
    if (area === 'tmap') {
      if (!TM_ORDER.includes(t) || can('tmap.' + t) !== 'h') return t;
      return TM_ORDER.find(x => can('tmap.' + x) !== 'h') || t;
    }
    if (area === 'gath') {
      if (!GT_K[t] || can(GT_K[t]) !== 'h') return t;
      return GT_ORDER.find(x => can(GT_K[x]) !== 'h') || t;
    }
    return t;
  }
  // 전투 화면: 보기(파티 피드백 · 전투 리포트 · 개인 코칭 · 발전노트)와 탭을 권한에 맞게
  const MODE_K = { party: 'fight.basic', coach: 'fight.basic', fb: 'fight.fb', prog: 'fight.prog' };
  const MODE_T0 = { party: 'ps', coach: 'sum', fb: 'fbp', prog: 'prog' };
  function tutorOk(S) {
    if (can('fight.tutor') === 'h') return false;
    const sc = scope('tutor'); if (sc === 'all') return true; if (sc === 'none') return false;
    const p = S && S.players && S.players.find(x => x.id === S.target);
    return !!(p && isMe(p.name));
  }
  function fixFight(S) {
    if (!S || !ready()) return;
    // 개인 코칭 · 1:1 과외: 점수를 못 보는 사람이면 내 캐릭터로 (내가 없는 판이면 개인 코칭을 안 엶)
    if (S.players && S.target != null) { const p = S.players.find(x => x.id === S.target); if (p && !seeScore(p.name)) { const me = S.players.find(x => isMe(x.name)); if (me) S.target = me.id; else if (S.mode === 'coach') { S.mode = 'party'; S.tab = 'ps'; } } }
    if (MODE_K[S.mode] && can(MODE_K[S.mode]) === 'h') {
      const m = ['fb', 'party', 'coach'].find(x => can(MODE_K[x]) !== 'h');
      if (m) { S.mode = m; S.tab = MODE_T0[m]; }
    }
    const tk = ALIAS[S.tab];
    if ((tk === 'fight.timeline' && can(tk) === 'h') || (S.tab === 'tutor' && !tutorOk(S))) S.tab = MODE_T0[S.mode] || 'sum';
  }

  /* ---------- 화면에 적용 (숨김 · 막기) ---------- */
  // [권한, 선택자, 'h' 면 숨김 / 'w' 면 보기일 때 막음, 특수 처리]
  const RULES = [
    ['notes', '.jh-card[data-go="notes"],.jnav button[data-go="notes"]'],
    ['review', '.jh-card[data-go="review"],.jnav button[data-go="review"]'],
    ['market', '.jh-card[data-go="market"],.jnav button[data-go="market"]'],
    ['gath', '.jh-card[data-go="gath"],.jnav button[data-go="gath"]'],
    ['tmap', '.jh-card[data-go="tmap"],.jnav button[data-go="tmap"],.jet .seg [data-et="tmap"]'],
    ['ach', '.jh-card[data-go="ach"],.jnav button[data-go="ach"]'],
    ['book', '.jh-card[data-go="book"],.jnav button[data-go="book"]'], ['book.sslog', '.jbk .seg [data-bt="sslog"]'],
    ['book.hunt', '.jbk .seg [data-bt="hunt"]'], ['book.card', '.jbk .seg [data-bt="card"]'],
    ['mob', '.jh-card[data-go="mob"],.jnav button[data-go="mob"]'],
    ['mob.find', '.jmb .seg [data-mt="find"],.jmb .seg [data-mt="ab"]'], ['mob.zone', '.jmb .seg [data-mt="fate"]'], ['mob.hunt', '.jmb .seg [data-mt="s"]'],
    ['sub', '.jh-card[data-go="sub"],.jnav button[data-go="sub"]'],
    ['quest', '.jh-card[data-go="quest"],.jnav button[data-go="quest"]'], ['quest.relic', '.jqs [data-qt="relic"]'], ['quest.tool', '.jqs [data-qt="tool"]'], ['quest.ult', '.jqs [data-qt="ult"]'], ['quest.msq', '.jqs [data-qt="msq"]'], ['quest.jobgear', '.jqs [data-qt="jobgear"]'],
    ['find', '.jh-card[data-go="find"],.jnav button[data-go="find"],.jh-find'],
    ['hw', '.jh-card[data-go="hw"],.jnav button[data-go="hw"],.jpip'], ['hw.fc', '.jhw .seg [data-tab="fc"]'],
    ['album', '.jh-card[data-go="album"],.jnav button[data-go="album"]'], // 앨범 안쪽(앙케이트 · 롤링페이퍼 · 적기)은 서버가 준 can 값으로 album.js 가 가림
    ['etc', '.jh-card[data-go="etc"],.jnav button[data-go="etc"]'], ['etc.macro', '.jet .seg [data-et="macro"]'], ['etc.dye', '.jet .seg [data-et="dye"]'], ['etc.phr', '.jet .seg [data-et="phr"]'],
    ['field', '.jh-card[data-go="field"],.jnav button[data-go="field"]'], ['field.eureka', '.jfd [data-ft="eureka"]'], ['field.bz', '.jfd [data-ft="bz"]'], ['field.cr', '.jfd [data-ft="cr"]'], ['field.dd', '.jfd [data-ft="dd"]'],
    ['gear', '.jh-card[data-go="gear"],.jnav button[data-go="gear"]'], ['gear.calc', '.jgr .seg [data-gt="calc"]'], ['gear.bis', '.jgr .bisurl'],
    ['sub.route', '.jsb .seg [data-tab="route"]'], ['sub.make', '.jsb .seg [data-tab="make"]'], ['sub.alarm', '.jsb [data-a="al"]'],
    ['notes.3d', 'button[title*="3D"],button[data-jtip*="3D"]'],
    ['review.logs', 'dialog.rv .tabs [data-t="logs"]'], ['review.squad', 'dialog.rv .tabs [data-t="squad"]'],
    ['review.dash', 'dialog.rv .tabs [data-t="dash"]'], ['review.board', 'dialog.rv .tabs [data-t="board"]'],
    ['review.live', '.golive', 'h', el => { const out = [el.parentElement || el], p = out[0].previousElementSibling; if (p && p.tagName === 'P') { out.push(p); const h = p.previousElementSibling; if (h && h.tagName === 'H3') out.push(h); } return out; }],
    ['fight.basic', '[data-mode="party"],[data-mode="coach"],[data-fm="party"],[data-fm="coach"]'],
    ['fight.timeline', '[role="tab"][data-tab="tl"],[role="tab"][data-tab="rp"]'],
    ['fight.fb', '[data-mode="fb"],[data-fm="fb"],.jppt'],
    ['fight.prog', '[data-mode="prog"]'],
    ['review.share', '.jshr'],
    ['squad.edit', '.sq-add,.sq-new,.sq-ren,.sq-rm,.sq-del,.sq-pub,.sq-form'],
    ['squad.edit', '.af-re,.af-cmp,.jrp .oldre'], // 판 다시 해석 · FFLogs 숫자 맞춰 보기: 기록을 고쳐 저장하는 주인 도구
    ['market.price', '.jmk .seg [data-tab="price"]'], ['market.craft', '.jmk .seg [data-tab="craft"]'], ['market.gather', '.jmk .seg [data-tab="gather"]'],
    ['market.exchange', '.jmk .seg [data-tab="exchange"]'], ['market.track', '.jmk .seg [data-tab="track"]'],
    ['market.favcart', '.jmk .seg [data-tab="fav"],.jmk .seg [data-tab="cart"]'], ['market.set', '.jmk .seg [data-tab="set"]'], ['market.fc', '.jmk .seg [data-tab="fc"]'],
    // 채집 도우미 탭 (.jgt 안만 · 장터 .jmk 탭과 이름이 겹쳐요)
    ['gath.timed', '.jgt .seg [data-tab="now"],.jgt .seg [data-tab="all"],.jgt .seg [data-tab="fav"]'], ['gath.alarm', '.jbell'],
    ['gath.fish', '.jgt .seg [data-tab="log"],.jgo .odx'], ['gath.crystal', '.jgt .seg [data-tab="crystal"]'], ['gath.dmc', '.jgt .seg [data-tab="dmc"]'], ['gath.ocean', '.jgt .seg [data-tab="ocean"],.jgt .seg .osub'], ['gath.oach', '.jgt .seg [data-osub="ach"]'],
    ['gath.craft', '.jh-card[data-go="craft"],.jnav button[data-go="craft"]'],
    ['gath.intu', '.jgt .seg [data-tab="intu"],.jgt .fz-igo,.jgi-flo'],
    // 보물지도 탭 (.jtm 안만)
    ['tmap.gath', '.jtm .seg [data-tab="gath"]'], ['tmap.spot', '.jtm .seg [data-tab="spot"]'], ['tmap.kind', '.jtm .seg [data-tab="kind"]'], ['tmap.reward', '.jtm .seg [data-tab="reward"]'], ['tmap.ach', '.jtm .seg [data-tab="ach"]'],
    // 알람 숨김: 채집 도우미 🔔 · 상세 창 「알람 받기」 · 알람 설정 조각 · 장터 채집 탭 「⏰ 알람」
    ['gath.alarm', '[data-gabell],[data-gaslot],[data-galarm],[data-wxal]'], ['gath.wx', '.jet .seg [data-et="wx"],[data-wxgo]'],
    // 보기(v)면 막는 쓰기 버튼
    ['market.set', '.jmk .sets input,.jmk .sets select,.jmk .sets button,.jmk .sets [data-mini] button', 'w'],
    ['market.favcart', '[data-fav]:not(.jgt [data-fav]),[data-favit],[data-favr],[data-favn],[data-favi],[data-favadd],[data-favc],.jmk .addbar button', 'w'],
    ['review.board', '#sim-root .save,#sim-root .saveas,#sim-root .rm', 'w'],
    ['gear.calc', '.jgr .ed', 'w'],
    ['review.squad', 'dialog.rv .memsv', 'w']
  ];
  const SEL_ALL = RULES.map(r => r[1]).concat('[data-tab="tutor"]', '.adm-fab').join(',');
  function hideEl(el, on) {
    if (on) { if (el.dataset.jauthH !== '1') { el.dataset.jauthH = '1'; el.style.setProperty('display', 'none', 'important'); } }
    else if (el.dataset.jauthH === '1') { delete el.dataset.jauthH; el.style.removeProperty('display'); }
  }
  function lockEl(el, on) {
    if (on) { if (el.dataset.jauthW !== '1') { el.dataset.jauthW = '1'; if ('disabled' in el) el.disabled = true; el.setAttribute('aria-disabled', 'true'); el.setAttribute('data-jtip', '보기 권한이라 바꿀 수 없어요'); } }
    else if (el.dataset.jauthW === '1') { delete el.dataset.jauthW; if ('disabled' in el) el.disabled = false; el.removeAttribute('aria-disabled'); el.removeAttribute('data-jtip'); }
  }
  const within = (root, sel) => { const a = []; if (root.matches && root.matches(sel)) a.push(root); if (root.querySelectorAll) a.push(...root.querySelectorAll(sel)); return a; };
  function apply(root) {
    if (!ready()) needs(root || document.documentElement);
    root = root || document.documentElement;
    if (root.nodeType !== 1 || (root.querySelector && !root.matches(SEL_ALL) && !root.querySelector(SEL_ALL))) return;
    RULES.forEach(([k, sel, mode, fn]) => within(root, sel).forEach(el => {
      const v = k === 'review' && noSquad() ? 'h' : k === 'gear.bis' && !ready() ? 'v' : can(k); // 손님의 BiS 주소 칸은 보이되 누르면 등록 안내
      // 공대장 · 공대원이 아니면 공격대 아이콘 자체를 숨김
      if (!ready() && (k === 'review' || k === 'album')) { hideEl(el, false); el.dataset.jauthG = '1'; el.setAttribute('aria-disabled', 'true'); return; } // 손님: 아이콘은 보이되 안 열림 (누르면 안내만)
      if (mode === 'w') lockEl(el, v === 'v');
      else (fn ? fn(el) : [el]).forEach(x => hideEl(x, v === 'h'));
    }));
    // 1:1 과외: 기록 범위가 「내 것만」이면 내가 고른 사람일 때만
    within(root.closest && root.closest('.jf, dialog.rv') || root, '[data-tab="tutor"]').forEach(el => {
      const box = el.closest('.jf') || el.closest('dialog') || document, pr = box.querySelector('[data-p][aria-pressed="true"]');
      const mine = (box.dataset && box.dataset.tme === '1') || !!(pr && isMe(pr.textContent)); // 고른 사람이 「나」(review-fight.js 가 표시) — 공대원은 사람 고르기 칸이 없어요
      const sc = scope('tutor'), ok = can('fight.tutor') !== 'h' && (sc === 'all' || (sc === 'mine' && mine));
      hideEl(el, !ok);
    });
    // 관리자(GitHub) 버튼은 관리 권한이 있는 사람에게만
    within(root, '.adm-fab:not(.on)').forEach(el => hideEl(el, !isAdmin()));
    queueFallback();
  }
  /* ---------- 손님 안내: 계정이 있어야 되는 자리에 작은 글 ---------- */
  const NEED_SV = '계정에 저장하려면 사용자 등록이 필요해요', NEED_FN = '이 기능을 사용하려면 사용자 등록이 필요해요';
  const pend = () => !!(st.t && st.me && st.me.status === 'pending');
  const needHtml = t => ready() ? '' : `<button type="button" class="ja-need" data-need="${esc(t || NEED_FN)}">${esc(pend() ? '가입 수락을 기다리는 중이에요' : t || NEED_FN)}</button>`;
  // 「이 브라우저에만 저장」 표시 옆 (계정에 저장되는 화면만 · 보즈야 · 초승달 체크처럼 원래 이 브라우저에만 저장되는 곳은 빼고)
  const NEED_AT = '[data-gsy],[data-sy],.jch .note,.jbk .svd,.jtt .znote,.jbk .hd>.loc,.jgr .hd .sv.pl,.jhw .hd .sv.pl,.jsb .pl.save,.jqs .hd>.sv,[data-sv].sv2,.jdy .dy-sv,.jph .ph-sv,.jmq .sv,.jfd .pl.sv,.bf .where';
  function needs(root) {
    within(root, NEED_AT).forEach(el => {
      const p = el.parentElement; if (!p || (el.nextElementSibling && el.nextElementSibling.matches('.ja-need'))) return;
      if (el.matches('.jfd .pl.sv') && el.closest('.jfd').querySelector(':is([data-ft="bz"],[data-ft="cr"]):is(.on,[aria-selected="true"],[aria-pressed="true"])')) return;
      addCss(); el.insertAdjacentHTML('afterend', needHtml(NEED_SV));
      const n = el.nextElementSibling, a = el.getBoundingClientRect(), b = n.getBoundingClientRect(); // 옆에 놓였으면 배지와 가운데 높이를 맞춤
      if (a.height && b.height && b.left >= a.right - 2 && b.top < a.bottom && b.bottom > a.top) { const d = (a.top + a.height / 2) - (b.top + b.height / 2); if (Math.abs(d) > 1) { n.style.position = 'relative'; n.style.top = d.toFixed(1) + 'px'; } }
      else if (b.height && b.top >= a.bottom - 2 && b.left > a.left && b.left < a.left + 90) { n.style.position = 'relative'; n.style.left = (a.left - b.left).toFixed(1) + 'px'; } // 아래로 내려갔으면 왼쪽을 맞춤
    });
    within(root, '.jgr .bisurl').forEach(el => { if (el.dataset.need) return; el.dataset.need = NEED_FN; addCss(); el.insertAdjacentHTML('beforeend', needHtml()); });
  }
  document.addEventListener('click', e => {
    if (!ready() && e.target.closest && e.target.closest('[data-jauth-g]')) { e.preventDefault(); e.stopImmediatePropagation(); toast(pend() ? '가입 수락을 기다리는 중이에요' : NEED_FN); return; }
    const n = !ready() && e.target.closest && e.target.closest('[data-need]'); if (!n) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); need(n.dataset.need);
  }, true);
  // 로그인 창을 띄움 (수락을 기다리는 사람은 기다리는 화면)
  function need(t) { document.querySelectorAll('dialog[open]').forEach(d => { if (d.contains(document.activeElement)) try { d.close(); } catch (x) {} }); if (pend()) showWaiting(); else showLogin('', t || ''); }

  // 고른 상태의 탭이 숨겨졌으면 옆의 보이는 탭을 대신 누름
  let fbT = 0;
  function queueFallback() {
    if (fbT) return;
    fbT = setTimeout(() => {
      fbT = 0;
      document.querySelectorAll('[data-jauth-h="1"][aria-pressed="true"],[data-jauth-h="1"][aria-selected="true"],[data-jauth-h="1"].on').forEach(el => {
        if (el.matches('.jh-card,.jnav button')) return;
        const sib = [...el.parentElement.children].find(x => x !== el && x.tagName === el.tagName && x.dataset.jauthH !== '1' && !x.hidden);
        if (sib && !el._jauthFb) { el._jauthFb = 1; sib.click(); }
      });
    }, 30);
  }
  let mo = null;
  function watch() {
    if (mo) return;
    apply(document.documentElement);
    mo = new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) apply(n); acctInject(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    // 보기 권한: 쓰기 버튼은 눌러도 반응 없게 (disabled 가 안 먹는 요소까지)
    document.addEventListener('click', e => { const w = e.target.closest && e.target.closest('[data-jauth-w="1"]'); if (w) { e.preventDefault(); e.stopImmediatePropagation(); toast('보기 권한이라 바꿀 수 없어요'); } }, true);
    document.documentElement.classList.toggle('jauth-nonotes', can('notes.view') === 'h');
  }

  /* ---------- 공격대 열쇠 ---------- */
  // 예전 공용 열쇠(jamkeon.visitorKey)는 주인 브라우저에만 (옮기기 전 기록 읽기 · 옮기기용). 나머지는 지움 → 공대 열쇠(squad_keys)만 씀
  function syncSquadKey(me) {
    try {
      const k = me && me.status === 'active' && me.user && me.user.owner && me.legacy_key;
      if (!k) { localStorage.removeItem(VKEY); return; }
      if (localStorage.getItem(VKEY) !== k) localStorage.setItem(VKEY, k);
    } catch (e) {}
  }

  /* ---------- 장터 직업 레벨 ---------- */
  function readMkt() { try { return JSON.parse(localStorage.getItem(MKT) || '{}') || {}; } catch (e) { return {}; } }
  function localLevels() { const s = readMkt(), o = {}; CRAFT.forEach(j => { const v = s.craft && s.craft.jobLevels && s.craft.jobLevels[j]; if (v != null) o[j] = +v; }); GATHER.forEach(j => { const v = s.gather && s.gather.jobLevels && s.gather.jobLevels[j]; if (v != null) o[j] = +v; }); return o; }
  let quietSync = false;
  function applyLevels(L) {
    if (!L || !Object.keys(L).length) return;
    const put = (S, k, list) => { S[k] = S[k] || {}; S[k].jobLevels = Object.assign({}, S[k].jobLevels || {}); list.forEach(j => { if (L[j] != null) S[k].jobLevels[j] = +L[j]; }); const top = Math.max(...list.map(j => L[j] != null ? +L[j] : 0)); if (top > 0) { S[k].levelMax = Math.max(top, ...Object.values(S[k].jobLevels).map(Number).filter(isFinite)); if (S[k].levelMin > S[k].levelMax) S[k].levelMin = S[k].levelMax; } };
    quietSync = true;
    try {
      const M = window.JamMarket;
      if (M && M.meta && M.meta() && M.settings) { const S = M.settings(); put(S, 'craft', CRAFT); put(S, 'gather', GATHER); M.saveSet(S, true); if (M.tab && M.tab() === 'set' && M.go) M.go('set'); }
      else { const S = readMkt(); put(S, 'craft', CRAFT); put(S, 'gather', GATHER); localStorage.setItem(MKT, JSON.stringify(S)); }
    } catch (e) {} finally { quietSync = false; }
  }
  let lvT = 0;
  addEventListener('jam:mkt-settings', e => {
    if (quietSync || !ready() || can('market.set') !== 'w') return;
    const S = e.detail || {}, L = {};
    CRAFT.forEach(j => { const v = S.craft && S.craft.jobLevels && S.craft.jobLevels[j]; if (v != null) L[j] = +v; });
    GATHER.forEach(j => { const v = S.gather && S.gather.jobLevels && S.gather.jobLevels[j]; if (v != null) L[j] = +v; });
    const cur = (st.me.prefs && st.me.prefs.levels) || {};
    if (!Object.keys(L).some(j => cur[j] !== L[j])) return;
    clearTimeout(lvT); lvT = setTimeout(() => api('PUT', '/api/prefs', { levels: L }).then(r => { st.me.prefs = r.prefs; lsSet(st); }).catch(() => {}), 1200);
  });
  addEventListener('jam:page', e => { if (e.detail && e.detail.k === 'market') setTimeout(askLevels, 400); });
  function askLevels() {
    if (!ready() || can('market.set') !== 'w' || (st.me.prefs && st.me.prefs.asked) || document.querySelector('dialog.jauth-lv')) return;
    const L0 = Object.assign({}, localLevels(), (st.me.prefs && st.me.prefs.levels) || {});
    const d = dlg('jauth-lv', `<div class="ja-card ja-lvc"><h2>장터 처음 오셨네요</h2><p class="ja-note">직업 레벨을 한 번만 알려 주세요. 못 만드는 레시피 · 못 캐는 채집물은 순위에서 빼 드려요.<br>나중에 「장터 › 내 설정」에서 바꿀 수 있어요.</p>
      <div class="ja-lv">${JOBS.map(j => `<label><b>${esc(j)}</b><input type="number" inputmode="numeric" min="1" max="100" data-job="${esc(j)}" value="${L0[j] != null ? esc(L0[j]) : ''}" placeholder="100" aria-label="${esc(j)} 레벨"></label>`).join('')}</div>
      <div class="ja-all">${[50, 70, 90, 100].map(v => `<button type="button" class="ja-chip" data-all="${v}">전부 ${v}</button>`).join('')}</div>
      <p class="ja-err" aria-live="polite"></p>
      <div class="ja-row"><button type="button" class="ja-btn pri" data-save>저장하고 장터로</button><button type="button" class="ja-btn" data-later>나중에</button></div></div>`);
    d.querySelectorAll('[data-all]').forEach(b => b.addEventListener('click', () => d.querySelectorAll('[data-job]').forEach(i => { i.value = b.dataset.all; })));
    d.querySelector('[data-later]').addEventListener('click', () => { api('PUT', '/api/prefs', { asked: true }).then(r => { st.me.prefs = r.prefs; lsSet(st); }).catch(() => {}); d.close(); });
    d.querySelector('[data-save]').addEventListener('click', async () => {
      const L = {}; d.querySelectorAll('[data-job]').forEach(i => { const v = Math.round(+(i.value || 100)); L[i.dataset.job] = Math.max(1, Math.min(100, isFinite(v) ? v : 100)); });
      const b = d.querySelector('[data-save]'); b.disabled = true;
      try { const r = await api('PUT', '/api/prefs', { levels: L, asked: true }); st.me.prefs = r.prefs; lsSet(st); applyLevels(L); d.close(); toast('직업 레벨을 저장했어요'); }
      catch (e) { d.querySelector('.ja-err').textContent = e.message; b.disabled = false; }
    });
  }

  /* ---------- 모양 ---------- */
  const CSS = `
.jauth,.jauth-d{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--no:#d6113f;--warn:#e39a12;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;font-size:14px;letter-spacing:-.01em}
.jauth *,.jauth-d *{box-sizing:border-box}
.jauth{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:auto;padding:24px 16px;background:radial-gradient(60% 50% at 10% 0%,rgba(239,234,255,.55),transparent 70%),radial-gradient(50% 50% at 100% 100%,rgba(226,244,255,.55),transparent 70%),rgba(240,246,255,.3);-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2);opacity:0;transition:opacity .4s}
.jauth.in{opacity:1}
html.jauth-gated body{overflow:hidden}
.ja-card{width:min(400px,100%);padding:22px 22px 20px;border-radius:24px;background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 24px 60px -28px rgba(40,30,110,.45),inset 0 1px 0 #fff}
.ja-card h2{margin:2px 0 4px;font-size:21px;font-weight:800;letter-spacing:-.03em;text-align:center}
.ja-kick{text-align:center;font-size:12.5px;font-weight:600;color:var(--sub)}
.ja-note{margin:0 0 6px;color:var(--sub);font-size:12.5px;line-height:1.6;text-align:center}
.ja-card label.ja-l{display:block;font-size:12px;font-weight:600;color:var(--sub);margin:12px 0 5px}.ja-nh{margin:6px 0 0;font-size:12px;line-height:1.55;color:var(--sub);word-break:keep-all}.ja-nh b{color:#d9480f;font-weight:700}
.ja-card input,.ja-card select,dialog.jauth-d select{width:100%;height:40px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit;font-size:14.5px;color:var(--ink);background:#fff;outline:0;transition:border-color .15s,box-shadow .15s}
.ja-card input:focus,.ja-card select:focus{border-color:#b9a9f5;box-shadow:0 0 0 3px rgba(109,79,224,.14)}
.ja-card select,dialog.jauth-d select{appearance:none;-webkit-appearance:none;padding-right:30px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='7'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%236b6585' stroke-width='1.6' fill='none'/%3E%3C/svg%3E") right 11px center/10px no-repeat;cursor:pointer}
.ja-pair{display:flex;gap:6px}.ja-pair select{width:108px;flex:none}.ja-pair .ja-dd{width:108px;flex:none}
.ja-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:16px}
.ja-btn{display:inline-flex;align-items:center;justify-content:center;height:38px;padding:.5px 18px 0;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.85);font:inherit;font-size:14px;font-weight:700;line-height:36px;color:var(--ink);cursor:pointer;white-space:nowrap;transition:transform .15s,box-shadow .15s,background .15s}
.ja-btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 16px -8px rgba(60,40,140,.35)}
.ja-btn:disabled{opacity:.55;cursor:default}
.ja-btn.pri{background:var(--pri);border-color:var(--pri);color:#fff}
.ja-btn.ok{color:var(--ok)}.ja-btn.no{color:var(--no)}
.ja-btn.sm{height:30px;padding:.5px 13px 0;font-size:12.5px;line-height:28px}
.ja-err{margin:16px 0 14px;padding:10.25px 14px 9.75px;border-radius:12px;background:rgba(214,17,63,.06);border:1px solid rgba(214,17,63,.16);color:var(--no);font-size:12.5px;font-weight:600;line-height:1.55;text-align:center;white-space:pre-line}
.ja-err:empty{min-height:10px;margin:0;padding:0;border:0;background:none}
.ja-why{margin:8px 0 0;padding:9px 14px;border-radius:12px;background:#efeaff;color:#5a3fcf;font-size:13px;font-weight:600;line-height:1.5;text-align:center;word-break:keep-all}
.ja-look{display:block;margin:12px auto 0;padding:3px 8px 5px;border:0;background:none;font:inherit;font-size:13px;font-weight:600;line-height:20px;color:var(--sub);text-decoration:underline;text-underline-offset:3px;cursor:pointer;white-space:nowrap}.ja-look:hover{color:var(--ink)}
.ja-need{display:inline-block;flex:none;align-self:center;margin:0 0 0 9px;padding:0;white-space:nowrap;border:0;background:none;font:500 12.5px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.01em;color:inherit;opacity:.72;text-align:left;text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 35%,transparent);text-underline-offset:3px;word-break:keep-all;cursor:pointer}.ja-need:hover{opacity:1}.ja-need:focus-visible{outline:2px solid #6d4fe0;outline-offset:3px;border-radius:4px}
.fcn>.ja-need,.k-mu>.ja-need{margin-left:0}:is(.jqs .hd>.sv,.jhw .hd>.sv,.jfd .pl.sv,.jsb .pl.save,.jbk .svd):has(+.ja-need){margin-left:auto}
@media(max-width:640px){.ja-need{margin-left:0}:has(>.ja-need){flex-wrap:wrap}.sy+.ja-need,.sv.pl+.ja-need{margin-left:9px}.jhw .sv.pl+.ja-need{margin-left:0}.jqs .hd>.ja-need,.jfd .ja-need,.jsb .ja-need{margin-bottom:8px}.jsb .fcn .ja-need{margin-bottom:0}:is(.jqs .hd>.sv,.jhw .hd>.sv,.jfd .pl.sv,.jsb .pl.save,.jbk .svd):has(+.ja-need){margin-left:0}}
.ja-me.gu>button{padding:0 16px}@media (max-resolution:.85dppx){.ja-me.gu>button{padding-bottom:1px}}
[data-jauth-g]{cursor:not-allowed!important}
.ja-foot{margin:12px 0 0;text-align:center;font-size:11.5px;color:var(--sub);line-height:1.6}
.ja-wait{padding:14px 4px 4px;text-align:center}.ja-wait .ic{font-size:36px;line-height:1}.ja-wait b{display:block;font-size:17px;margin:10px 0 6px}
.ja-card details{margin-top:12px;font-size:12.5px;color:var(--sub)}.ja-card summary{cursor:pointer;font-weight:600;list-style:none;text-align:center}.ja-card summary::-webkit-details-marker{display:none}
.ja-chip{display:inline-flex;align-items:center;justify-content:center;height:24px;padding:0 10px;border-radius:999px;border:0;font:inherit;font-size:11.5px;font-weight:700;line-height:24px;background:#efeaff;color:var(--pri);white-space:nowrap;cursor:default}
button.ja-chip{cursor:pointer}button.ja-chip:hover{background:#e2dbff}
.ja-chip.g{background:#e6f7ef;color:var(--ok)}.ja-chip.o{background:#fff3df;color:#b26d00}.ja-chip.r{background:#fde7ec;color:var(--no)}.ja-chip.k{background:#ece9f5;color:#6b6585}
/* 공대 고르기 (가입 대기 · 사람별) */
.ja-sqp{display:flex;flex-direction:column;gap:4px;min-width:170px}
.ja-sqp label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px}
.ja-sqp label span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:110px}
.ja-sqp select{width:96px!important;height:28px!important;font-size:12.5px!important;padding:0 24px 0 9px!important;background-position:right 8px center!important}
.ja-sqs{margin:6px 0 12px;padding:12px;border-radius:14px;background:#faf8ff;border:1px solid var(--line)}
.ja-sqs h4{margin:0 0 8px;font-size:13.5px;font-weight:800}.ja-sqs h4 small{display:block;margin-top:3px;font-size:11.5px;font-weight:500;color:var(--sub);line-height:1.5}
.ja-sql{display:flex;flex-direction:column;gap:6px}
.ja-sqr{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap}
.ja-sqr b{font-size:13.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ja-rnr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ja-rnr input{flex:1 1 180px;min-width:0;height:34px;border:1px solid var(--line);border-radius:10px;padding:0 11px;font:inherit;font-size:13.5px;color:var(--ink);background:#fff;outline:0}
.ja-rnr input:focus{border-color:#b9a9f5;box-shadow:0 0 0 3px rgba(109,79,224,.14)}
.ja-rnr .ja-btn.ja-btn{flex:none;height:34px;line-height:32px}
.ja-tri3 button{width:auto;min-width:58px;padding:0 10px}
.ja-tri3 button.on.n{background:#ece9f5;color:#6b6585}.ja-tri3 button.on.member{background:#dff4ea;color:var(--ok)}.ja-tri3 button.on.lead{background:#fff3df;color:#b26d00}
/* 장터 직업 레벨 */
.ja-lvc{width:min(560px,100%)}
.ja-lv{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin-top:12px}
.ja-lv label{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 6px 6px 11px;border-radius:12px;background:#fff;border:1px solid var(--line);font-size:12.5px}
.ja-lv input{width:54px;height:30px;padding:0 8px;text-align:right;font-variant-numeric:tabular-nums;border-radius:9px}
.ja-all{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:10px}
/* 대화 상자 */
dialog.jauth-d{border:0;padding:0;background:transparent;max-width:calc(100vw - 24px);overflow:visible}
dialog.jauth-d::backdrop{background:rgba(20,16,50,.32);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
/* 계정 알약 (입구) */
.ja-me{position:absolute;top:14px;right:14px;z-index:5}
.ja-me>button{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;padding:0 14px 0 6px;border-radius:999px;border:1px solid rgba(255,255,255,.8);background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);box-shadow:0 10px 22px -16px rgba(10,40,70,.5);font:inherit;font-size:13px;font-weight:700;line-height:1;color:#0b2740;cursor:pointer;max-width:min(240px,calc(100vw - 28px))}
.ja-me>button i{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding-top:1px;border-radius:50%;background:#0b2740;color:#fff;font-style:normal;font-size:12px;line-height:26px;flex:none}
.ja-me>button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ja-menu{position:absolute;right:0;top:44px;min-width:180px;padding:6px;border-radius:16px;background:rgba(255,255,255,.86);border:1px solid #fff;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 18px 40px -20px rgba(10,40,70,.5)}
.ja-menu[hidden]{display:none}
.jauth-cr .ja-cr{background:rgba(250,249,253,.97)!important;width:min(640px,calc(100vw - 24px));max-height:calc(100vh - 48px);overflow:auto;box-sizing:border-box;padding:22px 24px 20px;text-align:left}
.ja-crh{display:flex;align-items:center;gap:10px;margin-bottom:6px}.ja-crh h2{margin:0!important;text-align:left!important}
.ja-crp{margin:0 0 14px;font-size:13px;line-height:1.65;color:var(--sub)}
.ja-cr section{margin-top:14px}.ja-cr h3{margin:0 0 6px;font-size:14px;font-weight:800;white-space:nowrap}
.ja-cr ul{list-style:none;margin:0;padding:0;border-radius:14px;background:#fff;border:1px solid var(--line)}
.ja-cr li{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr);gap:12px;align-items:baseline;padding:8px 12px;border-bottom:1px solid var(--line);font-size:13px;line-height:1.5}.ja-cr li:last-child{border-bottom:0}
.ja-cr li a,.ja-cr li b{font-weight:700;color:var(--ink);white-space:nowrap;word-break:keep-all;justify-self:start}.ja-cr li a{text-decoration:underline;text-decoration-color:rgba(109,79,224,.35);text-underline-offset:3px}.ja-cr li a:hover{color:#6d4fe0}
.ja-cr li span{color:var(--sub);word-break:keep-all}
@media(max-width:560px){.ja-cr li{grid-template-columns:1fr;gap:2px}}
@media(prefers-color-scheme:dark){.jauth-cr .ja-cr{background:rgba(24,23,31,.97)!important}.ja-cr ul{background:#1f1d28;border-color:#34313f}.ja-cr li a:hover{color:#b9a8ff}}

.ja-bar .ja-del{margin-left:auto}
.ja-menu .ja-msep{display:block;height:1px;margin:4px 8px;background:var(--line)}
.ja-menu p{margin:4px 10px 6px;font-size:11.5px;color:var(--sub)}
.ja-menu button{display:flex;align-items:center;width:100%;height:36px;padding:1.5px 12px 0;border:0;border-radius:10px;background:transparent;font:inherit;font-size:13.5px;font-weight:600;line-height:36px;color:var(--ink);cursor:pointer;text-align:left}@media(min-resolution:1.9dppx){.ja-menu button{padding-top:.5px}}
.ja-menu button:hover{background:#efeaff}
/* 회초리 설정 › 계정 */
.ja-acct{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;margin:0 0 18px;padding:14px 16px;border-radius:16px;background:rgba(255,255,255,.6);border:1px solid var(--line,#e7e3f3)}
.ja-acct .who{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 200px}
.ja-av{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding-top:1px;border-radius:50%;background:#e5ddff;color:var(--pri);font-weight:800;line-height:36px;flex:none}
.ja-acct .who b{font-size:14.5px}.ja-acct .who small{display:block;color:var(--sub);font-size:12px;margin-top:3px}
.ja-acct .acts{display:flex;gap:6px;flex-wrap:wrap}
html.jauth-nonotes x-dc,html.jauth-nonotes .nav-hov{display:none!important}
.ja-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483646;padding:10.75px 16px 9.25px;border-radius:999px;background:rgba(34,29,61,.92);color:#fff;font:600 13px/1.3 "Pretendard Variable",Pretendard,system-ui,sans-serif;box-shadow:0 12px 30px -12px rgba(0,0,0,.4);opacity:0;transition:opacity .2s;pointer-events:none;max-width:calc(100vw - 32px);text-align:center;word-break:keep-all;text-wrap:balance}
.ja-toast.on{opacity:1}
dialog .ja-toast{bottom:auto;top:18px}
/* ---- 관리 ---- */
dialog.jauth-adm{width:min(1180px,calc(100vw - 24px));height:calc(100dvh - 24px);max-height:none}
.ja-adm{height:100%;display:flex;flex-direction:column;border-radius:24px;background:linear-gradient(160deg,rgba(239,234,255,.94),rgba(248,246,255,.95) 40%,rgba(238,244,255,.94));border:1px solid #fff;box-shadow:0 30px 80px -30px rgba(30,20,90,.55);overflow:hidden}
.ja-ah{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;padding:16px 18px 12px;border-bottom:1px solid rgba(231,227,243,.9)}
.ja-ah h2{margin:0;font-size:20px;font-weight:800;letter-spacing:-.03em}
.ja-tabs{display:flex;gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.7);border:1px solid #fff;overflow-x:auto;scrollbar-width:none;max-width:100%}
.ja-tabs::-webkit-scrollbar{display:none}
.ja-tabs button{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:1px 13.4px 0 14.6px;border:0;border-radius:999px;background:transparent;font:inherit;font-size:13px;font-weight:700;line-height:1;color:#4b4760;cursor:pointer;white-space:nowrap}
.ja-tabs button.on{background:var(--ink);color:#fff}
.ja-tabs button>span.t{display:block;transform:translateY(-.4px)}
.ja-tabs button em[hidden]{display:none}
.ja-tabs button em{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:2px 5px 0;border-radius:999px;background:var(--no);color:#fff;font-style:normal;font-size:11px;line-height:18px}@media(min-resolution:1.9dppx){.ja-tabs button em{padding-top:.5px}}
.ja-x{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:#fff;font:inherit;font-size:15px;line-height:1;cursor:pointer;color:var(--ink);flex:none}
.ja-ab{flex:1;overflow:auto;padding:16px 18px 30px}
.ja-sec{background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.95);box-shadow:0 8px 30px rgba(60,40,140,.08);border-radius:18px;padding:16px}
.ja-sec+.ja-sec{margin-top:14px}
.ja-sec h3{margin:0 0 4px;font-size:16px;font-weight:800}
.ja-sub{margin:0 0 12px;color:var(--sub);font-size:12.5px;line-height:1.6}
.ja-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.ja-t{width:100%;border-collapse:collapse}
.ja-t th,.ja-t td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle;font-size:13.5px}
.ja-t th{font-size:12px;color:var(--sub);font-weight:600;white-space:nowrap}
.ja-t td.c,.ja-t th.c{text-align:center}
.ja-t td.r{text-align:right;white-space:nowrap}
.ja-t td.r .ja-btn+.ja-btn{margin-left:6px}
.ja-t select{height:32px;width:116px;font-size:13px}.ja-fcs{display:grid;gap:8px;margin-top:12px}
.ja-fcr{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;border-radius:14px;background:#f6f3ff;border:1px solid #e6dfff}
.ja-fci{flex:none;font-size:17px;line-height:1}
.ja-fcin{flex:1 1 auto;min-width:0;max-width:280px;height:36px;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;font-size:14px;font-weight:700;color:var(--ink);background:#fff;outline:0}
.ja-fcin:focus{border-color:#a897ff;box-shadow:0 0 0 3px rgba(124,92,255,.15)}
.ja-no{color:#b8b2cc;font-weight:700}.ja-fcn,.ja-fca2{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:25px;padding:1.5px 10px 0;border-radius:999px;background:#fff;border:1px solid #ddd5ff;color:#5b3fd9;font-size:12px;font-weight:800;line-height:23px;white-space:nowrap}
.ja-fcd{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;padding:0 12px;border-radius:999px;border:0;background:none;color:#a39cb8;font:inherit;font-size:12.5px;font-weight:700;line-height:30px;cursor:pointer;white-space:nowrap}
.ja-fcd:hover{background:#fde7e7;color:#d93d42}
.ja-fca{display:flex;align-items:center;justify-content:center;box-sizing:border-box;height:44px;padding:1.5px 14px 0;border-radius:14px;border:1.5px dashed #c9bfff;background:none;color:#5b3fd9;font:inherit;font-size:13.5px;font-weight:800;line-height:41px;cursor:pointer;white-space:nowrap}
.ja-fca:hover{background:#f6f3ff}
.ja-nw{white-space:nowrap;word-break:keep-all}.ja-nw{white-space:nowrap;word-break:keep-all}
.ja-mx tr.g td{background:#f6f3ff;font-weight:800}
.ja-mx td.n1{padding-left:24px}.ja-mx td.n2{padding-left:42px;color:#3d3760}
.ja-mx td:first-child{min-width:190px}
.ja-tri{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;background:#fff;vertical-align:middle}
.ja-tri button{display:inline-flex;align-items:center;justify-content:center;width:36px;height:26px;padding:0;border:0;background:transparent;font:inherit;font-size:11.5px;font-weight:600;line-height:26px;color:#a39ebb;cursor:pointer}
.ja-tri button+button{border-left:1px solid #f1eef8}
.ja-tri button:hover{color:var(--ink)}
.ja-tri button.on.h{background:#ece9f5;color:#6b6585}.ja-tri button.on.v{background:#dff4ea;color:var(--ok)}.ja-tri button.on.w{background:#e5ddff;color:var(--pri)}
.ja-tri.mix{border-style:dashed}
.ja-tri.ovr{outline:2px solid var(--warn);outline-offset:1px}
.ja-tri[aria-disabled="true"]{opacity:.55;pointer-events:none}
.ja-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--sub);margin:0 0 10px}
.ja-legend span{display:inline-flex;align-items:center;gap:6px}.ja-legend i{display:inline-block;width:10px;height:10px;border-radius:3px}
.ja-bar{position:sticky;bottom:-30px;z-index:2;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px -6px 0;padding:10px 6px;border-radius:14px;background:rgba(255,255,255,.9)}
.ja-bar .st{font-size:12.5px;color:var(--sub);font-weight:600}
.ja-people{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:14px;align-items:start}
.ja-plist tr{cursor:pointer}.ja-plist tr.on td{background:#f6f3ff}.ja-plist tr:hover td{background:#faf8ff}
.ja-plist td{vertical-align:middle}
.ja-pn b{display:block;font-size:13.5px;line-height:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ja-pn small{display:block;font-size:11.5px;line-height:16px;color:var(--sub,#8a85a0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ja-pr{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.ja-plist th:first-child,.ja-plist td:first-child{width:36%;max-width:140px}
.ja-plist .ja-pr .ja-chip{height:22px;padding:1.5px 8px 0;font-size:11px;line-height:22px}@media(min-resolution:1.9dppx){.ja-plist .ja-pr .ja-chip{padding-top:.25px}}
.ja-user{display:flex;align-items:center;gap:12px;margin-bottom:8px}
.ja-user .ja-av{width:42px;height:42px;font-size:16px;line-height:42px}
.ja-user b{font-size:15.5px}
.ja-tmp{margin-top:12px;padding:12px 14px;border-radius:14px;background:#fff8e8;border:1px solid #f5dfa8;font-size:13px;line-height:1.6}
.ja-tmp code{display:inline-flex;align-items:center;height:28px;padding:0 10px;margin:0 6px;border-radius:8px;background:#fff;border:1px solid #f0d58f;font:700 15px/26px "JetBrains Mono",ui-monospace,monospace;letter-spacing:.06em;user-select:all}
ul.ja-pts{margin:6px 0 0;padding-left:18px;color:#3d3760;line-height:1.7;font-size:13.5px}
.ja-empty{padding:26px 10px;text-align:center;color:var(--sub);font-size:13.5px}
@media (max-width:760px){.ja-tabs{order:3;flex:1 1 100%}.ja-mx th:first-child,.ja-mx td:first-child{position:sticky;left:0;z-index:1;background:#fcfbff}.ja-mx tr.g td:first-child{background:#f6f3ff}.ja-people{grid-template-columns:minmax(0,1fr)}.ja-ah{padding:12px 12px 10px}.ja-ab{padding:12px 10px 26px}.ja-sec{padding:12px}.ja-tri button{width:30px}.ja-mx td:first-child{min-width:150px}.ja-t th,.ja-t td{padding:7px 6px}}
@media (max-width:420px){.ja-card{padding:18px 16px}.ja-pair select{width:96px}.ja-pair .ja-dd{width:96px}}

.ja-dd{position:relative;min-width:0}
.ja-dd .ja-ddsrc{position:absolute!important;opacity:0!important;pointer-events:none!important;width:1px!important;height:1px!important;left:0;top:0}
.ja-ddb{all:unset;box-sizing:border-box;width:100%;height:40px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:1px 12px 0 13px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.8);font:inherit;font-size:14.5px;font-weight:500;letter-spacing:-.01em;color:var(--ink);cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s}
.ja-ddb svg{color:var(--sub);transition:transform .2s}
.ja-ddb:hover{background:#fff}
.ja-ddb:focus-visible,.ja-dd.on .ja-ddb{border-color:#b9a9f5;box-shadow:0 0 0 3px rgba(109,79,224,.14)}
.ja-dd.on .ja-ddb svg{transform:rotate(180deg)}
.ja-ddl{position:absolute;right:0;top:calc(100% + 6px);z-index:5;min-width:100%;box-sizing:border-box;padding:5px;border-radius:14px;background:rgba(255,255,255,.82);border:1px solid rgba(255,255,255,.95);-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);box-shadow:0 18px 40px -18px rgba(40,30,110,.5),inset 0 1px 0 #fff;opacity:0;transform:translateY(-4px) scale(.98);transform-origin:top right;pointer-events:none;transition:opacity .15s,transform .18s}
.ja-dd.on .ja-ddl{opacity:1;transform:none;pointer-events:auto}
.ja-ddl button{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;height:34px;padding:0 10px 0 11px;border-radius:9px;font:inherit;font-size:14px;font-weight:600;letter-spacing:-.01em;color:var(--ink);cursor:pointer;white-space:nowrap}
.ja-ddl button:hover,.ja-ddl button:focus-visible{background:rgba(109,79,224,.1)}
.ja-ddl button[aria-selected=true]{color:var(--pri)}
.ja-ddl button i{font-style:normal;font-size:12px;font-weight:800}
/* 대문(로그인 · 가입): 색 있는 글래스 · 바깥 블러 유지 */
.jgate .ja-card{background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.85);box-shadow:0 30px 70px -30px rgba(40,30,110,.5),inset 0 1px 0 #fff}
.jgate .ja-kick{margin:2px 0 12px;font-size:12.5px;font-weight:600;letter-spacing:-.01em;color:var(--pri)}
.jgate .ja-card h2{margin:0 0 14px;letter-spacing:-.03em}
.jgate .ja-l{font-weight:600;letter-spacing:-.01em}
.jgate .ja-card input,.jgate .ja-card select{font-weight:500;letter-spacing:-.01em;background-color:rgba(255,255,255,.8)}
.jgate .ja-btn{letter-spacing:-.01em}
.jgate .ja-btn:hover{transform:translateY(-1px);box-shadow:0 10px 20px -12px rgba(40,30,110,.5)}
.jgate .ja-foot,.jgate .ja-note{letter-spacing:-.01em}
`;
  let cssOn = false;
  function addCss() { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.id = 'jauth-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
  let toastEl = null, toastT = 0;
  function toast(m) {
    if (!document.body) return; addCss();
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'ja-toast'; toastEl.setAttribute('role', 'status'); }
    const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body; if (toastEl.parentNode !== host) host.appendChild(toastEl);
    toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }
  function dlg(cls, html) {
    addCss();
    const d = document.createElement('dialog'); d.className = 'jauth-d ' + cls; d.innerHTML = html;
    document.body.appendChild(d); d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target === d && !cls.includes('jauth-adm')) d.close(); });
    d.showModal(); return d;
  }
  const ask = (m, ok) => window.JamUI ? window.JamUI.confirm(m, { ok }) : Promise.resolve(confirm(m));

  /* ---------- 대문 (로그인 · 가입 · 대기) ---------- */
  let gateEl = null;
  function gateOpen(html) {
    addCss();
    if (!gateEl) {
      gateEl = document.createElement('div'); gateEl.className = 'jauth jgate'; // .jgate: 공유 링크(review-share.js)가 대문이 닫힐 때까지 기다림
      gateEl.setAttribute('role', 'dialog'); gateEl.setAttribute('aria-modal', 'true'); gateEl.setAttribute('aria-label', '로그인');
      document.body.appendChild(gateEl); document.documentElement.classList.add('jauth-gated');
    }
    gateEl.innerHTML = html;
    // 글꼴: 쓰는 글자 조각을 먼저 받아 두고 보여 줌 (기본 글꼴로 깜빡였다 돌아오는 것 막기)
    { const g0 = gateEl, first = !g0.classList.contains('in'), card = g0.querySelector('.ja-card'), txt = (html.replace(/<[^>]+>/g, ' ') + ' ' + (html.match(/placeholder="[^"]*"/g) || []).join(' ') + ' 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ@·').replace(/\s+/g, ' ');
      const ld = document.fonts && document.fonts.load ? Promise.race([Promise.all(['500', '600', '700', '800'].map(w => document.fonts.load(`${w} 14px "Pretendard Variable"`, txt).catch(() => {}))), new Promise(r => setTimeout(r, 1200))]) : Promise.resolve();
      if (!first && card) card.style.opacity = '0';
      ld.then(() => requestAnimationFrame(() => { if (first) g0.classList.add('in'); if (card) { card.style.transition = 'opacity .18s'; card.style.opacity = ''; } })); }
    gateEl.querySelectorAll('select[name=server]').forEach(ddEnhance);
    const f = gateEl.querySelector('input:not([type=hidden])'); if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
    return gateEl;
  }
  // 서버 고르기: 기본 select 대신 유리 드롭다운 (값은 숨긴 select에 그대로)
  function ddEnhance(sel) {
    if (sel._dd) return; sel._dd = 1; sel.classList.add('ja-ddsrc'); sel.tabIndex = -1;
    const w = document.createElement('div'); w.className = 'ja-dd'; sel.parentNode.insertBefore(w, sel); w.appendChild(sel);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ja-ddb'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', '서버');
    const L = document.createElement('div'); L.className = 'ja-ddl'; L.setAttribute('role', 'listbox');
    const opts = [...sel.options].map(o => o.value || o.textContent);
    const paint = () => { b.innerHTML = `<span>${esc(sel.value)}</span><svg width="10" height="7" viewBox="0 0 10 7" aria-hidden="true"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
      L.innerHTML = opts.map(v => `<button type="button" role="option" data-v="${esc(v)}" aria-selected="${v === sel.value}"><span>${esc(v)}</span>${v === sel.value ? '<i aria-hidden="true">✓</i>' : ''}</button>`).join(''); };
    const open = on => { w.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); if (on) { const c = L.querySelector('[aria-selected=true]') || L.firstChild; c && c.focus({ preventScroll: true }); } };
    const pick = v => { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); paint(); open(false); b.focus({ preventScroll: true }); };
    b.addEventListener('click', () => open(!w.classList.contains('on')));
    b.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(true); } });
    L.addEventListener('click', e => { const o = e.target.closest('[data-v]'); if (o) pick(o.dataset.v); });
    L.addEventListener('keydown', e => { const it = [...L.children], i = it.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (it[i + 1] || it[0]).focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); (it[i - 1] || it[it.length - 1]).focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); open(false); b.focus(); } else if (e.key === 'Tab') open(false); });
    document.addEventListener('pointerdown', e => { if (!w.contains(e.target)) open(false); }, true);
    paint(); w.appendChild(b); w.appendChild(L);
  }
  const srvSel = (v, cls) => `<select name="server" class="${cls || ''}" aria-label="서버">${SERVERS.map(s => `<option${s === v ? ' selected' : ''}>${s}</option>`).join('')}</select>`;
  function busy(form, on) { form.querySelectorAll('button').forEach(b => { b.disabled = on; }); }
  const LOOK = '<button type="button" class="ja-look" data-look>로그인 없이 둘러보기</button>';
  const lookOn = g => { const b = g.querySelector('[data-look]'); if (b) b.addEventListener('click', closeGate); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && gateEl && gateEl.querySelector('[data-look]') && !e.defaultPrevented) { e.preventDefault(); e.stopImmediatePropagation(); closeGate(); } }, true);
  let why = '';
  function showLogin(msg, reason) {
    if (reason != null) why = reason;
    const g = gateOpen(`<form class="ja-card" autocomplete="on" novalidate>
      <div class="ja-kick">에오르제아의 수호자들 모여라</div><h2>로그인</h2>${why ? `<p class="ja-why">${esc(why)}</p>` : ''}
      <label class="ja-l" for="ja-nick">닉네임 @ 서버</label>
      <div class="ja-pair"><input id="ja-nick" name="nick" autocomplete="username" maxlength="20" placeholder="게임 캐릭터 이름" value="${esc(st.nick || '')}">${srvSel(st.server || '초코보')}</div>
      <label class="ja-l" for="ja-pw">비밀번호</label><input id="ja-pw" name="pw" type="password" autocomplete="current-password" maxlength="72">
      <p class="ja-err" aria-live="polite">${esc(msg || '')}</p>
      <div class="ja-row" style="margin-top:6px"><button type="submit" class="ja-btn pri">로그인</button><button type="button" class="ja-btn" data-go="signup">가입 신청</button></div>
      <p class="ja-foot">로그인 상태는 이 브라우저에 30일 유지 · 공용 PC에선 「로그아웃」</p>${LOOK}</form>`); lookOn(g);
    const f = g.querySelector('form'), err = g.querySelector('.ja-err');
    g.querySelector('[data-go=signup]').addEventListener('click', () => showSignup());
    f.addEventListener('submit', async e => {
      e.preventDefault(); const nick = f.nick.value.trim(), server = f.server.value, pw = f.pw.value;
      if (!nick || !pw) { err.textContent = '닉네임과 비밀번호를 넣어 주세요'; return; }
      busy(f, true); err.textContent = '';
      try { const r = await api('POST', '/api/login', { nick, server, password: pw }); st = { t: r.token, nick, server }; lsSet(st); await refresh(true); }
      catch (ex) { err.textContent = ex.message; busy(f, false); f.pw.select(); }
    });
  }
  function showSignup() {
    const g = gateOpen(`<form class="ja-card" autocomplete="on" novalidate>
      <div class="ja-kick">에오르제아의 수호자들 모여라</div><h2>가입 신청</h2><p class="ja-note">주인이 수락하면 계정에 저장할 수 있어요.<br>수락 전에도 둘러보기는 돼요.</p>
      <label class="ja-l" for="ja-snick">닉네임 (게임 캐릭터 이름)</label><input id="ja-snick" name="nick" autocomplete="username" maxlength="20" placeholder="게임 캐릭터 이름 그대로" aria-describedby="ja-snick-h" value="${esc(st.nick || '')}">
      <p class="ja-nh" id="ja-snick-h">⚠️ 파판 캐릭터 이름과 <b>글자 하나까지 똑같이</b> 써 주세요. 공대 전투 기록에서 이 이름으로 「내 기록 · 내 점수」를 찾아요.</p>
      <label class="ja-l" for="ja-ssrv">서버</label>${srvSel(st.server || '초코보').replace('<select', '<select id="ja-ssrv"')}
      <label class="ja-l" for="ja-spw">비밀번호 <span style="font-weight:500">(8자 이상)</span></label><input id="ja-spw" name="pw" type="password" autocomplete="new-password" maxlength="72">
      <label class="ja-l" for="ja-spw2">비밀번호 확인</label><input id="ja-spw2" name="pw2" type="password" autocomplete="new-password" maxlength="72">
      <label class="ja-l" for="ja-memo">자유롭게 한마디 <span style="font-weight:500">(선택)</span></label><input id="ja-memo" name="memo" maxlength="60" placeholder="예: 개구리 다리 치킨맛">
      <details><summary>운영자 코드가 있어요</summary><input name="code" type="password" autocomplete="off" placeholder="처음 운영자만" aria-label="운영자 코드" style="margin-top:8px"></details>
      <p class="ja-err" aria-live="polite"></p>
      <div class="ja-row" style="margin-top:6px"><button type="submit" class="ja-btn pri">가입 신청</button><button type="button" class="ja-btn" data-go="login">로그인으로</button></div>${LOOK}</form>`); lookOn(g);
    const f = g.querySelector('form'), err = g.querySelector('.ja-err');
    g.querySelector('[data-go=login]').addEventListener('click', () => showLogin());
    f.addEventListener('submit', async e => {
      e.preventDefault(); const nick = f.nick.value.trim(), server = f.server.value;
      if (nick.length < 2) { err.textContent = '닉네임은 2자 이상 써 주세요'; return; }
      if (f.pw.value.length < 8) { err.textContent = '비밀번호는 8자 이상으로 정해 주세요'; return; }
      if (f.pw.value !== f.pw2.value) { err.textContent = '비밀번호 확인이 달라요'; f.pw2.select(); return; }
      busy(f, true); err.textContent = '';
      try { const r = await api('POST', '/api/signup', { nick, server, password: f.pw.value, memo: f.memo.value, setup_code: f.code.value || undefined }); st = { t: r.token, nick, server }; lsSet(st); await refresh(true); }
      catch (ex) { err.textContent = ex.message; busy(f, false); }
    });
  }
  let pollT = 0;
  function showWaiting() {
    const u = (st.me && st.me.user) || {};
    const g = gateOpen(`<div class="ja-card"><div class="ja-wait"><div class="ic" aria-hidden="true">⏳</div><b>가입 신청을 보냈어요</b>
      <p class="ja-note">주인이 수락하면 계정에 저장할 수 있어요.<br>기다리는 동안 둘러보셔도 돼요.<br>신청: ${esc(u.nick || st.nick)} @ ${esc(u.server || st.server)}</p></div>
      <p class="ja-err" aria-live="polite"></p>
      <div class="ja-row"><button type="button" class="ja-btn pri" data-re>다시 확인</button><button type="button" class="ja-btn" data-out>다른 계정으로</button></div>${LOOK.replace('로그인 없이 ', '')}</div>`); lookOn(g);
    g.querySelector('[data-out]').addEventListener('click', () => logout());
    g.querySelector('[data-re]').addEventListener('click', async e => { e.target.disabled = true; await refresh(true); const b = g.querySelector('[data-re]'); if (b) { b.disabled = false; const er = g.querySelector('.ja-err'); if (er && st.me && st.me.status === 'pending') er.textContent = '아직 수락 전이에요'; } });
    waitPoll();
  }
  function waitPoll() { clearTimeout(pollT); pollT = setTimeout(() => { if (pend()) { refresh(!!gateEl); waitPoll(); } }, 60000); } // 수락됐는지 1분마다
  function pwForm(forced) {
    return `<form class="ja-card" novalidate><h2>비밀번호 바꾸기</h2>${forced ? '<p class="ja-note">주인이 비밀번호를 초기화했어요. 받은 임시 비밀번호를 넣고 새 비밀번호를 정해 주세요.</p>' : ''}
      <label class="ja-l">지금 비밀번호${forced ? ' (임시)' : ''}</label><input name="old" type="password" autocomplete="current-password" maxlength="72" aria-label="지금 비밀번호">
      <label class="ja-l">새 비밀번호 <span style="font-weight:500">(8자 이상)</span></label><input name="pw" type="password" autocomplete="new-password" maxlength="72" aria-label="새 비밀번호">
      <label class="ja-l">새 비밀번호 확인</label><input name="pw2" type="password" autocomplete="new-password" maxlength="72" aria-label="새 비밀번호 확인">
      <p class="ja-err" aria-live="polite"></p>
      <div class="ja-row" style="margin-top:6px"><button type="submit" class="ja-btn pri">바꾸기</button><button type="button" class="ja-btn" data-cancel>${forced ? '로그아웃' : '닫기'}</button></div></form>`;
  }
  function bindPw(root, forced, done) {
    const f = root.querySelector('form'), err = root.querySelector('.ja-err');
    root.querySelector('[data-cancel]').addEventListener('click', () => forced ? logout() : done());
    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (f.pw.value.length < 8) { err.textContent = '새 비밀번호는 8자 이상으로 정해 주세요'; return; }
      if (f.pw.value !== f.pw2.value) { err.textContent = '새 비밀번호 확인이 달라요'; return; }
      busy(f, true); err.textContent = '';
      try { const r = await api('POST', '/api/password', { old: f.old.value, password: f.pw.value }); st.t = r.token; lsSet(st); toast('비밀번호를 바꿨어요'); if (forced) await refresh(true); else done(); }
      catch (ex) { err.textContent = ex.message; busy(f, false); }
    });
  }
  function showForcePw() { bindPw(gateOpen(pwForm(true)), true); }
  function changePw() { const d = dlg('jauth-pw', pwForm(false)); bindPw(d, false, () => d.close()); }
  function closeGate() { if (!gateEl) return; const g = gateEl; gateEl = null; g.classList.remove('in'); document.documentElement.classList.remove('jauth-gated'); setTimeout(() => g.remove(), 400); }
  function logout() {
    lsSet({ nick: st.nick, server: st.server }); // 다음 로그인 칸에 이름만 남김
    try { localStorage.removeItem(VKEY); } catch (e) {}
    location.reload();
  }

  /* ---------- 서버에 나 확인 ---------- */
  let wasReady = ready(); const T0 = Date.now(), MSG = 'jamkeon.authmsg', BACK = 'jamkeon.back';
  const ss = (k, v) => { try { if (v === undefined) { const r = sessionStorage.getItem(k); sessionStorage.removeItem(k); return r; } sessionStorage.setItem(k, v); } catch (e) { return null; } };
  let page = 'hub'; addEventListener('jam:page', e => { if (e.detail && e.detail.k) page = e.detail.k; });
  const again = () => { if (page !== 'hub') ss(BACK, page); location.reload(); }; // 새로고침 뒤 보던 화면으로 (hub.js)
  async function refresh(interactive) {
    let me;
    try { me = await api('GET', '/api/me'); }
    catch (e) {
      if (e.status === 401 || e.status === 403) {
        const m = e.code === 'suspended' ? '정지된 계정이에요. 주인에게 물어봐 주세요' : e.code === 'login' ? '로그인이 끝났어요. 다시 로그인해 주세요' : e.message;
        st = { nick: st.nick, server: st.server }; lsSet(st); syncSquadKey(null);
        if (wasReady) { ss(MSG, m); again(); return; } // 계정으로 보던 화면을 비우고 손님으로 다시 시작 → 로그인 창에 까닭
        acctInject(); showLogin(m); return;
      }
      if (!ready() && interactive) { // 서버 연결 실패 + 저장된 로그인도 없음
        const g = gateOpen(`<div class="ja-card"><div class="ja-wait"><div class="ic" aria-hidden="true">📡</div><b>계정 서버에 연결하지 못했어요</b><p class="ja-note">${esc(e.message)}<br>잠시 뒤 다시 해 주세요.</p></div><div class="ja-row"><button type="button" class="ja-btn pri" data-re>다시 시도</button><button type="button" class="ja-btn" data-out>로그인 화면</button></div>${LOOK}</div>`);
        lookOn(g); g.querySelector('[data-re]').addEventListener('click', () => refresh(true));
        g.querySelector('[data-out]').addEventListener('click', () => showLogin());
      }
      return; // 저장된 로그인이 있으면 그대로 (잠깐 끊긴 것)
    }
    const sig = m => JSON.stringify(m && [m.status, m.perms, m.scopes, m.squad, m.squads, Object.keys(m.squad_keys || {}), m.user && m.user.raid_name]);
    const prev = sig(st.me);
    st.me = me; if (me.user) { st.nick = me.user.nick; st.server = me.user.server; } lsSet(st);
    syncSquadKey(me);
    if (me.status === 'pending') { if (wasReady) { again(); return; } acctInject(); if (interactive) showWaiting(); else waitPoll(); return; }
    if (me.user && me.user.must_change) { showForcePw(); return; }
    if (me.prefs && me.prefs.levels) { const loc = localLevels(); if (Object.keys(me.prefs.levels).some(j => loc[j] !== me.prefs.levels[j])) applyLevels(me.prefs.levels); }
    if (!wasReady) { // 처음 들어옴: 새로고침해서 권한대로 화면을 처음부터 (둘러보던 중에 수락되면 먼저 물어봄)
      if (interactive || Date.now() - T0 < 8000) again(); else ask('가입이 수락됐어요!\n새로고침하면 계정에 저장할 수 있어요.', '새로고침').then(y => { if (y) again(); });
      return;
    }
    if (prev !== sig(me)) { apply(document.documentElement); document.documentElement.classList.toggle('jauth-nonotes', can('notes.view') === 'h'); try { dispatchEvent(new CustomEvent('jam:auth')); } catch (e) {} }
  }

  /* ---------- 계정 알약 (입구) · 회초리 설정 › 계정 ---------- */
  const sqVals = u => Object.values((u && u.squads) || {});
  const roleLabel = u => u.owner ? '주인' : sqVals(u).includes('lead') ? '공대장' : sqVals(u).includes('member') ? '공대원' : '수호자';
  const roleCls = u => u.owner ? '' : sqVals(u).includes('lead') ? ' o' : sqVals(u).includes('member') ? ' g' : ' k';
  function acctInject() {
    if (!ready()) { // 손님: 같은 자리에 「로그인」
      const hub = document.querySelector('.jh'); if (!hub) return; const t = pend() ? '수락 기다리는 중' : '로그인'; let w = hub.querySelector('.ja-me');
      if (!w) { addCss(); w = document.createElement('div'); w.className = 'ja-me gu jauth-d'; w.innerHTML = '<button type="button"><span></span></button>'; w.firstChild.addEventListener('click', () => need('')); hub.appendChild(w); }
      const s = w.querySelector('span'); if (s.textContent !== t) s.textContent = t; return;
    }
    const u = st.me.user, hub = document.querySelector('.jh');
    document.documentElement.classList.add('jauth-acct');
    if (hub && !hub.querySelector('.ja-me')) {
      addCss();
      const w = document.createElement('div'); w.className = 'ja-me jauth-d';
      w.innerHTML = `<button type="button" aria-haspopup="true" aria-expanded="false" title="내 계정"><i aria-hidden="true">${esc((u.nick || '?').slice(0, 1))}</i><span>${esc(u.nick)}</span></button>
        <div class="ja-menu" hidden><p>${esc(u.nick)} @ ${esc(u.server)} · ${esc(roleLabel(u))}</p>${isAdmin() ? '<button type="button" data-a="admin">계정 · 권한 관리</button>' + (window.JamAdmin && window.JamAdmin.on ? '<button type="button" data-a="apage">관리자 페이지</button><button type="button" data-a="stats">방문 통계</button><button type="button" data-a="cr">📚 참고 자료</button><button type="button" data-a="tour">🧪 처음 안내 체험</button><button type="button" data-a="aoff">관리자 모드 끄기</button>' : '<button type="button" data-a="aon">관리자 모드 켜기</button>') + '<i class="ja-msep" aria-hidden="true"></i>' : ''}<button type="button" data-a="pw">비밀번호 바꾸기</button><button type="button" data-a="out">로그아웃</button></div>`;
      const b = w.querySelector('button'), m = w.querySelector('.ja-menu');
      b.addEventListener('click', e => { e.stopPropagation(); m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); });
      document.addEventListener('click', e => { if (!w.contains(e.target)) { m.hidden = true; b.setAttribute('aria-expanded', 'false'); } });
      m.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; m.hidden = true; acct(a.dataset.a); });
      hub.appendChild(w);
    }
    // 회초리 「설정」 탭 맨 위에 계정 줄
    const bd = document.querySelector('dialog.rv .rv-bd');
    if (bd && bd.querySelector('.memtx') && !bd.querySelector('.ja-acct')) {
      addCss();
      const s = document.createElement('section'); s.className = 'ja-acct jauth-d';
      s.innerHTML = `<div class="who"><span class="ja-av" aria-hidden="true">${esc((u.nick || '?').slice(0, 1))}</span><div><b>${esc(u.nick)}</b> @ ${esc(u.server)} <span class="ja-chip${roleCls(u)}">${esc(roleLabel(u))}</span><small>이 브라우저에 30일 동안 로그인돼 있어요</small></div></div>
        <div class="acts">${isAdmin() ? '<button type="button" class="ja-btn sm pri" data-a="admin">관리</button>' : ''}<button type="button" class="ja-btn sm" data-a="pw">비밀번호 바꾸기</button><button type="button" class="ja-btn sm no" data-a="out">로그아웃</button></div>`;
      s.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) acct(a.dataset.a); });
      bd.insertBefore(s, bd.firstChild);
    }
  }
  /* ---------- 참고 자료 (계정 메뉴) — 사이트를 만들며 참고한 곳 · 다른 화면에는 출처 이름을 쓰지 않고 여기에만 모음 ---------- */
  const CREDITS = [
    ['🎮 게임 데이터 · 그림', [
      ['파이널판타지14 공식', 'https://na.finalfantasyxiv.com/lodestone/', '로드스톤 · 게임 정보 · 패치 노트 (© SQUARE ENIX)'],
      ['ffxiv-datamining-ko', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '한국 서버 이름 · 설명 (기술 · 아이템 · 업적 · 지역 · 탐험수첩)'],
      ['ffxiv-datamining', 'https://github.com/xivapi/ffxiv-datamining', '게임 데이터 표 (번호 · 좌표 · 날씨 · 낚시 조건)'],
      ['XIVAPI', 'https://v2.xivapi.com/', '아이콘 · 지도 그림'],
      ['Garland Tools', 'https://garlandtools.org/', '채집 · 낚시 · 정제 데이터'],
      ['FFXIV Teamcraft', 'https://ffxivteamcraft.com/', '채집 데이터 · 먼바다 낚시 점수 가이드'],
      ['Submarine Tracker · FFXIV Gacha Spreadsheet', 'https://github.com/Infiziert90/FFXIVGachaSpreadsheet', '잠수함 지점별 보상 · 확률']]],
    ['⚔️ 공략 · 기믹', [
      ['Console Games Wiki', 'https://ffxiv.consolegameswiki.com/', '레이드 · 토벌전 · 던전 기믹 · 보물지도 · 탐험수첩 · S급 마물 사진'],
      ['Akurosia FFXIV Guide', 'https://ffxivguide.akurosia.org/', '기술 번호 · 장판 모양 · 시전 시간'],
      ['Gamer Escape', 'https://ffxiv.gamerescape.com/', '기믹 · 탐험수첩'],
      ['Final Fantasy Wiki', 'https://finalfantasy.fandom.com/', '보스 · 기술 설명'],
      ['THONKY', 'https://thonky.com/ffxiv/', '공략 흐름'],
      ['Guidestrats', 'https://guidestrats.com/', '공략 흐름'],
      ['게임 란부', 'https://gameranbu.jp/', '일본 서버 공략 · 처리법'],
      ['Game8', 'https://game8.jp/ff14', '일본 서버 공략'],
      ['인벤 파이널판타지14', 'https://ff14.inven.co.kr/', '한국 서버 공략 · 용어 · 난이도 이야기'],
      ['나무위키', 'https://namu.wiki/', '한국어 용어 · 이름 확인']]],
    ['📊 전투 기록 · 다시보기', [
      ['FF Logs', 'https://www.fflogs.com/', '전투 기록 · 점수 기준'],
      ['cactbot', 'https://github.com/OverlayPlugin/cactbot', '기믹 시각 · 기술 번호'],
      ['OverlayPlugin', 'https://github.com/OverlayPlugin/OverlayPlugin', '실시간 전투 기록 받기'],
      ['xivanalysis', 'https://xivanalysis.com/', '직업별 점검 항목 참고']]],
    ['🎣 채집 · 낚시 · 먼바다', [
      ['FFXIV Fish Tracker', 'https://github.com/icykoneko/ff14-fish-tracker-app', '낚시 시간 · 날씨 계산'],
      ['Ocean Fishing Tracker', 'https://ffxiv.oceanfishing.boats/', '먼바다 물고기 · 입질 시간 · 항로'],
      ['Teamcraft 먼바다 가이드', 'https://guides.ffxivteamcraft.com/', '점수 · 인내 · 업적 가이드'],
      ['Ocean Fishing Data 스프레드시트', '', '항로별 미끼 · 입질 표'],
      ['Ro Minny 먼바다 가이드', '', '고득점 가이드'],
      ["Lulu's Tools", 'https://ffxiv.pf-n.co/ko/ocean-fishing/fish', '근해 물고기 한국어 이름'],
      ['세피시트 (세피르@모그리)', '', '시간 추천 미끼표'],
      ['월암 블로그', 'https://fatalliqueur.tistory.com/', '먼바다 업적 가이드'],
      ['인벤 먼바다 낚시 글', 'https://www.inven.co.kr/board/ff14/4467', '미끼표 · 물고기 목록']]],
    ['📘 탐험수첩', [
      ['Icy Veins', 'https://www.icy-veins.com/ffxiv/', '확장팩별 탐험수첩 위치 · 가는 길'],
      ['Eorzea World', 'https://eorzeaworld.com/en/sightseeinglog', '탐험수첩 위치'],
      ['TheGamer', 'https://www.thegamer.com/', '효월 · 황금 탐험수첩'],
      ['Gamer Guides', 'https://www.gamerguides.com/', '효월 탐험수첩'],
      ['Screen Rant', 'https://screenrant.com/', '황금 탐험수첩 열기'],
      ['FFXIV Realm', 'https://ffxivrealm.com/', '점프 퍼즐 길 안내'],
      ['aimoaio 블로그', 'https://aimoaio.wordpress.com/', '신생 탐험수첩 길 안내']]],
    ['🏆 업적 · 장터', [
      ['FFXIV Collect', 'https://ffxivcollect.com/', '업적 이용자 달성률 · 보상 종류'],
      ['Universalis', 'https://universalis.app/', '거래소 시세'],
      ['돈두루와', 'https://don-duruwa.pages.dev/', '예전 장터 (제작 수익 계산)']]],
    ['🛠️ 사이트를 만든 도구', [
      ['three.js', 'https://threejs.org/', '3D 공략 · 다시보기'],
      ['Pretendard', 'https://github.com/orioncactus/pretendard', '본문 글꼴'],
      ['Google Fonts', 'https://fonts.google.com/', '고운바탕 · JetBrains Mono 글꼴'],
      ['GoatCounter', 'https://www.goatcounter.com/', '방문 통계 (개인 정보 없이)'],
      ['Cloudflare Workers', 'https://workers.cloudflare.com/', '계정 · 권한 서버']]]
  ];
  function openCredits() {
    const n = CREDITS.reduce((a, g) => a + g[1].length, 0);
    const d = dlg('jauth-cr', `<div class="ja-card ja-cr"><div class="ja-crh"><h2>📚 참고 자료</h2><button type="button" class="ja-x" data-x aria-label="닫기">✕</button></div>
      <p class="ja-crp">이 사이트를 만들며 참고한 곳 ${n}개예요. 좋은 자료를 공개해 주신 분들께 감사드려요.<br>FINAL FANTASY XIV 의 이름 · 그림 · 데이터의 권리는 SQUARE ENIX 에 있어요.</p>
      ${CREDITS.map(([g, L]) => `<section><h3>${g}</h3><ul>${L.map(([t, u, w]) => `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>` : `<b>${esc(t)}</b>`}<span>${esc(w)}</span></li>`).join('')}</ul></section>`).join('')}</div>`);
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
  }
  async function acct(a) {
    if (a === 'out') { if (await ask('로그아웃할까요?\n이 브라우저에 저장된 공격대 열쇠도 지워요.', '로그아웃')) logout(); }
    else if (a === 'pw') changePw();
    else if (a === 'cr') { if (isAdmin() && window.JamAdmin && window.JamAdmin.on) openCredits(); } // 관리자 모드에서만
    else if (a === 'tour') { if (isAdmin() && window.JamAdmin && window.JamAdmin.on && window.JamTour && window.JamTour.sim) window.JamTour.sim(true); } // 관리자 모드에서만 · 처음 온 사람 화면 다시 보기
    else if (a === 'admin') openAdmin();
    else if (a === 'apage') location.href = './admin.html';
    else if (a === 'stats') location.href = './stats.html';
    else if (a === 'aon') { if (window.JamAdmin && window.JamAdmin.login) window.JamAdmin.login(); }
    else if (a === 'aoff') { if (window.JamAdmin && window.JamAdmin.logout && await ask('관리자 모드를 끌까요?', '끄기')) window.JamAdmin.logout(); }
  }

  /* ---------- 관리 화면 ---------- */
  const TRI = [['h', '숨김'], ['v', '보기'], ['w', '쓰기']];
  const tri = (v, data, cls, off) => `<span class="ja-tri${v === 'mix' ? ' mix' : ''}${cls ? ' ' + cls : ''}" role="radiogroup"${off ? ' aria-disabled="true"' : ''}>${TRI.map(([k, t]) => `<button type="button" class="${k}${k === v ? ' on' : ''}" data-v="${k}" ${data} role="radio" aria-checked="${k === v}" aria-label="${t}">${t}</button>`).join('')}</span>`;
  const fmtT = s => { if (!s) return '-'; const d = new Date(s * 1000); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const fmtD = s => { if (!s) return '-'; const d = new Date(s * 1000); return `${d.getMonth() + 1}/${d.getDate()}`; };
  // 사람 목록 칩: 주인 · 수호자 + 공대 몇 곳 (공대장 n · 공대원 n)
  const roleChip = u => { if (u.owner) return '<span class="ja-chip">주인</span>'; const v = sqVals(u), L = v.filter(x => x === 'lead').length, M = v.filter(x => x === 'member').length;
    return '<span class="ja-chip k">수호자</span>' + (L ? ` <span class="ja-chip o" title="공대장인 공대 ${L}곳">공대장 ${L}</span>` : '') + (M ? ` <span class="ja-chip g" title="공대원인 공대 ${M}곳">공대원 ${M}</span>` : ''); };
  const SQ3 = [['', '소속 아님'], ['member', '공대원'], ['lead', '공대장']];
  // 공대 하나의 3칸 고르기 (소속 아님 · 공대원 · 공대장)
  const tri3 = (gid, v, off) => `<span class="ja-tri ja-tri3" role="radiogroup" aria-label="공대 역할"${off ? ' aria-disabled="true"' : ''}>${SQ3.map(([k, t]) => `<button type="button" class="${k || 'n'}${(v || '') === k ? ' on' : ''}" data-g="${esc(gid)}" data-sv="${k}" role="radio" aria-checked="${(v || '') === k}">${t}</button>`).join('')}</span>`;
  let A = null; // 관리 화면 상태
  function openAdmin(tab) {
    if (!isAdmin()) return;
    if (A && A.d && A.d.open) { aTab(tab || A.tab); return; }
    const d = dlg('jauth-adm', `<div class="ja-adm"><div class="ja-ah"><h2>관리</h2><nav class="ja-tabs" aria-label="관리 메뉴">
      <button type="button" data-at="pend"><span class="t">가입 대기</span><em hidden></em></button><button type="button" data-at="mx"><span class="t">권한 표</span></button><button type="button" data-at="ppl"><span class="t">사람별</span></button><button type="button" data-at="scope"><span class="t">기록 범위</span></button><button type="button" data-at="fc"><span class="t">부대</span></button><button type="button" data-at="info"><span class="t">안내</span></button></nav>
      <button type="button" class="ja-x" aria-label="닫기"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" style="display:block"><path d="M2 2L10 10M10 2L2 10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div><div class="ja-ab"></div></div>`);
    A = { d, tab: 'pend', body: d.querySelector('.ja-ab'), roles: null, sel: null };
    d.querySelector('.ja-x').addEventListener('click', () => d.close());
    d.querySelectorAll('[data-at]').forEach(b => b.addEventListener('click', () => aTab(b.dataset.at)));
    d.addEventListener('close', () => { A = null; });
    aTab(tab || 'pend');
    pendCount();
  }
  async function pendCount() { try { const r = await api('GET', '/api/admin/pending'); const em = A && A.d.querySelector('[data-at=pend] em'); if (em) { em.hidden = !r.users.length; em.textContent = r.users.length; } return r; } catch (e) { return null; } }
  function aTab(t) {
    if (!A) return; A.tab = t;
    A.d.querySelectorAll('[data-at]').forEach(b => b.classList.toggle('on', b.dataset.at === t));
    clearTimeout(A.lt); A.lt = setTimeout(() => { if (A && A.tab === t && A.body.dataset.tab !== t) { A.body.innerHTML = '<div class="ja-empty">불러오는 중이에요…</div>'; A.body.scrollTop = 0; } }, 300); A.body.dataset.tab = '';
    ({ pend: aPend, mx: aMx, ppl: aPpl, scope: aScope, fc: aFc, info: aInfo })[t]().then(() => { if (A && A.tab === t) { clearTimeout(A.lt); A.body.dataset.tab = t; } }, e => { throw e; }).catch(e => { if (A && A.tab === t) A.body.innerHTML = `<div class="ja-sec"><div class="ja-empty">${esc(e.message)}</div></div>`; });
  }
  const loadRoles = async force => { if (!A.roles || force) A.roles = await api('GET', '/api/admin/roles'); return A.roles; };
  const meOwner = () => !!(st.me && st.me.user && st.me.user.owner);
  /* 2. 가입 대기 */
  async function aPend() {
    const r = await pendCount(); if (!r) throw new Error('목록을 못 불러왔어요');
    const W = canAdminWrite();
    const G = (await loadRoles()).groups || [];
    A.body.innerHTML = `<section class="ja-sec"><h3>가입 대기</h3><p class="ja-sub">수락하면 수호자(공략 · 장터)가 돼요. 공대 사람이면 공대마다 공대원 · 공대장을 같이 골라 주세요. 거절하면 신청이 지워지고, 같은 닉네임으로 다시 신청할 수 있어요.</p>
      ${r.users.length ? `<div class="ja-scroll"><table class="ja-t"><thead><tr><th>신청</th><th>닉네임 @ 서버</th><th>메모</th><th>공대</th><th></th></tr></thead><tbody>${r.users.map(u => `<tr data-id="${u.id}"><td>${fmtT(u.created_at)}</td><td><b>${esc(u.nick)}</b> @ ${esc(u.server)}</td><td class="ja-sub" style="margin:0">${esc(u.memo || '-')}</td>
        <td>${G.length ? `<div class="ja-sqp">${G.map(g => `<label><span>${esc(g.name)}</span><select data-g="${esc(g.id)}" aria-label="${esc(g.name)} 역할"${W ? '' : ' disabled'}>${SQ3.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>`).join('')}</div>` : '<span class="ja-sub" style="margin:0">공대가 아직 없어요</span>'}</td>
        <td class="r"><button type="button" class="ja-btn sm ok" data-ok${W ? '' : ' disabled'}>수락</button><button type="button" class="ja-btn sm no" data-no${W ? '' : ' disabled'}>거절</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="ja-empty">대기 중인 신청이 없어요</div>'}</section>`;
    A.body.querySelectorAll('tr[data-id]').forEach(tr => {
      const id = +tr.dataset.id, nm = tr.querySelector('b').textContent;
      tr.querySelector('[data-ok]').addEventListener('click', async () => { const squads = {}; tr.querySelectorAll('select[data-g]').forEach(x => { if (x.value) squads[x.dataset.g] = x.value; }); const n = Object.keys(squads).length; try { await api('POST', '/api/admin/approve', { id, squads }); toast(`${nm} 님을 수호자로 수락했어요${n ? ` · 공대 ${n}곳` : ''}`); aTab('pend'); } catch (e) { toast(e.message); } });
      tr.querySelector('[data-no]').addEventListener('click', async () => { if (!await ask(`${nm} 님의 신청을 거절할까요?`, '거절')) return; try { await api('POST', '/api/admin/reject', { id }); toast('거절했어요'); aTab('pend'); } catch (e) { toast(e.message); } });
    });
  }
  /* 권한 표 공통: 줄 깊이 · 아래 칸 */
  function treeOf(P) {
    const by = {}; P.forEach(p => { by[p.k] = p; });
    const depth = p => p.g ? 0 : by[p.p] && by[p.p].g ? 1 : 2;
    const desc = k => { const out = []; P.forEach(p => { if (p.g) return; let x = p; while (x && x.p) { if (x.p === k) { out.push(p.k); break; } x = by[x.p]; } }); return out; };
    return { depth, desc };
  }
  const cellVal = (k, desc, get) => { const ks = [k].concat(desc(k)).filter(x => get(x) != null); const vs = [...new Set(ks.map(get))]; return vs.length === 1 ? vs[0] : 'mix'; };
  /* 3. 권한 표 (역할 기본값) */
  // 우리 부대만 보는 묶음(연말 앨범): 서버가 fc_only 로 알려 줌 → 그 줄은 「우연 부대원」 열만 · 다른 줄은 그 열을 비움
  const fcRow = (R, p) => (R.fc_only || []).includes(p.g ? p.k : p.p);
  async function aMx() {
    const R = await loadRoles(true), T = treeOf(R.perms), W = canAdminWrite();
    let M = JSON.parse(JSON.stringify(R.matrix));
    const draw = () => {
      const dirty = R.roles.reduce((n, r) => n + Object.keys(M[r]).filter(k => M[r][k] !== R.matrix[r][k]).length, 0);
      A.body.innerHTML = `<section class="ja-sec"><h3>권한 표 · 역할 기본값</h3><p class="ja-sub">모두 수호자 열을 받고, 공대원 · 공대장인 공대가 하나라도 있으면 그 열이 더해져요(가장 넓은 값). 큰 메뉴를 바꾸면 아래 탭이 같이 바뀌고, 탭 하나만 다르게 둘 수도 있어요. 사람마다 따로 바꾸는 건 「사람별」에서 해요.${R.fc_role ? ' <b>연말 앨범은 우연 부대원만</b> 볼 수 있고, 부대원은 「부대」 탭에서 넣어요.' : ''} 공격대에 전투 담기는 주인만 할 수 있어요.</p>
        <div class="ja-legend"><span><i style="background:#ece9f5"></i>숨김 — 메뉴 자체가 안 보여요</span><span><i style="background:#dff4ea"></i>보기</span><span><i style="background:#e5ddff"></i>쓰기 — 글쓰기·담기·수정</span><span><i style="border:1px dashed #b8b2cc"></i>섞임 (아래 탭이 서로 달라요)</span></div>
        <div class="ja-scroll"><table class="ja-t ja-mx"><thead><tr><th>메뉴 · 탭</th>${R.roles.map(r => `<th class="c">${esc(R.role_ko[r])}</th>`).join('')}</tr></thead><tbody>
        ${R.perms.map(p => { const dp = T.depth(p); return `<tr class="${p.g ? 'g' : ''}"><td class="n${dp}">${esc(p.t)}</td>${R.roles.map(r => `<td class="c">${R.fc_role && fcRow(R, p) !== (r === R.fc_role) ? '<span class="ja-no" title="이 칸은 쓰지 않아요">–</span>' : tri(cellVal(p.k, T.desc, x => M[r][x]), `data-k="${p.k}" data-r="${r}"`, '', !W)}</td>`).join('')}</tr>`; }).join('')}
        </tbody></table></div>
        <div class="ja-bar"><button type="button" class="ja-btn pri" data-save${dirty && W ? '' : ' disabled'}>저장</button><button type="button" class="ja-btn" data-def${W ? '' : ' disabled'}>처음 기본값으로</button><span class="st">${!W ? '보기 권한이라 바꿀 수 없어요' : dirty ? `저장 안 한 칸 ${dirty}개` : '저장된 그대로예요'}</span></div></section>`;
      A.body.querySelectorAll('.ja-tri button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k, r = b.dataset.r; [k].concat(T.desc(k)).forEach(x => { if (x in M[r]) M[r][x] = b.dataset.v; }); const y = A.body.scrollTop; draw(); A.body.scrollTop = y; }));
      const sv = A.body.querySelector('[data-save]');
      sv.addEventListener('click', async () => { sv.disabled = true; try { const r = await api('PUT', '/api/admin/roles', { matrix: M }); R.matrix = r.matrix; M = JSON.parse(JSON.stringify(r.matrix)); toast('권한 표를 저장했어요 · 다음 접속부터 반영돼요'); const y = A.body.scrollTop; draw(); A.body.scrollTop = y; } catch (e) { toast(e.message); sv.disabled = false; } });
      A.body.querySelector('[data-def]').addEventListener('click', () => { M = JSON.parse(JSON.stringify(R.defaults)); const y = A.body.scrollTop; draw(); A.body.scrollTop = y; });
    };
    draw();
  }
  /* 4. 사람별 */
  async function aPpl() {
    const [R, U] = await Promise.all([loadRoles(), api('GET', '/api/admin/users')]);
    const users = U.users; if (!A.sel || !users.some(u => u.id === A.sel)) A.sel = (users.find(u => !u.owner) || users[0] || {}).id;
    const pre = A.sel ? await api('GET', '/api/admin/user?id=' + A.sel).catch(() => null) : null; if (!A || A.tab !== 'ppl') return;
    clearTimeout(A.lt); A.body.dataset.tab = 'ppl'; A.body.scrollTop = 0;
    A.body.innerHTML = `<div class="ja-people"><section class="ja-sec"><h3>사람</h3><p class="ja-sub">눌러서 그 사람만의 권한을 봐요.</p><div class="ja-scroll"><table class="ja-t ja-plist"><thead><tr><th>사람</th><th>역할</th></tr></thead><tbody>
      ${users.map(u => `<tr data-id="${u.id}" class="${u.id === A.sel ? 'on' : ''}" tabindex="0"><td><div class="ja-pn"><b>${esc(u.nick)}</b><small>@ ${esc(u.server)}${u.raid_name ? ` · 공대 안 이름 ${esc(u.raid_name)}` : ''}</small></div></td><td><div class="ja-pr">${roleChip(u)}${u.overrides ? `<span class="ja-chip o">개별 ${u.overrides}</span>` : ''}${u.status === 'suspended' ? '<span class="ja-chip r">정지</span>' : ''}</div></td></tr>`).join('')}
      </tbody></table></div></section><section class="ja-sec ja-pd">${A.sel ? '' : '<div class="ja-empty">사람을 골라 주세요</div>'}</section></div>`;
    A.body.querySelectorAll('.ja-plist tr[data-id]').forEach(tr => { const go = () => { A.sel = +tr.dataset.id; A.body.querySelectorAll('.ja-plist tr').forEach(x => x.classList.toggle('on', x === tr)); person(R); if (innerWidth < 760) A.body.querySelector('.ja-pd').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; tr.addEventListener('click', go); tr.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); });
    if (A.sel) person(R, pre);
  }
  async function person(R, pre) {
    const box = A.body.querySelector('.ja-pd'), id = A.sel; if (!box) return;
    const r = pre || await api('GET', '/api/admin/user?id=' + id); if (!A || A.sel !== id) return;
    const u = r.user, T = treeOf(R.perms), base = r.base || {}, W = canAdminWrite() && !(u.owner && !meOwner()), self = u.id === st.me.user.id, G = R.groups || [];
    let ov = Object.assign({}, r.overrides);
    if (window.JamLater) window.JamLater.need();
    let RN = []; try { RN = ((window.JamLive && window.JamLive.members && window.JamLive.members()) || []).filter(n => typeof n === 'string' && n).slice(0, 80); } catch (e) { RN = []; } // 고르기 쉽게: 이 브라우저가 아는 공대원 이름
    const out = p => !u.owner && r.fc === false && fcRow(R, p); // 우연 부대원이 아니면 앨범 줄은 늘 숨김
    const val = k => u.owner ? 'w' : (ov[k] || base[k]);
    const draw = (tmp) => {
      box.innerHTML = `<div class="ja-user"><span class="ja-av" aria-hidden="true">${esc(u.nick.slice(0, 1))}</span><div><b>${esc(u.nick)}</b> @ ${esc(u.server)} ${roleChip(u)}${u.status === 'suspended' ? ' <span class="ja-chip r">정지</span>' : ''}<div class="ja-sub" style="margin:3px 0 0">마지막 접속 ${u.last_login ? fmtD(u.last_login) : '아직 없어요'} · 가입 ${fmtD(u.created_at)}${u.memo ? ' · ' + esc(u.memo) : ''}</div></div></div>
        ${u.owner ? '<p class="ja-sub">주인 계정은 모든 칸이 「쓰기」이고, 모든 공대를 볼 수 있어요.</p>' : `<div class="ja-sqs"><h4>공대 <small>공대마다 따로 · 누르면 바로 저장돼요 · 공대원은 내 점수만, 공대장은 그 공대 전원의 점수를 봐요</small></h4>
          ${G.length ? `<div class="ja-sql">${G.map(g => `<div class="ja-sqr"><b>${esc(g.name)}</b>${tri3(g.id, (u.squads || {})[g.id], !W)}</div>`).join('')}</div>` : '<p class="ja-sub" style="margin:0">공대가 아직 없어요. 주인이 회초리 › 공격대에서 공대를 만들면 여기에 나와요.</p>'}</div>
        <div class="ja-sqs ja-rn"><h4>공대 안 이름 <small>전투 기록 속 캐릭터 이름이에요. 닉네임과 다를 때만 적어 주세요 · 비워 두면 닉네임(${esc(u.nick)})으로 「내 점수」를 찾아요</small></h4>
          <div class="ja-rnr"><input type="text" class="ja-rni" maxlength="30" autocomplete="off" spellcheck="false" aria-label="공대 안 이름" placeholder="${esc(u.nick)}" value="${esc(u.raid_name || '')}"${RN.length ? ' list="ja-rnl"' : ''}${W ? '' : ' disabled'}>${RN.length ? `<datalist id="ja-rnl">${RN.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>` : ''}<button type="button" class="ja-btn sm pri" data-rn${W ? '' : ' disabled'}>저장</button></div></div>
        <p class="ja-sub">주황 테두리 = 역할 기본값과 다르게 바꾼 칸 · 누르면 바로 저장돼요</p>`}
        <div class="ja-scroll"><table class="ja-t ja-mx"><thead><tr><th>탭</th><th class="c">이 사람</th><th class="c">역할 기본</th></tr></thead><tbody>
        ${R.perms.map(p => { const dp = T.depth(p), v = cellVal(p.k, T.desc, val), bv = cellVal(p.k, T.desc, x => base[x]); const diff = !u.owner && [p.k].concat(T.desc(p.k)).some(x => ov[x] && ov[x] !== base[x]);
          if (out(p)) return `<tr class="${p.g ? 'g' : ''}"><td class="n${dp}">${esc(p.t)}</td><td class="c">${tri('h', `data-k="${p.k}"`, '', true)}</td><td class="c ja-sub ja-nw" style="margin:0">우연 부대원만</td></tr>`;
          return `<tr class="${p.g ? 'g' : ''}"><td class="n${dp}">${esc(p.t)}</td><td class="c">${tri(v, `data-k="${p.k}"`, diff ? 'ovr' : '', !W || u.owner)}</td><td class="c ja-sub" style="margin:0">${bv === 'mix' ? '섞임' : { h: '숨김', v: '보기', w: '쓰기' }[bv] || '-'}</td></tr>`; }).join('')}
        </tbody></table></div>
        ${u.owner ? '' : `<div class="ja-bar"><button type="button" class="ja-btn sm" data-reset${W && Object.keys(ov).length ? '' : ' disabled'}>역할 기본값으로 되돌리기</button><button type="button" class="ja-btn sm no" data-susp${W && !self ? '' : ' disabled'}>${u.status === 'suspended' ? '정지 풀기' : '계정 정지'}</button><button type="button" class="ja-btn sm" data-pw${W && !self ? '' : ' disabled'}>비밀번호 초기화</button><button type="button" class="ja-btn sm no ja-del" data-del${W && !self ? '' : ' disabled'}>계정 완전 삭제</button></div>`}
        ${tmp ? `<div class="ja-tmp">임시 비밀번호: <code>${esc(tmp)}</code><button type="button" class="ja-btn sm" data-copy>복사</button><br>지금 한 번만 보여요. 본인에게 전해 주세요 · 로그인하면 새 비밀번호를 정하게 돼요.</div>` : ''}`;
      const save = async () => { try { const x = await api('PUT', '/api/admin/overrides', { id, overrides: ov }); ov = x.overrides; toast('저장했어요'); } catch (e) { toast(e.message); } draw(); refreshList(); };
      box.querySelectorAll('.ja-tri button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k, v = b.dataset.v; [k].concat(T.desc(k)).forEach(x => { if (!(x in base)) return; if (v === base[x]) delete ov[x]; else ov[x] = v; }); draw(); save(); }));
      const rs = box.querySelector('[data-reset]'); if (rs) rs.addEventListener('click', async () => { if (!await ask(`${u.nick} 님의 개별 권한을 지우고 역할 기본값으로 되돌릴까요?`, '되돌리기')) return; ov = {}; save(); });
      const sp = box.querySelector('[data-susp]'); if (sp) sp.addEventListener('click', async () => { const on = u.status !== 'suspended'; if (on && !await ask(`${u.nick} 님의 계정을 정지할까요?\n바로 로그아웃되고 다시 로그인할 수 없어요.`, '정지')) return; try { const x = await api('POST', '/api/admin/suspend', { id, suspended: on }); u.status = x.status; toast(on ? '정지했어요' : '정지를 풀었어요'); draw(); refreshList(); } catch (e) { toast(e.message); } });
      const dl = box.querySelector('[data-del]'); if (dl) dl.addEventListener('click', async () => {
        if (!await ask(`${u.nick} 님의 계정을 완전히 지울까요?\n가입 정보 · 권한 · 장터 설정이 모두 사라지고 되돌릴 수 없어요.\n(공격대 전투 기록은 그대로 남아요)`, '다음')) return;
        const typed = prompt(`확인을 위해 닉네임을 그대로 적어 주세요: ${u.nick}`); if (typed == null) return;
        if (typed.trim() !== u.nick) { toast('닉네임이 맞지 않아 지우지 않았어요'); return; }
        try { await api('POST', '/api/admin/delete', { id, confirm: u.nick }); toast(`${u.nick} 님 계정을 지웠어요`); A.sel = null; aTab('ppl'); } catch (e) { toast(e.message); }
      });
      const pw = box.querySelector('[data-pw]'); if (pw) pw.addEventListener('click', async () => { if (!await ask(`${u.nick} 님의 비밀번호를 초기화할까요?\n임시 비밀번호를 한 번만 보여 드려요.`, '초기화')) return; try { const x = await api('POST', '/api/admin/reset-password', { id }); draw(x.temp); } catch (e) { toast(e.message); } });
      const cp = box.querySelector('[data-copy]'); if (cp) cp.addEventListener('click', () => { try { navigator.clipboard.writeText(box.querySelector('.ja-tmp code').textContent); toast('복사했어요'); } catch (e) {} });
      const rb = box.querySelector('[data-rn]'), ri = box.querySelector('.ja-rni');
      if (rb && ri) { const go = async () => { const name = ri.value.trim().replace(/\s+/g, ' '); if (name === (u.raid_name || '')) { toast('바뀐 게 없어요'); return; } rb.disabled = true;
          try { const x = await api('POST', '/api/admin/raid-name', { id, name }); u.raid_name = x.raid_name || ''; ri.value = u.raid_name; toast(u.raid_name ? `공대 안 이름을 「${u.raid_name}」(으)로 이었어요 · 그분이 다음에 열 때 반영돼요` : '공대 안 이름을 비웠어요 · 닉네임으로 찾아요'); if (self) refresh(true); }
          catch (e) { toast(e.status === 404 ? '계정 서버가 예전 버전이에요 · 서버 코드를 먼저 바꿔 주세요' : e.message); }
          rb.disabled = false; };
        rb.addEventListener('click', go); ri.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }); }
      box.querySelectorAll('.ja-tri3 button').forEach(b => b.addEventListener('click', async () => { const sq = Object.assign({}, u.squads || {}), g = b.dataset.g; if (b.dataset.sv) sq[g] = b.dataset.sv; else delete sq[g]; if ((u.squads || {})[g] === sq[g]) return;
        try { await api('POST', '/api/admin/squads', { id, squads: sq }); const gn = (G.find(x => x.id === g) || {}).name || g; toast(b.dataset.sv ? `${gn} · ${SQ_KO[b.dataset.sv]}(으)로 정했어요` : `${gn}에서 뺐어요`); const y = A.body.scrollTop; await person(R); A.body.scrollTop = y; refreshList(); } catch (e) { toast(e.message); } }));
    };
    const refreshList = async () => { try { const U = await api('GET', '/api/admin/users'), x = U.users.find(z => z.id === id), tr = A && A.body.querySelector(`.ja-plist tr[data-id="${id}"] td:last-child`); if (x && tr) tr.innerHTML = `${roleChip(x)}${x.overrides ? ` <span class="ja-chip o">개별 ${x.overrides}</span>` : ''}${x.status === 'suspended' ? ' <span class="ja-chip r">정지</span>' : ''}`; } catch (e) {} };
    draw();
  }
  /* 5. 기록 범위 */
  async function aScope() {
    const R = await loadRoles(true), W = canAdminWrite();
    const S = JSON.parse(JSON.stringify(R.scopes));
    A.body.innerHTML = `<section class="ja-sec"><h3>기록 범위</h3><p class="ja-sub">공대마다 그 사람의 역할(공대원 · 공대장)에 따라 「누구의 점수 · 과외」를 보는지 정해요. 수호자는 회초리를 볼 수 없어서 기록 범위가 없어요.</p>
      <div class="ja-scroll"><table class="ja-t"><thead><tr><th>공대 역할</th>${R.scope_defs.map(s => `<th>${esc(s.t)}</th>`).join('')}</tr></thead><tbody>
      ${(R.scope_roles || []).map(r => `<tr><td><b>${esc(R.role_ko[r])}</b></td>${R.scope_defs.map(s => `<td><select data-r="${r}" data-s="${s.k}" aria-label="${esc(R.role_ko[r] + ' ' + s.t)}" style="width:160px"${W ? '' : ' disabled'}>${s.o.map(([v, t]) => `<option value="${v}"${S[r][s.k] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
      <div class="ja-bar"><button type="button" class="ja-btn pri" data-save${W ? '' : ' disabled'}>저장</button><span class="st">주인 계정은 늘 「공대원 전부」예요</span></div></section>
      <section class="ja-sec"><h3>「내 점수만」이 적용되는 곳</h3><ul class="ja-pts"><li>「나」는 계정 닉네임(게임 캐릭터 이름)과 같은 이름의 파티원이에요. 닉네임이 전투 기록 속 이름과 다르면 「사람별 › 공대 안 이름」에 적어 주세요.</li><li>전투 리포트 파티 점수 · 개인 코칭 · 1:1 과외(단기속성반 · 장기집중반) · 파티 피드백(이름 아래 평균 점수 · 칭찬스티커 점수) · 트라이 비교(파티원 점수표) · 대시보드 · 공대 발전노트 · 피드백 공유 페이지에서 다른 사람의 개인 점수를 숨겨요.</li><li>파티 평균 점수와 어워드는 그대로 보여요.</li></ul></section>`;
    A.body.querySelectorAll('select[data-r]').forEach(s => s.addEventListener('change', () => { S[s.dataset.r][s.dataset.s] = s.value; }));
    const sv = A.body.querySelector('[data-save]');
    sv.addEventListener('click', async () => { sv.disabled = true; try { const x = await api('PUT', '/api/admin/roles', { scopes: S }); R.scopes = x.scopes; toast('기록 범위를 저장했어요'); } catch (e) { toast(e.message); } sv.disabled = false; });
  }
  // 장터 「우리 부대」: 부대 만들기 · 이름 · 부대원 고르기 (한 사람은 한 부대만)
  async function aFc() {
    const W = canAdminWrite();
    const [X, U] = await Promise.all([api('GET', '/api/admin/fcs'), api('GET', '/api/admin/users')]);
    const F = JSON.parse(JSON.stringify(X.fcs || [])), users = (U.users || []).filter(u => u.status === 'active');
    const fcOf = id => { const f = F.find(x => x.members.includes(id)); return f ? f.id : ''; };
    const home = () => F.find(f => f.name.replace(/[^0-9a-z가-힣]/gi, '') === '우연') || F.find(f => f.name.includes('우연')) || null; // 서버(homeFc)와 같은 규칙
    const draw = () => {
      A.body.innerHTML = `<section class="ja-sec"><h3>우리 부대</h3><p class="ja-sub">같은 부대로 묶인 사람끼리 장터에서 「누가 무엇을 팔고 있는지」 서로 보여요. 각자 설정에서 집사 이름만 적으면 매물은 자동으로 찾아요.<br><b>연말 앨범</b>은 이름에 「우연」이 든 부대의 부대원만 볼 수 있어요.${home() ? '' : ' 지금은 그런 부대가 없어서 주인만 보여요.'}</p>
        <div class="ja-fcs">${F.map((f, i) => `<div class="ja-fcr"><span class="ja-fci" aria-hidden="true">🏠</span><input type="text" class="ja-fcin" data-fn="${i}" maxlength="24" autocomplete="off" spellcheck="false" aria-label="부대 이름" value="${esc(f.name)}"${W ? '' : ' disabled'}>${home() === f ? '<span class="ja-fca2">🎄 연말 앨범</span>' : ''}<span class="ja-fcn">${f.members.length}명</span>${W ? `<button type="button" class="ja-fcd" data-fd="${i}" aria-label="${esc(f.name)} 부대 지우기">지우기</button>` : ''}</div>`).join('') || '<div class="ja-empty">아직 부대가 없어요</div>'}
        ${W ? '<button type="button" class="ja-fca" data-fa>+ 부대 만들기</button>' : ''}</div></section>
        <section class="ja-sec"><h3>부대원</h3><div class="ja-scroll"><table class="ja-t"><thead><tr><th>닉네임</th><th>서버</th><th>부대</th></tr></thead><tbody>
        ${users.map(u => `<tr><td><b class="ja-nw">${esc(u.nick)}</b></td><td class="ja-nw">${esc(u.server || '')}</td><td><select data-fu="${u.id}" aria-label="${esc(u.nick)} 부대" style="width:160px"${W && F.length ? '' : ' disabled'}><option value="">없음</option>${F.map(f => `<option value="${esc(f.id)}"${fcOf(u.id) === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></td></tr>`).join('')}
        </tbody></table></div>
        <div class="ja-bar"><button type="button" class="ja-btn pri" data-fs${W ? '' : ' disabled'}>저장</button><span class="st">한 사람은 한 부대에만 들어가요</span></div></section>`;
      A.body.querySelectorAll('[data-fn]').forEach(el => el.addEventListener('input', () => { F[+el.dataset.fn].name = el.value; }));
      A.body.querySelectorAll('[data-fd]').forEach(el => el.addEventListener('click', async () => { const f = F[+el.dataset.fd]; if (f.members.length && !await ask(`「${f.name}」 부대를 지울까요?\n부대원 ${f.members.length}명은 부대 없음이 돼요.`, '지우기')) return; F.splice(+el.dataset.fd, 1); draw(); }));
      const fa = A.body.querySelector('[data-fa]'); if (fa) fa.addEventListener('click', () => { if (F.length >= 20) return toast('부대는 20개까지예요'); let id; do id = 'fc' + Math.random().toString(36).slice(2, 8); while (F.some(f => f.id === id)); F.push({ id, name: '우리 부대', members: [] }); draw(); });
      A.body.querySelectorAll('[data-fu]').forEach(el => el.addEventListener('change', () => { const id = +el.dataset.fu; F.forEach(f => { f.members = f.members.filter(m => m !== id); }); const f = F.find(x => x.id === el.value); if (f) f.members.push(id); A.body.querySelectorAll('.ja-fcn').forEach((n, i) => { n.textContent = F[i].members.length + '명'; }); }));
      const sv = A.body.querySelector('[data-fs]');
      sv.addEventListener('click', async () => { sv.disabled = true; try { const r = await api('PUT', '/api/admin/fcs', { fcs: F }); F.splice(0, F.length, ...r.fcs); toast('부대를 저장했어요'); draw(); } catch (e) { toast(e.message); sv.disabled = false; } });
    };
    draw();
  }
  async function aInfo() {
    const ga = window.JamAdmin, own = meOwner(), seed = !!(st.me && st.me.seed_ok), L = window.JamLive && window.JamLive.sq2;
    A.body.innerHTML = `<section class="ja-sec"><h3>알아 두세요</h3><ul class="ja-pts">
      <li>이 잠금은 「대문 잠금」이에요. 공략 파일(notes-*.js 등 정적 파일)은 주소를 아는 사람이면 받을 수 있어요.</li>
      <li>공격대 기록은 공대마다 다른 열쇠로 암호화해서 올라가요. 계정 서버는 그 사람이 속한 공대의 열쇠만 내려줘요. 다른 공대 기록은 목록도 내용도 풀 수 없어요.</li>
      <li>공대에서 빼면 그 사람이 다음에 사이트를 열 때 반영돼요. 이미 받아 간 열쇠까지 완전히 막으려면 SQUAD_SEED 를 바꾸고 기록을 다시 올려야 해요.</li>
      <li>공대원은 다른 사람의 개인 점수를 볼 수 없어요(파티 평균 · 어워드는 보여요). 다만 같은 공대의 전투 원본에는 파티원 행동이 들어 있어서, 개발자 도구를 쓰면 계산할 수는 있어요.</li>
      <li>공대 없음(공대를 안 고른) 기록은 사이트에 올리지 않아요. 주인만 관리자(GitHub) 연결로 봐요.</li>
      <li>비밀번호는 계정 서버에 PBKDF2 로 바꿔서만 저장돼요. 주인도 원래 비밀번호는 볼 수 없어요.</li></ul>
      ${ga ? `<div class="ja-bar">${ga.on ? '<span class="st">이 브라우저는 관리자(GitHub)에 연결돼 있어요</span>' : '<button type="button" class="ja-btn" data-gh>관리자(GitHub) 연결</button><span class="st">공격대에 담기 · 기록 옮기기 · 사진 저장에 필요해요</span>'}</div>` : ''}</section>
      ${own ? `<section class="ja-sec ja-mig"><h3>공대별 열쇠로 옮기기</h3><p class="ja-sub">예전 공용 열쇠로 올린 공격대 기록(목록 · 전투 · 공대 일지)을 공대마다 다른 열쇠로 다시 암호화해서 올리고, 예전 파일은 지워요. 중간에 끊겨도 다시 누르면 남은 것만 이어서 해요.</p>
        <ul class="ja-pts ja-mst"><li>공대 열쇠 비밀값(SQUAD_SEED): ${seed ? '<b style="color:var(--ok)">있어요</b>' : '<b style="color:var(--no)">없어요</b> — Cloudflare 대시보드에서 먼저 넣어 주세요 (worker/README.md)'}</li>
        <li>관리자(GitHub) 연결: ${ga && ga.on ? '<b style="color:var(--ok)">연결돼 있어요</b>' : '<b style="color:var(--no)">연결이 필요해요</b>'}</li><li class="ja-mold">예전 파일 확인 중이에요…</li></ul>
        <div class="ja-bar"><button type="button" class="ja-btn pri" data-mig${seed && ga && ga.on && L ? '' : ' disabled'}>옮기기 시작</button><span class="st ja-mpg" aria-live="polite"></span></div></section>` : ''}`;
    const gh = A.body.querySelector('[data-gh]'); if (gh) gh.addEventListener('click', () => { A.d.close(); ga.login(); });
    const mb = A.body.querySelector('[data-mig]'); if (!mb) return;
    const old = A.body.querySelector('.ja-mold'), pg = A.body.querySelector('.ja-mpg');
    if (L && L.status) L.status().then(x => { if (old.isConnected) old.innerHTML = x.legacy ? `예전 공용 열쇠 파일: <b>${x.legacy}개</b> 남아 있어요` : '예전 공용 열쇠 파일: <b style="color:var(--ok)">없어요</b> (다 옮겼어요)'; }).catch(e => { if (old.isConnected) old.textContent = '예전 파일을 확인하지 못했어요 · ' + e.message; });
    else old.textContent = '공격대 모듈을 불러오지 못했어요';
    mb.addEventListener('click', async () => {
      if (!await ask('예전 공격대 기록을 공대별 열쇠로 옮길까요?\n끝나면 예전 공용 열쇠 파일은 사이트에서 지워요.', '옮기기')) return;
      mb.disabled = true; pg.textContent = '준비하는 중이에요…';
      try { const r = await L.migrate(m => { if (pg.isConnected) pg.textContent = m; }); pg.textContent = `다 옮겼어요 · 공대 ${r.groups}곳 · 전투 ${r.fights}개 · 일지 사진 ${r.photos}장 · 지운 예전 파일 ${r.removed}개`; toast('공대별 열쇠로 옮겼어요 · 사이트 반영까지 1~2분'); }
      catch (e) { pg.textContent = '멈췄어요 · ' + e.message + ' · 다시 누르면 남은 것부터 이어서 해요'; }
      mb.disabled = false;
      if (L.status) L.status().then(x => { if (old.isConnected) old.innerHTML = x.legacy ? `예전 공용 열쇠 파일: <b>${x.legacy}개</b> 남아 있어요` : '예전 공용 열쇠 파일: <b style="color:var(--ok)">없어요</b> (다 옮겼어요)'; }).catch(() => {});
    });
  }

  /* ---------- 시작 ---------- */
  window.JamAuth = { credits: () => { if (isAdmin() && window.JamAdmin && window.JamAdmin.on) openCredits(); },
    active: true, need, needHtml, noGo: () => { if (ready()) return false; toast(pend() ? '가입 수락을 기다리는 중이에요' : NEED_FN); return true; }, get guest() { return !ready(); }, get ready() { return ready(); }, get user() { return ready() ? Object.assign({}, st.me.user) : null; },
    can, scope, fixTab, fixFight, isAdmin, openAdmin: t => openAdmin(t), logout, refresh: () => refresh(true), apply: () => apply(document.documentElement),
    // 공대 · 점수 (화면 코드는 점수를 그리기 전에 꼭 seeScore 로 확인)
    seeScore, seeAll, myName, isMe, isOwner, roleIn, noSquad, squads: () => Object.assign({}, mySquads()),
    groups: () => ((ready() && st.me.groups) || []).slice(), setCtx: g => { ctxG = g || null; }, ctx: () => ctxG,
    squadKeys, legacyKey, syncGroups, seedOk: () => !!(ready() && st.me.seed_ok),
    // 연말 앨범 (못 보는 칸은 서버가 안 보냄 · 권한 album.*)
    album: (m, p, d) => api(m, '/api/album' + p, d),
    // 장터 「우리 부대」
    fcGet: () => api('GET', '/api/fc'), fcSave: d => api('PUT', '/api/fc/me', d),
    // 업적 체크 (본인 것만 · 권한 ach.sync)
    achGet: () => api('GET', '/api/ach'), achSave: d => api('PUT', '/api/ach', d),
    // 도감 체크 (본인 것만 · 권한 gath.sync)
    gathGet: () => api('GET', '/api/gath'), gathSave: d => api('PUT', '/api/gath', d),
    // 제작 도우미 리스트 (본인 것만 · 권한 gath.craftsync)
    dyeGet: () => api('GET', '/api/dye'), dyeSave: d => api('PUT', '/api/dye', d),
    phrGet: () => api('GET', '/api/phr'), phrSave: d => api('PUT', '/api/phr', d), // 내 상용구 (본인 것만)
    msqGet: () => api('GET', '/api/msq'), msqSave: d => api('PUT', '/api/msq', d), // 메인퀘스트 어디까지 했는지 (본인 것만)
    craftGet: () => api('GET', '/api/craftlist'), craftSave: d => api('PUT', '/api/craftlist', d),
    // 매크로 책 100칸 × 2 (본인 것만 · 권한 book.sync)
    macroGet: () => api('GET', '/api/macro'), macroSave: d => api('PUT', '/api/macro', d),
    // 수첩 체크: 제작수첩 · 수집 도감 · 카드첩 (본인 것만 · 권한 book.sync)
    bookGet: () => api('GET', '/api/book'), bookSave: d => api('PUT', '/api/book', d),
    // 퀘스트 진행 (본인 것만 · 권한 quest.sync)
    mobGet: () => api('GET', '/api/mob'), mobSave: d => api('PUT', '/api/mob', d),
    // 잠수함 (내 것 · 권한 sub.sync) / 부대 잠수함 4척 (같은 부대 한 벌 · 권한 sub.fc)
    subGet: () => api('GET', '/api/sub'), subSave: d => api('PUT', '/api/sub', d),
    liveMe: () => api('GET', '/api/live'), // 실시간 서버에 붙기 전: 나 · 우리 부대 · 권한
    fcsubGet: () => api('GET', '/api/fcsub'), fcsubSave: d => api('PUT', '/api/fcsub', d),
    questGet: () => api('GET', '/api/quest'), questSave: d => api('PUT', '/api/quest', d),
    // 특수필드 잡은 마물 (본인 것만 · 권한 field.sync)
    fieldGet: () => api('GET', '/api/field'), fieldSave: d => api('PUT', '/api/field', d),
    // 장비 (본인 것만 · 권한 gear.save)
    gearGet: () => api('GET', '/api/gear'), gearSave: d => api('PUT', '/api/gear', d)
  };
  function boot() {
    addCss();
    const m = ss(MSG);
    if (st.t && st.me && st.me.user && st.me.user.must_change) showForcePw();
    else if (!st.t && m) showLogin(m);
    else if (!ready() && /^#fb=/.test(location.hash)) need('공유받은 피드백을 보려면 로그인이 필요해요');
    else if (!ready() && location.hash === '#survey') need('이 페이지는 로그인한 부대원만 볼 수 있어요');
    watch(); acctInject();
    if (st.t) refresh(false);
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
