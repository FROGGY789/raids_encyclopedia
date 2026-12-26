/* review.js — 회초리(반성노트)
 *
 * 관리자 전용. 오른쪽 아래 "회초리" 버튼으로 엶.
 * 1) FFLogs API(v2)로 내 캐릭터의 최근 로그 → 전투 목록을 가져옴
 * 2) 전투 하나를 고르면 사망·실수(피해 증가 디버프)·나만 맞은 기술·업타임·순위를 뽑아서 "피드백 요약"을 만듦
 * 3) xivanalysis 결과는 그 전투 주소로 바로 열거나 창 안에서 봄 (xivanalysis 는 결과를 API로 주지 않음)
 * 4) 요약 + 내 메모를 저장소 gh-pages 의 reviews.json 에 저장
 *
 * FFLogs 로그인: fflogs.com/api/clients 에서 클라이언트를 만들고(Redirect URL = 이 사이트 주소)
 *  - Client ID 만 넣으면 PKCE 로그인(비밀 키 없이, 내 계정으로 → 비공개 로그도 됨)
 *  - Client Secret 까지 넣으면 그 키로 바로 토큰(공개 로그만). 키는 이 브라우저(localStorage)에만 저장
 */
(function () {
  'use strict';
  const A = () => window.JamAdmin || { on: false };
  const LS = 'jamkeon.review.cfg', TOK = 'jamkeon.review.tok', PK = 'jamkeon.review.pkce';
  const FILE = 'reviews.json';
  const FF = 'https://www.fflogs.com';
  const SERVERS = [['moogle', '모그리'], ['chocobo', '초코보'], ['carbuncle', '카벙클'], ['tonberry', '톤베리'], ['fenrir', '펜리르']];
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let cfg = lsGet(LS, { id: '', secret: '', name: '', server: 'moogle', region: 'KR' });
  const redirect = () => location.origin + location.pathname;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const JOB = { Paladin: '나이트', Warrior: '전사', DarkKnight: '암흑기사', Gunbreaker: '건브레이커', WhiteMage: '백마도사', Scholar: '학자', Astrologian: '점성술사', Sage: '현자', Monk: '몽크', Dragoon: '용기사', Ninja: '닌자', Samurai: '사무라이', Reaper: '리퍼', Viper: '바이퍼', Bard: '음유시인', Machinist: '기공사', Dancer: '무도가', BlackMage: '흑마도사', Summoner: '소환사', RedMage: '적마도사', Pictomancer: '픽토맨서', BlueMage: '청마도사' };
  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- FFLogs 인증 ---------- */
  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function startPkce() {
    const v = b64url(crypto.getRandomValues(new Uint8Array(48)));
    const ch = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
    lsSet(PK, { v, state });
    const q = new URLSearchParams({ client_id: cfg.id, code_challenge: ch, code_challenge_method: 'S256', state, redirect_uri: redirect(), response_type: 'code' });
    location.href = FF + '/oauth/authorize?' + q;
  }
  async function finishPkce(code, state) {
    const pk = lsGet(PK, null); lsSet(PK, null);
    if (!pk || pk.state !== state) throw new Error('로그인 확인값이 맞지 않음. 다시 시도');
    const r = await fetch(FF + '/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: cfg.id, code_verifier: pk.v, redirect_uri: redirect(), code }) });
    if (!r.ok) throw new Error('FFLogs 토큰 발급 실패 (' + r.status + ')');
    const j = await r.json();
    lsSet(TOK, { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000, user: 1 });
  }
  async function token() {
    const t = lsGet(TOK, null);
    if (t && t.exp > Date.now()) return t;
    if (cfg.id && cfg.secret) {
      const r = await fetch(FF + '/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + btoa(cfg.id + ':' + cfg.secret) }, body: 'grant_type=client_credentials' });
      if (!r.ok) throw new Error('FFLogs 키 확인 실패 (' + r.status + ')');
      const j = await r.json(); const nt = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000, user: 0 };
      lsSet(TOK, nt); return nt;
    }
    return null;
  }
  /* ---------- 전투 데이터 저장(IndexedDB) ----------
   * 전투 하나(fightIDs)를 대상으로 한 질의는 끝난 전투라 결과가 안 바뀜 → 이 브라우저에 저장해 두고 다시 쓰면 FFLogs 사용량 0 */
  let idb = null;
  const openDB = () => idb || (idb = new Promise(res => { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {} try { const q = indexedDB.open('jamkeon-fflogs', 1); q.onupgradeneeded = () => q.result.createObjectStore('q'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch (e) { res(null); } }));
  const store = async (mode, fn) => { const db = await openDB(); if (!db) return null; return new Promise(res => { try { const tx = db.transaction('q', mode), st = tx.objectStore('q'), rq = fn(st); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); } catch (e) { res(null); } }); };
  const cGet = k => store('readonly', st => st.get(k)), cPut = (k, v) => store('readwrite', st => st.put(v, k));
  window.JamFFCache = { count: () => store('readonly', st => st.count()), clear: () => store('readwrite', st => st.clear()),
    // 그 전투의 기본 데이터(파티·딜 표)가 저장돼 있나
    // 저장된 전투 기본 데이터로 목록 다시 만들기(목록도 못 받을 때)
    reports: async () => {
      const db = await openDB(); if (!db) return [];
      const rows = await new Promise(res => { try { const out = [], tx = db.transaction('q', 'readonly'), cur = tx.objectStore('q').openCursor(); cur.onsuccess = () => { const c = cur.result; if (!c) return res(out); if (String(c.key).includes('playerDetails')) out.push(c.value); c.continue(); }; cur.onerror = () => res(out); } catch (e) { res([]); } });
      const m = new Map();
      rows.forEach(d => { const r = d && d.reportData && d.reportData.report; if (!r || !r.fights) return; if (!m.has(r.code)) m.set(r.code, { code: r.code, title: r.title, startTime: r.startTime, zone: r.zone, fights: [] }); const x = m.get(r.code); r.fights.forEach(f => { if (!x.fights.some(y => y.id === f.id)) x.fights.push(Object.assign({ encounterID: f.encounterID != null ? f.encounterID : 1 }, f)); }); });
      return [...m.values()].sort((a, b) => b.startTime - a.startTime);
    },
    has: async (c, f) => { const keys = (await store('readonly', st => st.getAllKeys())) || []; const tag = `"c":"${c}","f":[${f}]`; return keys.some(k => String(k).includes('playerDetails') && String(k).includes(tag)); } };
  const cacheable = (q, v) => /fightIDs:\$f/.test(q) && v && v.c && !/rateLimitData|characterData|userData/.test(q);
  let apiHost = 'https://ko.fflogs.com';
  async function gql(query, variables) {
    const key = query.replace(/\s+/g, ' ') + '|' + JSON.stringify(variables || {});
    const ck = cacheable(query, variables) ? key : null;
    if (ck) { const hit = await cGet(ck); if (hit) return hit; }
    const live = !ck && !/rateLimitData/.test(query);
    try {
      const data = await gqlNet(query, variables);
      if (data) cPut(ck || 'live|' + key, data);
      return data;
    } catch (e) {
      // 목록처럼 매번 새로 받는 것도 마지막으로 받은 걸 저장해 둠 → 한도 초과·연결 끊김 때는 그걸 보여 줌
      if (live && e.message !== 'NEED_LOGIN') { const old = await cGet('live|' + key); if (old) { staleNote = true; return old; } }
      throw e;
    }
  }
  let staleNote = false;
  window.JamReviewGql = (q, v) => gql(q, v); // ACT 기록과 FFLogs 비교용
  async function gqlNet(query, variables) {
    const t = await token(); if (!t) throw new Error('NEED_LOGIN');
    // 한국어 이름(던전·보스·기술)을 받으려고 ko.fflogs.com 으로 물어봄. 안 되면 www 로
    const path = t.user ? '/api/v2/user' : '/api/v2/client', opt = { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t.t }, body: JSON.stringify({ query, variables }) };
    let r;
    if (apiHost !== FF) { try { r = await fetch(apiHost + path, opt); if (!r.ok && r.status !== 401) throw 0; } catch (e) { apiHost = FF; r = null; } }
    if (!r) r = await fetch(FF + path, opt);
    if (r.status === 401) { lsSet(TOK, null); throw new Error('NEED_LOGIN'); }
    let j = null; const txt = await r.text(); try { j = JSON.parse(txt); } catch (e) {}
    if (r.status === 429 || /rate|too many|limit/i.test((j && (j.error || j.message)) || '')) throw new Error('RATE');
    if (j && j.errors && j.errors.length) throw new Error(j.errors.map(e => e.message).join(' / '));
    if (!j || !j.data) {
      // 한국어 주소에서 이상한 응답이면 www 로 한 번 더
      if (apiHost !== FF) { apiHost = FF; return gqlNet(query, variables); }
      throw new Error(`FFLogs 응답 이상 (${r.status}) ${String((j && (j.error || j.message)) || txt).slice(0, 120)}`);
    }
    return j.data;
  }

  /* ---------- 데이터 ---------- */
  const Q_CHAR = `query($n:String,$s:String,$r:String,$p:Int){characterData{character(name:$n,serverSlug:$s,serverRegion:$r){id name recentReports(limit:40,page:$p){has_more_pages data{code title startTime zone{name} fights(killType:All){id name kill fightPercentage startTime endTime difficulty encounterID gameZone{id name}}}}}}}`;
  const Q_MINE = `query{userData{currentUser{id}}}`;
  const Q_UREP = `query($u:Int,$p:Int){reportData{reports(userID:$u,limit:40,page:$p){has_more_pages data{code title startTime zone{name} fights(killType:All){id name kill fightPercentage startTime endTime difficulty encounterID gameZone{id name}}}}}}`;
  const Q_REPORT = `query($c:String){reportData{report(code:$c){code title startTime zone{name} fights(killType:All){id name kill fightPercentage startTime endTime difficulty encounterID gameZone{id name}}}}}`;
  const entries = t => { const d = t && (t.data || t); return (d && (d.entries || d.auras || d.damageTaken)) || []; };

  /* ---------- 저장 ---------- */
  let notes = null;
  async function loadNotes() {
    if (notes) return notes;
    try { const t = await (A().get ? A().get(FILE) : A().read(FILE)); notes = t ? JSON.parse(t) : []; } catch (e) { notes = []; }
    return notes;
  }
  async function saveNote(n) {
    const list = await loadNotes(); const i = list.findIndex(x => x.id === n.id);
    if (i >= 0) list[i] = n; else list.unshift(n);
    await A().save(FILE, JSON.stringify(list, null, 1), '회초리 노트 저장', '회초리 노트 저장됨');
  }

  /* ---------- UI ---------- */
  const css = `
.rv-side{position:fixed;right:14px;top:84px;z-index:40;width:250px;max-height:calc(100vh - 150px);display:flex;flex-direction:column;border-radius:18px;background:color-mix(in srgb,var(--bg,#f6f5f8) 92%,transparent);border:1px solid var(--line,#dddbe2);box-shadow:0 12px 30px rgba(0,0,0,.12);backdrop-filter:blur(8px);font:13px/1.45 "Pretendard Variable",Pretendard,system-ui,sans-serif;color:var(--ink,#16151a)}
.rv-side .hd{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line,#dddbe2)}.rv-side .hd b{font-family:"Noto Serif KR",Georgia,serif;font-size:16px}.rv-side .hd span{font-size:11px;color:var(--sub,#6f6c78)}
.rv-side .fold{margin-left:auto;border:0;background:var(--card,#ececef);border-radius:8px;width:26px;height:26px;cursor:pointer;font:inherit;font-weight:900;color:inherit}
.rv-side.mini .bd{display:none}.rv-side.mini{width:auto}
.rv-side .bd{overflow:auto;padding:10px 12px 12px}.rv-side .hint{color:var(--sub,#6f6c78);margin:4px 0}
.rv-side .day{margin-top:10px}.rv-side .day>p{margin:0 0 6px;font-weight:800;font-size:13px}.rv-side .day>p span{font-weight:600;color:var(--sub,#6f6c78);font-size:11.5px;margin-left:4px}
.rv-side button.t{display:grid;grid-template-columns:auto 1fr auto;gap:6px;align-items:center;width:100%;text-align:left;margin-bottom:5px;padding:7px 10px;border-radius:10px;border:1px solid var(--line,#dddbe2);background:var(--card,#ececef);cursor:pointer;font:inherit;color:inherit}
.rv-side button.t:hover{border-color:var(--ink,#16151a)}.rv-side button.t b{font-size:12.5px}.rv-side button.t.kill b{color:#1f8a55}.rv-side button.t.wipe b{color:#c8103a}.rv-side button.t span{font-size:11.5px;color:var(--sub,#6f6c78)}
.rv-side button.t i{font-style:normal;font-weight:900;font-size:11px;color:#fff;border-radius:999px;padding:1px 7px;background:var(--c,#8a8796)}
.rv-side .g-S{--c:#7b4fd6}.rv-side .g-A{--c:#2e9e55}.rv-side .g-B{--c:#3f7fd6}.rv-side .g-C{--c:#e58a00}.rv-side .g-D{--c:#d6113f}
.rv-side .cmpall{width:100%;border:1px dashed var(--line,#dddbe2);background:transparent;border-radius:10px;padding:7px;cursor:pointer;font:inherit;font-weight:700;color:inherit}
@media(max-width:1100px){.rv-side{top:auto;bottom:60px;max-height:45vh}}
.rv-fab{position:fixed;right:150px;bottom:14px;z-index:50;font:600 12px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;padding:8px 12px;min-height:34px;border-radius:999px;border:1px solid var(--line,#dddbe2);background:color-mix(in srgb,var(--bg,#f6f5f8) 88%,transparent);color:var(--ink,#16151a);cursor:pointer;backdrop-filter:blur(6px)}
html.rv-on .rm-fab{right:220px}
dialog.rv{width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:var(--bg,#f6f5f8);color:var(--ink,#16151a);font:14px/1.5 "Pretendard Variable",Pretendard,system-ui,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.3)}
dialog.rv::backdrop{background:rgba(20,18,26,.45)}
dialog.rv.pg{animation:rvPg .5s cubic-bezier(.2,.8,.2,1) both}@keyframes rvPg{from{opacity:0;transform:translateY(14px)}}
dialog.rv.pg .rv-hd{padding-top:64px}
.rv-hd{transition:margin-top .38s cubic-bezier(.2,.8,.2,1),opacity .28s}
dialog.rv.hdh .rv-hd{margin-top:calc(-1 * var(--hdH,130px));opacity:0;pointer-events:none}
dialog.rv .jnav{transition:transform .38s cubic-bezier(.2,.8,.2,1),opacity .28s,width .34s cubic-bezier(.3,1.2,.4,1),height .22s,top .22s}
dialog.rv.hdh .jnav:not(.open){transform:translate(-50%,-150%);opacity:0;pointer-events:none}dialog.rv.hdh .jnav:not(.open)+.jnf{transform:translateY(-150%);opacity:0;pointer-events:none}
html.jh-on .rv-fab{display:none}
.rv-in{display:grid;grid-template-rows:auto 1fr;height:100%}
.rv-hd{display:flex;align-items:center;gap:12px;padding:14px clamp(16px,3vw,40px);border-bottom:1px solid var(--line,#dddbe2)}
.rv-hd h2{margin:0;font-size:19px;font-weight:900;letter-spacing:-.01em}
.rv-in>*{min-width:0}
.rv-hd .tabs button{white-space:nowrap;flex:none}
@media(max-width:600px){.rv-hd{flex-wrap:wrap;row-gap:10px}.rv-hd .tabs{order:3;flex:1 0 100%;min-width:0;overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none}.rv-hd .tabs::-webkit-scrollbar{display:none}}
.rv-hd .tabs{display:flex;gap:4px;margin-left:8px}
.rv button{font:inherit;border:0;border-radius:10px;padding:8.5px 12px 7.5px;font-weight:700;cursor:pointer;background:var(--card,#ececef);color:inherit}
.rv button.pri{background:var(--ink,#16151a);color:var(--bg,#f6f5f8)}
.rv button[aria-pressed=true]{background:var(--ink,#16151a);color:var(--bg,#f6f5f8)}
.rv button:disabled{opacity:.5;cursor:default}
.rv a{color:inherit;text-decoration:none}.rv .hint a{text-decoration:underline}
.rv .x{margin-left:auto;width:36px;height:36px;padding:0;font-size:18px}
.rv-bd{overflow:auto;scrollbar-gutter:stable;padding:20px clamp(16px,3vw,40px) 60px}
.rv-hd .rv-cr,.rv-hd .rv-sub{display:none}
/* 회초리 머리: 공략일지처럼 작은 유리 알약 → (마우스) 탭 유리 줄 → 「공격대」에 손 대면 공격대 세부 유리 판 */
dialog.rv.rvc .rv-in{position:relative}
dialog.rv.rvc .rv-hd{position:absolute;inset:0 0 auto 0;height:0;padding:0;border:0;background:none;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none;z-index:40;margin:0!important;opacity:1!important}
dialog.rv.rvc .rv-hd>h2{position:absolute;left:clamp(16px,3vw,40px);top:18px}
dialog.rv.rvc.pg .rv-hd>h2{display:none}
dialog.rv.rvc .rv-hd>.x{position:absolute;right:clamp(12px,2vw,24px);top:12px}
dialog.rv.rvc .rv-hov{position:absolute;top:12px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;width:max-content;max-width:calc(100vw - 32px)}
dialog.rv.rvc.pg .rv-hov{top:62px}
dialog.rv.rvc .rv-bd{padding-top:118px}
dialog.rv.rvc.pg .rv-bd{padding-top:166px}
dialog.rv.rvc .rv-top{position:absolute;left:clamp(16px,3vw,40px);right:clamp(60px,5vw,76px);top:14px}
dialog.rv.rvc.pg .rv-top{top:62px;right:clamp(16px,3vw,40px)}
dialog.rv.rvc .rv-top::before{content:'';position:absolute;left:-90px;right:-90px;top:-80px;bottom:-1px;z-index:-1;background:rgba(243,242,249,.86);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 10px 24px -18px rgba(40,30,90,.45);opacity:0;transition:opacity .25s;pointer-events:none}
dialog.rv.rvc.scl .rv-top::before{opacity:1}
dialog.rv .rv-up{all:unset;box-sizing:border-box;position:absolute;right:clamp(16px,2.4vw,32px);bottom:24px;z-index:45;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;line-height:1;color:#1f1d2b;cursor:pointer;background:rgba(255,255,255,.85);border:1px solid rgba(255,255,255,.95);-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);box-shadow:0 10px 26px -10px rgba(30,30,80,.4);opacity:0;transform:translateY(12px) scale(.9);pointer-events:none;transition:opacity .25s,transform .3s cubic-bezier(.3,1.3,.5,1),background .2s}
dialog.rv.upon .rv-up{opacity:1;transform:none;pointer-events:auto}
dialog.rv .rv-up:hover{background:#1f1d2b;color:#fff}
dialog.rv .rv-up:focus-visible{outline:2px solid #a597e3;outline-offset:2px}
dialog.rv.rvc .rv-top .rv-t1{display:flex;align-items:center;gap:8px;min-height:42px;min-width:0}
dialog.rv.rvc .rv-top .rv-ttl{all:unset;display:flex;align-items:center;gap:8px;font-size:24px;font-weight:900;letter-spacing:-.02em;color:#1f1b2d;white-space:nowrap;line-height:1.2}
dialog.rv.rvc .rv-top .rv-ttl .tn{display:inline-block}
dialog.rv.rvc .rv-top .rv-ttl i{font-style:normal;font-weight:700;color:#b3afc8;display:none}
dialog.rv.rvc .rv-top.hsq .rv-ttl i{display:inline}
dialog.rv.rvc .rv-top .rv-sqs{min-width:0}
dialog.rv.rvc .rv-top .sq-bar{position:relative;margin:0!important;display:block!important}
dialog.rv.rvc .rv-top .sq-seg{display:block}
dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-chip:not([aria-pressed=true]),dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-new{display:none!important}
dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-chip[aria-pressed=true]{all:unset;cursor:pointer;display:inline-flex!important;align-items:center;gap:8px;font-size:24px;font-weight:900;letter-spacing:-.02em;color:#1f1b2d!important;background:none!important;border:0!important;padding:0!important;white-space:nowrap;line-height:1.2;border-radius:10px;transition:opacity .2s}
dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-chip[aria-pressed=true] small{display:none}
dialog.rv.rvc .rv-top .sq-bar .sq-chip[aria-pressed=true]::after{content:'▾';font-size:13px;color:#8a86a0;transition:transform .3s cubic-bezier(.3,1.3,.5,1)}
dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-chip[aria-pressed=true]:hover{opacity:.75}
dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-chip[aria-pressed=true]{font-size:24px!important;font-weight:900!important;gap:8px!important}
dialog.rv.rvc .rv-top .sq-bar.open .sq-chip{font-size:13.5px!important;font-weight:800!important;gap:10px!important}
@media (max-width:760px){dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-chip[aria-pressed=true]{font-size:19px!important}}
dialog.rv.rvc .rv-top .sq-bar.open .sq-seg{position:absolute;left:-6px;top:-4px;z-index:5;display:flex;flex-direction:column;align-items:stretch;gap:2px;min-width:220px;padding:6px;border-radius:18px;background:rgba(255,255,255,.96);border:1px solid rgba(255,255,255,.95);-webkit-backdrop-filter:blur(20px) saturate(1.6);backdrop-filter:blur(20px) saturate(1.6);box-shadow:0 18px 40px -12px rgba(30,30,80,.35);animation:rvPop .22s cubic-bezier(.3,1.2,.5,1) both;transform-origin:top left}
@keyframes rvPop{from{opacity:0;transform:scale(.94) translateY(-4px)}to{opacity:1;transform:none}}
dialog.rv.rvc .rv-top .sq-bar.open .sq-chip{all:unset;box-sizing:border-box;cursor:pointer;display:flex!important;align-items:center;justify-content:space-between;gap:10px;height:36px;padding:1px 12px 0!important;border-radius:12px;font-size:13.5px;font-weight:800;color:#2b2840!important;background:transparent!important;border:0!important;white-space:nowrap;line-height:36px}
dialog.rv.rvc .rv-top .sq-bar.open .sq-chip small{font-size:11px;opacity:.5!important;font-weight:700}
dialog.rv.rvc .rv-top .sq-bar.open .sq-chip:hover{background:#f1effa!important}
dialog.rv.rvc .rv-top .sq-bar.open .sq-chip[aria-pressed=true]{background:#1f1d2b!important;color:#fff!important}
dialog.rv.rvc .rv-top .sq-bar.open .sq-chip[aria-pressed=true]::after{display:none}
dialog.rv.rvc .rv-top .sq-bar.open .sq-new{all:unset;box-sizing:border-box;cursor:pointer;display:flex!important;align-items:center;height:34px;padding:0.5px 12px 0!important;margin-top:4px;border-radius:12px;font-size:12.5px;font-weight:800;color:#6b6780;border:1.5px dashed #d6d2e6!important;background:transparent!important;white-space:nowrap;line-height:34px}
dialog.rv.rvc .rv-top .rv-act{margin-left:auto;display:flex;align-items:center;min-width:0}
dialog.rv.rvc .rv-top .sq-act{display:flex!important;gap:6px!important;flex-wrap:nowrap!important;margin:0!important;overflow-x:auto;scrollbar-width:none}
dialog.rv.rvc .rv-top .sq-ren,dialog.rv.rvc .rv-top .sq-slot,dialog.rv.rvc .rv-top .sq-rm,dialog.rv.rvc .rv-top .sq-pub{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:1.5px 11px 0!important;border-radius:999px;font-size:12px;font-weight:700;color:#6b6780;white-space:nowrap;line-height:30px;margin:0!important;opacity:1!important;transition:background .2s,color .2s}
dialog.rv.rvc .rv-top .sq-ren:hover,dialog.rv.rvc .rv-top .sq-slot:hover,dialog.rv.rvc .rv-top .sq-rm:hover,dialog.rv.rvc .rv-top .sq-pub:hover{background:rgba(255,255,255,.8);color:#1f1d2b}
dialog.rv.rvc .rv-top .sq-pub{border:1px solid #dedbea!important;background:rgba(255,255,255,.7)!important}
dialog.rv.rvc .rv-top .sq-add{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:1.5px 14px 0!important;border-radius:999px;font-size:12px;font-weight:800;color:#fff!important;background:#1f1d2b!important;white-space:nowrap;line-height:30px;transition:background .2s}
dialog.rv.rvc .rv-top .sq-add:hover{background:#3b3170!important}
dialog.rv.rvc .rv-top .rv-t2{display:flex;align-items:flex-end;gap:14px;margin-top:8px;border-bottom:1px solid rgba(60,50,110,.14)}
dialog.rv.rvc .rv-top .rv-t2 .tabs{all:unset;position:relative;display:flex;gap:24px;min-width:0;overflow-x:auto;scrollbar-width:none}
dialog.rv.rvc .rv-top .rv-t2 .tabs [data-t]{all:unset;cursor:pointer;padding:9.25px 0 8.75px;font-size:13.5px;font-weight:800;color:#8a86a0;white-space:nowrap;line-height:1.2;transition:color .25s}
dialog.rv.rvc .rv-top .rv-t2 .tabs [data-t]:hover{color:#3d3a4f}
dialog.rv.rvc .rv-top .rv-t2 .tabs [data-t][aria-pressed=true]{color:#1f1b2d}
dialog.rv.rvc .rv-top .rv-t2 .tabs [data-t]:focus-visible{outline:2px solid #a597e3;outline-offset:3px;border-radius:4px}
dialog.rv.rvc .rv-top .rv-ul{position:absolute;left:0;bottom:0;height:2.5px;width:0;border-radius:2px;background:#1f1d2b;transition:transform .4s cubic-bezier(.3,.9,.3,1),width .4s cubic-bezier(.3,.9,.3,1);pointer-events:none}
dialog.rv.rvc .rv-top .rv-vw{margin-left:auto;padding-bottom:6px;flex:none}
dialog.rv.rvc .rv-top .sq-vw{margin:0!important;padding:2px!important;background:rgba(255,255,255,.6)!important;border:1px solid rgba(60,50,110,.1)!important;gap:2px!important}
dialog.rv.rvc .rv-top .sq-vw [data-v]{display:inline-flex;align-items:center;justify-content:center;height:26px;box-sizing:border-box;padding:0 11px!important;font-size:11.5px!important;line-height:26px;white-space:nowrap}
@media (max-width:760px){dialog.rv.rvc .rv-top .rv-ttl,dialog.rv.rvc .rv-top .sq-bar:not(.open) .sq-chip[aria-pressed=true]{font-size:19px}dialog.rv.rvc .rv-top .rv-vw{display:none}dialog.rv.rvc .rv-top .rv-t2 .tabs{gap:16px}}
dialog.rv.rvc .rv-hd .rv-cr{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:28px;padding:1.5px 13px 0;border-radius:999px;font-size:12px;font-weight:700;line-height:28px;color:#0b2740;background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.8);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);box-shadow:0 10px 22px -16px rgba(10,40,70,.5);transition:background .25s,color .25s;white-space:nowrap}
dialog.rv.rvc .rv-hd .rv-cr em{font-style:normal;font-size:10px;opacity:.6;transition:transform .35s cubic-bezier(.3,1.3,.5,1)}
dialog.rv.rvc .rv-hd .rv-cr:focus-visible{outline:2px solid var(--accent,#a597e3);outline-offset:2px}
dialog.rv.rvc .rv-hov:is(:hover,.open) .rv-cr{background:rgba(30,34,44,.85);color:#fff}
dialog.rv.rvc .rv-hov:is(:hover,.open) .rv-cr em{transform:rotate(180deg)}
dialog.rv.rvc .rv-dd{display:grid;grid-template-rows:0fr;opacity:0;transform:translateY(-6px) scaleY(.96);transform-origin:top center;visibility:hidden;transition:grid-template-rows .45s cubic-bezier(.3,.9,.3,1),opacity .3s,transform .45s cubic-bezier(.3,.9,.3,1),visibility 0s linear .45s}
dialog.rv.rvc .rv-dd>div{overflow:hidden;min-height:0;display:flex;flex-direction:column;align-items:center;padding:0 30px 30px;margin:0 -30px -30px}
dialog.rv.rvc .rv-hov:is(:hover,.open,:has(:focus-visible)) .rv-dd{grid-template-rows:1fr;opacity:1;transform:none;visibility:visible;transition:grid-template-rows .45s cubic-bezier(.3,.9,.3,1),opacity .3s,transform .45s cubic-bezier(.3,.9,.3,1),visibility 0s}
dialog.rv.rvc .rv-hd .tabs{margin:8px 0 0;display:flex;background:rgba(255,255,255,.94);border:1px solid rgba(255,255,255,.95);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 14px 30px -18px rgba(30,40,90,.55)}
dialog.rv.rvc .rv-hd .rv-sub{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows .4s cubic-bezier(.3,.9,.3,1),opacity .25s,visibility 0s linear .4s}
dialog.rv.rvc .rv-hd .rv-sub>div{overflow:hidden;min-height:0;padding-top:8px}
dialog.rv.rvc .rv-cr{display:none!important}
dialog.rv.rvc .rv-dd{grid-template-rows:1fr!important;opacity:1!important;transform:none!important;visibility:visible!important}
dialog.rv.rvc .rv-dd .tabs{margin-top:0!important}
dialog.rv.rvc .rv-dd:has([data-t="squad"]:hover) .rv-sub,dialog.rv.rvc .rv-sub:is(:hover,:has(:focus-visible)){grid-template-rows:1fr;opacity:1;visibility:visible;transition:grid-template-rows .4s cubic-bezier(.3,.9,.3,1),opacity .25s,visibility 0s}
dialog.rv.rvc .rv-sub:has(.rv-subi:empty){display:none}
dialog.rv.rvc .rv-subi{box-sizing:border-box;max-width:min(1100px,calc(100vw - 48px));padding:12px 14px 2px;border-radius:22px;background:rgba(255,255,255,.94);border:1px solid rgba(255,255,255,.95);-webkit-backdrop-filter:blur(20px) saturate(1.6);backdrop-filter:blur(20px) saturate(1.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 14px 30px -20px rgba(30,40,90,.55)}
dialog.rv.rvc .rv-subi h3.sec{display:none}
dialog.rv.rvc .rv-subi {padding:8px!important;border-radius:20px!important;display:flex;flex-direction:column;align-items:stretch;gap:6px;width:max-content}
dialog.rv.rvc .rv-subi .sq-bar{margin:0!important;justify-content:center}
dialog.rv.rvc .rv-subi .sq-seg{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:#efedf6;max-width:100%;overflow-x:auto;scrollbar-width:none}
dialog.rv.rvc .rv-subi .sq-chip{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex!important;align-items:center;justify-content:center;gap:5px;height:30px;padding:0 13px!important;border-radius:999px;font-size:12.5px;font-weight:800;color:#3d3a4f;white-space:nowrap;line-height:30px;transition:background .2s,color .2s}
dialog.rv.rvc .rv-subi .sq-chip small{font-size:10.5px;font-weight:700;opacity:.55!important;font-variant-numeric:tabular-nums}
dialog.rv.rvc .rv-subi .sq-chip:hover{background:rgba(255,255,255,.7)}
dialog.rv.rvc .rv-subi .sq-chip[aria-pressed=true]{background:#1f1d2b!important;color:#fff!important;box-shadow:0 2px 8px rgba(20,16,40,.25)}
dialog.rv.rvc .rv-subi .sq-chip[aria-pressed=true] small{opacity:.7!important}
dialog.rv.rvc .rv-subi .sq-new{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:1.5px 12px 0;margin-left:4px;border-radius:999px;font-size:12px;font-weight:800;color:#6b6780;white-space:nowrap;line-height:30px;border:1.5px dashed #cfcbe0}
dialog.rv.rvc .rv-subi .sq-new:hover{color:#1f1d2b;border-color:#9d97bd;background:#fff}
dialog.rv.rvc .rv-subi .sq-r2{margin:0!important;padding:4px 2px 0;border-top:1px solid #efedf6;gap:6px!important;flex-wrap:nowrap!important}
dialog.rv.rvc .rv-subi .sq-r2:empty{display:none}
dialog.rv.rvc .rv-subi .sq-vw{margin:0!important;padding:2px!important;background:#f4f3f8!important;border:0!important;gap:2px!important}
dialog.rv.rvc .rv-subi .sq-vw [data-v]{display:inline-flex;align-items:center;justify-content:center;height:28px;box-sizing:border-box;padding:1.5px 12px 0!important;font-size:12px!important;line-height:28px;white-space:nowrap}
dialog.rv.rvc .rv-subi .sq-act{gap:4px!important;flex-wrap:nowrap!important}
dialog.rv.rvc .rv-subi .sq-ren,dialog.rv.rvc .rv-subi .sq-rm,dialog.rv.rvc .rv-subi .sq-pub{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 10px;border-radius:999px;font-size:11.5px;font-weight:700;color:#6b6780;white-space:nowrap;line-height:28px;margin:0!important;transition:background .2s,color .2s}
dialog.rv.rvc .rv-subi .sq-ren:hover,dialog.rv.rvc .rv-subi .sq-rm:hover,dialog.rv.rvc .rv-subi .sq-pub:hover{background:#f1effa;color:#1f1d2b}
dialog.rv.rvc .rv-subi .sq-pub{border:1px solid #e3e0ef}
dialog.rv.rvc .rv-subi .sq-add{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:28px;padding:1.5px 13px 0;border-radius:999px;font-size:12px;font-weight:800;color:#fff;background:#1f1d2b;white-space:nowrap;line-height:28px;margin-left:4px;transition:background .2s}
dialog.rv.rvc .rv-subi .sq-add:hover{background:#3b3170!important}
dialog.rv.rvc .rv-subi .sq-chip{background:transparent!important;border:0!important;color:#3d3a4f!important}
dialog.rv.rvc .rv-subi .sq-chip:hover{background:rgba(255,255,255,.75)!important}
dialog.rv.rvc .rv-subi .sq-new{border:1.5px dashed #cfcbe0!important;background:transparent!important;padding:1.5px 12px 0!important}
dialog.rv.rvc .rv-subi .sq-ren,dialog.rv.rvc .rv-subi .sq-rm{opacity:1!important}
dialog.rv.rvc .rv-subi .sq-pub{border:1px solid #e3e0ef!important;padding:1.5px 11px 0!important}
dialog.rv.rvc .rv-subi .sq-add{background:#1f1d2b!important;padding:1.5px 13px 0!important}
dialog.rv.rvc .lv-sum>.sq-head{display:none}
.rv input,.rv select,.rv textarea{font:inherit;padding:9px 11px;border-radius:10px;border:1px solid var(--line,#dddbe2);background:var(--card,#ececef);color:inherit;box-sizing:border-box}
.rv textarea{width:100%;min-height:120px;resize:vertical}
.rv .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.rv label{display:grid;gap:4px;font-size:12.5px;color:var(--sub,#6f6c78);font-weight:700}
.rv .hint{font-size:12.5px;color:var(--sub,#6f6c78);margin:6px 0 0}.rv .row>.hint,.rv .dbar>.hint,.rv .dhead>.hint,.rv .lvh details>div>.hint{margin-top:0;margin-bottom:0}
.rv .err{color:#c0392b;font-size:13px;margin:8px 0}
.rv .rep{border:1px solid var(--line,#dddbe2);border-radius:14px;padding:12px 14px;margin-bottom:10px;background:color-mix(in srgb,var(--card,#ececef) 50%,transparent)}
.rv .rep h4{margin:0 0 6px;font-size:14.5px}
.rv .rep .meta{font-size:12px;color:var(--sub,#6f6c78)}
.rv .fights{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.rv .fights button{font-size:12.5px;padding:6px 10px;background:var(--bg,#f6f5f8);border:1px solid var(--line,#dddbe2)}
.rv .fights button.kill{border-color:#3fbf7f;color:#1f8a55}
.rv .fights button.trash{opacity:.8;font-size:12px}
.rv .serif{font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-weight:800;letter-spacing:-.02em}
.rv .dgrade b{display:inline-block;min-width:20px;text-align:center;border-radius:6px;color:#fff;font-weight:900;margin-right:2px}.rv .dgrade .gS{background:#7b4fd6}.rv .dgrade .gA{background:#2e9e55}.rv .dgrade .gB{background:#3f7fd6}.rv .dgrade .gC{background:#e58a00}.rv .dgrade .gD{background:#d6113f}
.rv .dsty{display:grid;grid-template-columns:230px minmax(0,1fr);gap:28px}
@media(max-width:900px){.rv .dsty{grid-template-columns:1fr}.rv .dside{display:flex;flex-wrap:wrap;gap:4px}.rv .dside .dlab{width:100%}}
.rv .dside{border-right:1px solid var(--line,#dddbe2);padding-right:14px;align-self:start;position:sticky;top:0}
.rv .dside .dlab{margin:14px 0 6px;font-size:13px;font-weight:800;color:var(--ink,#16151a)}.rv .dside .dlab:first-child{margin-top:0}
.rv .dside .dli{display:flex;align-items:center;gap:9px;width:100%;background:none;border:0;border-radius:8px;padding:6px 8px;font:inherit;font-size:14px;color:var(--ink,#16151a);cursor:pointer;text-align:left}
.rv .dside .dli i{width:10px;height:10px;border-radius:50%;flex:none}.rv .dside .dli span{margin-left:auto;color:var(--sub,#6f6c78);font-size:13px}
.rv .dside .dli:hover{background:color-mix(in srgb,var(--line,#dddbe2) 50%,transparent)}.rv .dside .dli.on{font-weight:800;background:color-mix(in srgb,var(--line,#dddbe2) 70%,transparent)}
.rv .dtitle{margin:0;font-family:"Noto Serif KR","Nanum Myeongjo",Georgia,serif;font-size:clamp(30px,4vw,44px);font-weight:700;letter-spacing:-.02em}
.rv .ddesc{margin:6px 0 12px;max-width:760px;font-size:14px;line-height:1.6;color:var(--sub,#6f6c78)}
.rv .dsc{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}
.rv .dsc-c{display:flex;flex-direction:column;gap:3px;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.75);border:1px solid #ebe9f3;min-width:150px}
.rv .dsc-c b{font-size:13px;font-weight:900;color:#1f1b2d;white-space:nowrap}.rv .dsc-c b em{font-style:normal;color:#6b5bd6;margin-left:3px}
.rv .dsc-c span{font-size:12px;color:#7a7690;white-space:nowrap}
.rv .dsc-d{margin:0 0 18px;font-size:12.5px;color:#6f6c78}.rv .dsc-d summary{cursor:pointer;display:inline-block;font-weight:800;color:#6b5bd6;padding:4px 0}
.rv .dsc-d summary::-webkit-details-marker{display:none}.rv .dsc-d summary::after{content:' ▾';font-size:11px}.rv .dsc-d[open] summary::after{content:' ▴'}
.rv .dsc-d ul{margin:6px 0 0;padding-left:18px;line-height:1.8}.rv .dsc-d li b{display:inline-block;min-width:52px;color:#1f1b2d;font-weight:800}
.rv .dbtn{border:1px solid color-mix(in srgb,var(--ink,#16151a) 18%,transparent)!important;background:transparent!important;border-radius:999px!important;padding:7.5px 14px 6.5px!important}
.rv .pill{display:inline-block;align-self:flex-start;font-size:12px;font-weight:700;padding:2.5px 9px 1.5px;border-radius:999px;background:rgba(255,255,255,.72);color:#3a332a}
.rv .dcard{border-radius:16px;padding:14px 16px 16px;border:1px solid rgba(0,0,0,.07);box-shadow:0 3px 0 rgba(0,0,0,.06);color:#2a241d;display:flex;flex-direction:column;gap:6px}
.rv .dcard b{font-size:38px;font-weight:700;line-height:1.05}.rv .dcard b small{font-size:16px;opacity:.7}.rv .dcard em{font-style:normal;font-size:12.5px;color:#5a5045}
.rv .dtabs{display:flex;gap:4px;margin:26px 0 0}.rv .dtabs span{padding:10px 18px;border-radius:14px 14px 0 0;background:color-mix(in srgb,#e8d9bd 70%,transparent);font-weight:800;font-size:14px;color:#3a332a}.rv .dtabs span.on{background:var(--card,#ececef);border:1px solid var(--line,#dddbe2);border-bottom:0}
.rv .dpanel{border:1px solid var(--line,#dddbe2);border-radius:0 16px 16px 16px;padding:16px;background:var(--card,#ececef)}
.rv .dpanel section{background:var(--bg,#f6f5f8)!important}
/* ---- 대시보드: 리퀴드 글래스 ---- */
.rv .dash.dsty{position:relative;isolation:isolate;gap:26px;padding:4px 2px 30px}
.rv .dash.dsty::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(60vw 50vh at 8% 0%,rgba(165,151,227,.55),transparent 70%),radial-gradient(50vw 45vh at 100% 10%,rgba(120,200,235,.45),transparent 70%),radial-gradient(55vw 50vh at 70% 100%,rgba(246,190,160,.45),transparent 70%),radial-gradient(40vw 40vh at 0% 100%,rgba(170,225,190,.4),transparent 70%),var(--bg,#f6f5f8)}
.rv .dash.dsty{--gl:rgba(255,255,255,.46);--gl2:rgba(255,255,255,.7);--gb:rgba(255,255,255,.75);--gsh:0 18px 40px -24px rgba(40,30,90,.35),inset 0 1px 0 rgba(255,255,255,.9)}
.rv .dash.dsty .dside,.rv .dash.dsty section,.rv .dash.dsty .dpanel,.rv .dash.dsty .dcard,.rv .dash.dsty .dfc,.rv .dash.dsty .dtabs span{-webkit-backdrop-filter:blur(18px) saturate(1.7);backdrop-filter:blur(18px) saturate(1.7)}
.rv .dash.dsty .dside{border:1px solid var(--gb);border-radius:22px;padding:14px 10px;background:var(--gl);box-shadow:var(--gsh);top:8px}
.rv .dash.dsty .dside .dlab{padding:0 8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--sub,#6f6c78)}
.rv .dash.dsty .dside .dli{border-radius:12px;padding:7.5px 10px 6.5px;transition:background .2s,transform .15s}
.rv .dash.dsty .dside .dli:hover{background:rgba(255,255,255,.55);transform:translateX(2px)}
.rv .dash.dsty .dside .dli.on{background:rgba(255,255,255,.85);box-shadow:0 6px 16px -10px rgba(40,30,90,.45),inset 0 0 0 1px rgba(255,255,255,.9)}
.rv .dash.dsty .dtitle{background:linear-gradient(100deg,#2a2160,#6b4fd0 55%,#c0567f);-webkit-background-clip:text;background-clip:text;color:transparent}
.rv .dash.dsty .dtiles{gap:14px}
.rv .dash.dsty .dcard{position:relative;overflow:hidden;border:1px solid var(--gb);border-radius:22px;box-shadow:var(--gsh);background:linear-gradient(140deg,color-mix(in srgb,var(--tint,#fff) 88%,rgba(255,255,255,.4)),rgba(255,255,255,.28))!important;transition:transform .2s,box-shadow .2s}
.rv .dash.dsty .dcard::after,.rv .dash.dsty .dfc::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:linear-gradient(120deg,rgba(255,255,255,.55),rgba(255,255,255,0) 38%)}
.rv .dash.dsty .dcard:hover{transform:translateY(-3px);box-shadow:0 24px 44px -24px rgba(40,30,90,.45),inset 0 1px 0 #fff}
.rv .dash.dsty .dcard .pill,.rv .dash.dsty .dfc .pill{background:rgba(255,255,255,.7);border-radius:999px;padding:2.5px 10px 1.5px;font-size:12px;font-weight:800;align-self:flex-start}
.rv .dash.dsty .dtabs{margin-top:24px}
.rv .dash.dsty .dtabs span{background:rgba(255,255,255,.55);border:1px solid var(--gb);border-bottom:0;color:var(--ink,#16151a)}
.rv .dash.dsty .dpanel{border:1px solid var(--gb);border-radius:0 24px 24px 24px;background:rgba(255,255,255,.32);box-shadow:var(--gsh)}
.rv .dash.dsty section,.rv .dash.dsty .dpanel section{border:1px solid var(--gb);border-radius:20px;background:var(--gl)!important;box-shadow:var(--gsh)}
.rv .dash.dsty .dfc{position:relative;overflow:hidden;border:1px solid var(--gb)!important;border-radius:22px!important;box-shadow:var(--gsh);background:linear-gradient(150deg,color-mix(in srgb,var(--tint,#fff) 85%,rgba(255,255,255,.35)),rgba(255,255,255,.3))!important}
.rv .dash.dsty .dfc:hover{transform:translateY(-4px);box-shadow:0 26px 46px -24px rgba(40,30,90,.5),inset 0 1px 0 #fff}
.rv .dash.dsty .dfc .ring{background:conic-gradient(var(--c,#6b4fd0) calc(var(--v)*1%),rgba(0,0,0,.1) 0)}
.rv .dash.dsty .dbtn,.rv .dash.dsty .dbar .dbtn{border:1px solid var(--gb);background:rgba(255,255,255,.65);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-radius:999px;box-shadow:0 8px 18px -12px rgba(40,30,90,.4)}
.rv .dash.dsty .dhead::after{background:linear-gradient(90deg,rgba(107,79,208,.35),transparent)}
.rv .dash.dsty table.dtab td,.rv .dash.dsty table.dtab th{border-bottom-color:rgba(255,255,255,.7)}
.rv .dash.dsty .pbar{background:rgba(255,255,255,.6)}.rv .dash.dsty .pbar u{background:linear-gradient(90deg,#8f7be8,#6b4fd0)}
@media(prefers-color-scheme:dark){
.rv .dash.dsty::before{background:radial-gradient(60vw 50vh at 8% 0%,rgba(110,90,210,.4),transparent 70%),radial-gradient(50vw 45vh at 100% 10%,rgba(40,120,170,.35),transparent 70%),radial-gradient(55vw 50vh at 70% 100%,rgba(170,80,110,.3),transparent 70%),var(--bg,#111)}
.rv .dash.dsty{--gl:rgba(40,40,56,.5);--gl2:rgba(60,60,80,.7);--gb:rgba(255,255,255,.12);--gsh:0 18px 40px -24px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.08)}
.rv .dash.dsty .dside .dli:hover{background:rgba(255,255,255,.08)}.rv .dash.dsty .dside .dli.on{background:rgba(255,255,255,.14)}
.rv .dash.dsty .dtitle{background:linear-gradient(100deg,#e6defc,#b9a6ff 55%,#ff9fc0);-webkit-background-clip:text;background-clip:text}
.rv .dash.dsty .dcard,.rv .dash.dsty .dfc{background:linear-gradient(140deg,color-mix(in srgb,var(--tint,#444) 30%,rgba(40,40,56,.6)),rgba(30,30,44,.45))!important;color:#eee!important}
.rv .dash.dsty .dcard em,.rv .dash.dsty .dfc .meta2,.rv .dash.dsty .dfc .top{color:#c9c4d6}
.rv .dash.dsty .dcard::after,.rv .dash.dsty .dfc::after{background:linear-gradient(120deg,rgba(255,255,255,.1),rgba(255,255,255,0) 38%)}
.rv .dash.dsty .dcard .pill,.rv .dash.dsty .dfc .pill,.rv .dash.dsty .dtabs span,.rv .dash.dsty .dbtn{background:rgba(255,255,255,.1);color:#eee}
.rv .dash.dsty .dpanel{background:rgba(30,30,44,.35)}
}
.rv .dhead{display:flex;gap:12px;align-items:center;margin:26px 0 12px;font-weight:800}.rv .dhead::after{content:'';flex:1;height:1px;background:var(--line,#dddbe2)}
.rv .dfights{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
.rv .dfc{display:flex;flex-direction:column;gap:8px;text-align:left;min-height:190px;border-radius:16px!important;padding:14px!important;border:1px solid rgba(0,0,0,.08)!important;box-shadow:0 3px 0 rgba(0,0,0,.07);color:#2a241d!important;transition:transform .18s,box-shadow .18s}
.rv .dfc:hover{transform:translateY(-3px) rotate(-.6deg);box-shadow:0 8px 18px rgba(0,0,0,.12)}
.rv .dfc .top{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:#5a5045}
.rv .dfc b{font-size:20px;font-weight:700;line-height:1.3}
.rv .dfc .meta2{font-size:12.5px;color:#5a5045;line-height:1.5;font-weight:500}
.rv .dfc .bot{margin-top:auto;display:flex;justify-content:space-between;align-items:center}
.rv .dfc .sc{font-family:"Noto Serif KR",Georgia,serif;font-size:22px;font-weight:700;color:var(--c)}.rv .dfc .sc small{font-size:12px;margin-left:3px}
.rv .dfc .ring{width:20px;height:20px;border-radius:50%;background:conic-gradient(#2a241d calc(var(--v)*1%),rgba(0,0,0,.12) 0);-webkit-mask:radial-gradient(circle,transparent 5px,#000 6px);mask:radial-gradient(circle,transparent 5px,#000 6px)}
.rv .dash .dbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.rv .dtiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-bottom:6px}
.rv .dt{border-radius:18px;padding:16px;background:var(--card,#ececef);border-top:4px solid var(--c,#8a8796)}
.rv .dt b{display:block;font-size:34px;font-weight:900;letter-spacing:-.02em;line-height:1.05;color:var(--c,inherit)}.rv .dt span{font-size:13px;font-weight:800}.rv .dt small{display:block;font-size:12px;color:var(--sub,#6f6c78);margin-top:3px}
.rv .g-S{--c:#7b4fd6}.rv .g-A{--c:#2e9e55}.rv .g-B{--c:#3f7fd6}.rv .g-C{--c:#e58a00}.rv .g-D{--c:#d6113f}.rv .dt.up{--c:#2e9e55}.rv .dt.down{--c:#d6113f}
.rv em.up{color:#2e9e55;font-style:normal;font-weight:800}.rv em.down{color:#d6113f;font-style:normal;font-weight:800}
.rv .dtwo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-bottom:14px}@media(max-width:900px){.rv .dtwo{grid-template-columns:1fr}}
.rv .dash section{border:1px solid var(--line,#dddbe2);border-radius:18px;padding:14px 16px;background:color-mix(in srgb,var(--card,#ececef) 35%,transparent)}
.rv .dash section h3{margin:0 0 8px;font-size:15px;font-weight:900}.rv .dash section h3 small{font-size:12px;color:var(--sub,#6f6c78);font-weight:600}
.rv svg.ch{width:100%;height:auto;display:block}.rv svg.ch text{font:600 11px "Pretendard Variable",Pretendard,system-ui,sans-serif;fill:var(--sub,#6f6c78)}.rv svg.ch text.v{fill:var(--ink,#16151a);font-weight:800}
.rv table.dtab{width:100%;border-collapse:collapse;font-size:13px}.rv table.dtab td,.rv table.dtab th{padding:6px 8px;border-bottom:1px solid var(--line,#dddbe2)}.rv table.dtab .n{text-align:right;white-space:nowrap}
.rv table.dtab tr.click{cursor:pointer}.rv table.dtab tr.click:hover td{background:color-mix(in srgb,#a597e3 10%,transparent)}
.rv .sb{display:inline-block;min-width:44px;text-align:center;border-radius:999px;padding:2.5px 8px 1.5px;color:#fff;font-weight:800;background:var(--c,#8a8796)}
.rv span.k{font-size:11px;color:#1f8a55;font-weight:800}.rv span.w{font-size:11px;color:#c8103a;font-weight:800}
.rv .pbar{position:relative;height:14px;border-radius:5px;background:color-mix(in srgb,var(--line,#dddbe2) 70%,transparent)}.rv .pbar u{position:absolute;inset:0 auto 0 0;border-radius:5px;background:#7b68d6}.rv .pbar i{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink,#16151a)}
.rv .dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px}
.rv .dgrid.small{grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.rv .sec{margin:28px 0 12px;font-size:17px;font-weight:900}.rv .sec small{font-size:12px;color:var(--sub,#6f6c78);font-weight:600}
.rv .dgrid{align-items:start}
.rv article.duty .dtop{all:unset;display:flex;flex-direction:column;gap:6px;cursor:pointer;border-radius:12px}
.rv article.duty .dtop:focus-visible{outline:2px solid #2a241d;outline-offset:4px}
.rv article.duty .more2{align-self:flex-start;font-size:11.5px;font-weight:800;color:var(--ac);background:rgba(255,255,255,.7);border-radius:999px;padding:calc(3px + .14em) 11px;line-height:normal;margin-top:2px}
.rv article.duty .dtop:hover .more2{background:#fff}
.rv .lfil{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 16px}
.rv .seg{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:var(--card,#ececef)}
.rv .seg button{border-radius:999px;padding:6.5px 13px 5.5px;background:transparent;font-size:13px}
.rv .seg button[aria-pressed=true]{background:var(--ink,#16151a);color:var(--bg,#f6f5f8)}
.rv .cmpb{margin-top:6px;width:100%;border-radius:10px!important;padding:7px 10px!important;font-size:12.5px!important;background:rgba(255,255,255,.55)!important;border:1px dashed rgba(0,0,0,.2)!important;color:#2a241d!important}
.rv .ctab th.click{cursor:pointer}.rv .ctab th.click:hover{background:color-mix(in srgb,#a597e3 14%,transparent)}.rv .ctab td:first-child{white-space:nowrap;font-weight:700}
.rv .cmp .dtitle small{font-weight:600}
.rv:has(.cmp),dialog.rv:has(.cmp){background:radial-gradient(60% 50% at 0% 0%,#dfe7ff 0%,transparent 70%),radial-gradient(50% 45% at 100% 0%,#efe2ff 0%,transparent 70%),radial-gradient(60% 55% at 85% 100%,#ffe4ee 0%,transparent 70%),radial-gradient(55% 50% at 0% 100%,#dff6ee 0%,transparent 70%),#f4f3fa fixed!important}
.rv .cmp .ctt{margin:0;font-size:24px;font-weight:900;letter-spacing:-.02em}.rv .cmpj .ddesc{margin:10px 0 14px;font-size:13.5px}
.rv .cmp{max-width:1400px;margin:0 auto;padding:6px 0 30px;box-sizing:border-box;animation:cmpIn .45s cubic-bezier(.2,.8,.2,1) both}@keyframes cmpIn{from{opacity:0;filter:blur(8px);transform:translateY(10px)}to{opacity:1;filter:none;transform:none}}
.rv .cmp .ctabs{display:inline-flex!important;gap:4px!important;padding:5px;border-radius:999px;background:#ffffff59;border:1px solid #ffffffc0;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 14px 34px -26px #2a2a6a88}
.rv .cmp .ctabs button{border:0!important;background:transparent!important;color:#6b6480!important;transition:background .3s,color .3s;position:relative;z-index:1}.rv .cmp .ctabs{position:relative}.rv .cmp .ctabs>.ind{position:absolute;top:5px;bottom:5px;left:5px;width:0;border-radius:999px;background:#221d3d;box-shadow:0 8px 18px -10px #221d3d;transition:left .38s cubic-bezier(.3,.8,.3,1),width .38s cubic-bezier(.3,.8,.3,1);z-index:0;pointer-events:none}.rv .cmp .ctabs.has-ind button[aria-selected=true]{background:transparent!important;box-shadow:none!important}.rv .cmp .ctabs button[aria-selected=true]{background:#221d3d!important;color:#fff!important;box-shadow:0 8px 18px -10px #221d3d}

.rv .cmp details.ctd>summary{cursor:pointer;font-weight:800;font-size:15px;list-style:none;display:flex;align-items:center;gap:8px}.rv .cmp details.ctd>summary::before{content:'▸';transition:transform .25s}.rv .cmp details.ctd[open]>summary::before{transform:rotate(90deg)}.rv .cmp details.ctd>summary small{font-weight:600;color:var(--sub,#6f6c78);font-size:12.5px}
.rv .cmp section{background:#ffffffd9;border:1px solid #fff;border-radius:22px;padding:16px 18px;box-shadow:0 18px 44px -30px #2a3a6a66}
.rv .cmp .k.nail{color:#fff!important;background:linear-gradient(90deg,#1f8a55,#2fb874);border-radius:999px;padding:1px 8px}
.rv .cmp .k.close{color:#b86b00!important}
.rv .cmp .dbar:not(:has(button)):has(.prog:empty){display:none}
.rv .cmp .ctabs{max-width:100%;box-sizing:border-box;overflow-x:auto;scrollbar-width:none}.rv .cmp .ctabs::-webkit-scrollbar{display:none}.rv .cmp .ctabs button{white-space:nowrap;flex:none;display:inline-flex;align-items:center;justify-content:center;line-height:1}
.rv .cmp details.ctd>summary{flex-wrap:wrap;row-gap:4px}.rv .cmp details.ctd>summary small{flex:1 1 240px}
.rv .cmp .hint{font-weight:500}.rv .cmp h3 small{font-weight:600;font-size:12px;color:var(--sub,#6f6c78)}
.rv .cmp .hero{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,2fr);gap:18px;align-items:center;padding:20px 22px;margin:0 0 14px;background:#ffffffcc;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#221d3d}
.rv .cmp .hero .ctt{font-size:28px;letter-spacing:-.04em;line-height:1.2;word-break:keep-all}.rv .cmp .hmeta{color:#6f6c78;font-size:13px;margin-top:6px;line-height:1.5}
.rv .cmp .vpill{margin-top:12px;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;box-sizing:border-box;padding:1.5px 13px 0;border-radius:999px;font-weight:800;font-size:13.5px;line-height:1;background:#2e9e5514;color:#1d7a40}@media(min-resolution:1.9dppx){.rv .cmp .vpill{padding-top:.5px}}
.rv .cmp .vpill.bad{background:#d6113f12;color:#b4123a}.rv .cmp .vpill.mid{background:#221d3d0d;color:#4a4560}
.rv .cmp .kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.rv .cmp .kp>div{background:#fff;border-radius:16px;padding:12px 14px;border:1px solid #221d3d0d;min-width:0}
.rv .cmp .kp span{display:flex;align-items:center;gap:5px;font-size:12px;color:#6f6c78;font-weight:700;white-space:nowrap}.rv .cmp .kp span i{font-style:normal;font-size:10.5px;font-weight:800;color:#7b68d6;background:#7b68d61a;border-radius:6px;height:17px;padding:1px 6px 0;display:inline-flex;align-items:center;justify-content:center;line-height:17px}
.rv .cmp .kp b{display:block;font:900 24px/1.15 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.03em;margin:4px 0 2px;white-space:nowrap}
.rv .cmp .kp .kd{display:block;font-size:11.5px;font-weight:700;color:#6f6c78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv .cmp .kp .kd.up{color:#2e9e55}.rv .cmp .kp .kd.down{color:#d6113f}
.rv .cmp .tl{margin:0 0 14px;padding:18px 18px 14px;min-width:0}
.rv .cmp .tbars{overflow-x:auto;overflow-y:hidden;margin:0 -4px;padding:0 4px}
.rv .cmp .tbrow{position:relative;display:flex;align-items:stretch;gap:8px;height:210px;padding:24px 0 0 36px;box-sizing:border-box}
.rv .cmp .tax{position:absolute;left:0;right:0;top:24px;bottom:28px;pointer-events:none}
.rv .cmp .tax span{position:absolute;left:0;font-size:10.5px;color:#6f6c78;transform:translateY(-50%);line-height:1}.rv .cmp .tax i{position:absolute;left:32px;right:0;border-top:1px dashed #221d3d1c}
.rv .cmp .tbar{all:unset;box-sizing:border-box;flex:1 0 34px;max-width:84px;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer;position:relative;min-width:0}
.rv .cmp .tbar:focus-visible{outline:2px solid #7b68d6;outline-offset:3px;border-radius:10px}
.rv .cmp .tplot{flex:1;width:100%;position:relative;display:flex;align-items:flex-end}
.rv .cmp .tcol{display:block;width:100%;min-height:4px;border-radius:10px 10px 6px 6px;position:relative;background:linear-gradient(180deg,hsl(var(--h) 80% 62%),hsl(var(--h) 70% 50%));transition:transform .15s,box-shadow .15s}
.rv .cmp .tbar:hover .tcol{transform:translateY(-3px);box-shadow:0 10px 18px -10px #221d3d66}
.rv .cmp .tcol em{position:absolute;bottom:100%;margin-bottom:4px;left:50%;transform:translateX(-50%);font-style:normal;font-size:10px;font-weight:900;white-space:nowrap;z-index:3;background:#fff;border-radius:6px;height:16px;padding:0 5px 0;display:inline-flex;align-items:center;justify-content:center;line-height:16px;color:hsl(var(--h) 70% 30%);box-shadow:0 1px 4px -1px #221d3d33}
.rv .cmp .tcol em small{font:inherit}
.rv .cmp .tbar.kill .tcol::after{content:"✓";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:16px;line-height:1}
.rv .cmp .tavg{position:absolute;left:0;top:0;pointer-events:none;z-index:1;overflow:visible}
.cmp .tavg polyline{fill:none;stroke:#7b68d6;stroke-width:2;stroke-linejoin:round;stroke-linecap:round;opacity:.85}
.cmp .tlg .pline{display:inline-block;width:16px;height:0;border-top:2px solid #7b68d6;border-radius:2px;vertical-align:middle;position:relative}
.cmp .tlg .pline::after{content:"";position:absolute;left:5px;top:-4px;width:6px;height:6px;border-radius:50%;background:#7b68d6}
.cmp .tdot{position:absolute;left:50%;width:10px;height:10px;margin:0 0 -5px -5px;border-radius:50%;background:#7b68d6;border:2px solid #fff;box-sizing:border-box;box-shadow:0 0 0 1px #7b68d6;z-index:2;pointer-events:none}
.rv .cmp .tbar>b{font-size:11.5px;font-weight:800;line-height:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;padding:0 7px 0;border-radius:999px;white-space:nowrap;color:#221d3d}
.rv .cmp .tbar.best>b{background:#221d3d;color:#fff}
.rv .cmp .wchips{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:12px}
.rv .cmp .wchips .wl{font-size:12px;font-weight:800;color:#6f6c78;margin-right:2px}
.rv .cmp .wc{display:inline-flex;align-items:center;gap:6px;height:26px;padding:1px 10px 0;border-radius:999px;background:#f4f2f8;font-size:12px;line-height:26px;color:#3b3550;box-sizing:border-box}
.rv .cmp .wc b{font-weight:800}.rv .cmp .wc i{font-style:normal;font-weight:900;color:#c0344d}
.rv .cmp .wc.top{background:#fde8ec}.rv .cmp .wc.more{color:#8a8f9c;font-weight:700}
.rv .cmp .sv .svw{position:relative;display:grid;gap:4px}
.rv .cmp .svr{all:unset;box-sizing:border-box;display:grid;grid-template-columns:56px minmax(0,1fr);gap:8px;align-items:center;height:22px;cursor:pointer;border-radius:6px;transition:background .15s}
.rv .cmp .svr:hover{background:#f4f2f8}
.rv .cmp .svn{font-size:11.5px;font-weight:800;color:#6f6c78;text-align:right;line-height:1}
.rv .cmp .svt{position:relative;height:10px;display:block}
.rv .cmp .svb{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:#e4e0ef}
.rv .cmp .svb.kill{background:#bfe5cd}
.rv .cmp .svt i{position:absolute;top:50%;transform:translate(-50%,-50%);font-style:normal;font-size:11px;font-weight:900;line-height:1;color:#d0294a}
.rv .cmp .svwall{position:absolute;top:-4px;bottom:16px;background:#d0294a14;border-left:1px dashed #d0294a66;border-right:1px dashed #d0294a66;pointer-events:none}
.rv .cmp .svwall span{position:absolute;top:-18px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11px;font-weight:800;color:#c0344d}
.rv .cmp .svw.hw{margin-top:24px}
.rv .cmp .svax{display:flex;justify-content:space-between;margin-left:64px;font-size:11px;color:#8a8f9c;font-weight:600}
.rv .cmp .ptm{display:inline-flex;gap:4px;padding:3px;border-radius:999px;background:#f1eff8;margin:0 0 10px}
.rv .cmp .ptm button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:28px;padding:.5px 12px 0;border-radius:999px;font-size:12.5px;font-weight:800;line-height:28px;color:#5d5a78;cursor:pointer;transition:background .2s,color .2s}
.rv .cmp .ptm button[aria-selected=true]{background:#221d3d;color:#fff}
.rv .cmp .tlg{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:12px;color:#6f6c78;font-weight:600;margin-top:10px}.rv .cmp .tlg span{display:inline-flex;align-items:center;gap:6px}.rv .cmp .tlg i{width:12px;height:12px;border-radius:4px;display:inline-block}.rv .cmp .tlg i.pdot{border-radius:50%;background:#7b68d6;width:10px;height:10px;border:2px solid #fff;box-shadow:0 0 0 1px #7b68d6}
.rv .cmp .fhd{margin:20px 2px 10px}.rv .cmp .fhd h3{margin:0}.rv .cmp .fhd .hint{margin:6px 0 0}
.rv .cmp .flow3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 14px;align-items:stretch}
.rv .cmp .fc{padding:16px 18px;background:#ffffffcc;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#221d3d;min-width:0}
.rv .cmp .fc h4{margin:0 0 10px;font-size:14px;font-weight:900;display:flex;align-items:center;gap:8px}
.rv .cmp .fc h4 i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9px;font-size:14px;line-height:1}
.rv .cmp .fc.g h4 i{background:#2e9e551a}.rv .cmp .fc.b h4 i{background:#d6113f14}.rv .cmp .fc.r h4 i{background:#e0a21a1f}
.rv .cmp .fc ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px}
.rv .cmp .fc li{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0;font-size:13px;line-height:1.4;padding:8px 10px;border-radius:11px;background:#fff}
.rv .cmp .fc li>span:first-child{min-width:0}
.rv .cmp .fc li .v{flex:none;font-weight:900;white-space:nowrap;font-size:12.5px;font-variant-numeric:tabular-nums}.rv .cmp .fc li .v s{text-decoration:none;color:#6f6c78;font-weight:700}.rv .cmp .fc li .v i{font-style:normal;opacity:.45;margin:0 4px}
.rv .cmp .fc.g li .v{color:#1d7a40}.rv .cmp .fc.b li .v{color:#b4123a}.rv .cmp .fc.r li .v{color:#9a5a00}
.rv .cmp .fc .hint{margin:0}
.rv .cmp .pt{margin:0 0 14px;padding:18px;min-width:0}
.rv .cmp .ptw{overflow-x:auto}
.rv .cmp table.hm{width:100%;border-collapse:separate;border-spacing:4px;font-size:12.5px;font-variant-numeric:tabular-nums}
.rv .cmp table.hm th{font-size:11px;color:#6f6c78;font-weight:800;text-align:center;padding:0 0 2px;border:0;white-space:nowrap}
.rv .cmp table.hm td{position:relative;text-align:center;height:34px;min-width:38px;border-radius:9px;font-weight:900;padding:0 4px;border:0;white-space:nowrap;line-height:1}
.rv .cmp table.hm td em{position:absolute;right:3px;top:3px;font-style:normal;font-size:8px;line-height:1;opacity:.85}
.rv .cmp table.hm td.na{background:#221d3d08;color:#a4a1ae;font-weight:700}
.rv .cmp table.hm td.nm{text-align:left;background:none;font-weight:800;padding:0 8px 0 0;color:#221d3d}.rv .cmp table.hm tr.avg td.nm{color:#7b68d6}
.rv .cmp table.hm td.sp{background:none;width:96px;padding:0}.rv .cmp table.hm td.sp svg{display:block;margin:0 auto}
.rv .cmp table.hm td.dl{background:none;font-size:12px;color:#6f6c78}.rv .cmp table.hm td.dl.up{color:#2e9e55}.rv .cmp table.hm td.dl.down{color:#d6113f}
.rv .cmp .jchip{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:1px 6px 0;border-radius:5px;color:#fff;font-size:10.5px;font-weight:800;margin-right:6px;line-height:18px;vertical-align:middle}
.rv .cmp .scl{display:flex;align-items:center;gap:6px;font-size:11px;color:#6f6c78;font-weight:700;margin-top:10px}.rv .cmp .scl i{display:inline-block;width:120px;height:8px;border-radius:99px;background:linear-gradient(90deg,hsl(0 75% 66%),hsl(28 85% 62%),hsl(48 85% 60%),hsl(80 65% 56%),hsl(135 55% 52%),hsl(210 70% 60%))}
@media(max-width:760px){.rv .cmp .hero{grid-template-columns:1fr;padding:18px 16px}.rv .cmp .kp{grid-template-columns:repeat(2,minmax(0,1fr))}.rv .cmp .hero .ctt{font-size:23px}.rv .cmp .flow3{grid-template-columns:1fr}.rv .cmp table.hm .sp{display:none}.rv .cmp .tcol em small{display:none}.rv .cmp .tl,.rv .cmp .pt{padding:16px 14px 12px}}
.rv .lq{min-width:180px;padding:7px 12px!important;border-radius:999px!important}
.rv .lfoot{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:18px}
.rv .cust{display:inline-flex;gap:6px;align-items:center;font-size:13px}.rv .cust input{padding:6px 9px}
.rv article.duty{--ac:#6a7a8a;--t1:#f4f5f7;--t2:#e8eaee;position:relative;overflow:hidden;border-radius:22px;padding:18px;background:linear-gradient(160deg,var(--t1) 0%,var(--t2) 100%);border:1px solid rgba(255,255,255,.85);box-shadow:0 10px 28px -18px rgba(60,40,90,.35),inset 0 1px 0 rgba(255,255,255,.9);display:flex;flex-direction:column;gap:8px;color:#1f2430;transition:transform .2s,box-shadow .2s}
.rv article.duty:hover{transform:translateY(-3px);box-shadow:0 18px 34px -18px rgba(60,40,90,.45),inset 0 1px 0 rgba(255,255,255,.9)}
.rv article.t-던전{--ac:#2f7fc9;--t1:#eef6fc;--t2:#dcebf8}.rv article.t-토벌전{--ac:#c8742a;--t1:#fdf5ea;--t2:#f9e4cb}.rv article.t-레이드{--ac:#7556d8;--t1:#f4f1fd;--t2:#e4dcfa}.rv article.t-필드{--ac:#3b9a5c;--t1:#f0f9f0;--t2:#dcf1df}.rv article.t-ACT{--ac:#d0547a;--t1:#fdf1f4;--t2:#f8dfe6}
.rv article.duty.hasimg{min-height:176px;padding:0}
.rv article.duty .dimg{position:absolute;left:0;top:0;bottom:0;width:64%;background:#cfd6de center/cover no-repeat;pointer-events:none;--cut:26%;-webkit-mask-image:linear-gradient(90deg,#000 0,#000 var(--cut),transparent calc(var(--cut) + 48%));mask-image:linear-gradient(90deg,#000 0,#000 var(--cut),transparent calc(var(--cut) + 48%))}
.rv article.duty.open .dimg{-webkit-mask-image:linear-gradient(90deg,#000 0,#000 var(--cut),transparent calc(var(--cut) + 48%)),linear-gradient(180deg,#000 55%,transparent 100%);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,#000 0,#000 var(--cut),transparent calc(var(--cut) + 48%)),linear-gradient(180deg,#000 55%,transparent 100%);mask-composite:intersect}
.rv article.duty{transition:transform .2s,box-shadow .2s,background-color .6s}
.rv article.duty .dbody{overflow:hidden}
.rv article.duty .dimg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(10,20,30,.18))}
@property --cut{syntax:'<percentage>';inherits:false;initial-value:26%}
@keyframes rvImg{0%{--cut:100%;transform:scale(1.07);opacity:0}18%{opacity:1}42%{--cut:100%}100%{--cut:26%;transform:none}}
.rv article.duty.hasimg>.dtop{position:relative;padding:18px 16px 16px 43%;min-height:176px;box-sizing:border-box;justify-content:center;border-radius:22px 22px 0 0}
.rv article.duty.hasimg>.dtop>:not(.dimg){position:relative}
.rv article.duty.sqc.hasimg>.dtop{position:static}
.rv article.duty.sqc.hasimg>.dtop>.dimg{border-radius:22px 0 0 22px}
.rv article.duty.sqc.hasimg .dbody{padding:0 16px 16px 43%;margin-top:-8px}
.rv article.duty.sqc.hasimg .sq-rils{justify-content:flex-start}
/* 카드는 위에서부터 차례로 살짝 떠오르며 등장 */
.rv .dgrid>article.duty{animation:rvCard .5s cubic-bezier(.2,.8,.2,1) both}
.rv .dgrid>article.duty:nth-child(2){animation-delay:45ms}.rv .dgrid>article.duty:nth-child(3){animation-delay:90ms}.rv .dgrid>article.duty:nth-child(4){animation-delay:135ms}.rv .dgrid>article.duty:nth-child(5){animation-delay:180ms}.rv .dgrid>article.duty:nth-child(6){animation-delay:225ms}.rv .dgrid>article.duty:nth-child(7){animation-delay:270ms}.rv .dgrid>article.duty:nth-child(8){animation-delay:315ms}.rv .dgrid>article.duty:nth-child(9){animation-delay:360ms}.rv .dgrid>article.duty:nth-child(10){animation-delay:405ms}.rv .dgrid>article.duty:nth-child(11){animation-delay:450ms}.rv .dgrid>article.duty:nth-child(12){animation-delay:495ms}.rv .dgrid>article.duty:nth-child(n+13){animation-delay:540ms}
@keyframes rvCard{from{opacity:0;transform:translateY(14px)}}
@keyframes rvTxt{from{opacity:0;transform:translateX(16px)}}
.rv article.duty.hasimg .dbody{padding:0 18px 18px;position:relative}
.rv article.duty.hasimg header{flex-direction:column;align-items:flex-start;gap:4px}
.rv article.duty.hasimg .stat{padding:6px 10px;font-size:11.5px;line-height:1.55;white-space:normal;width:fit-content;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}.rv article.duty.hasimg .stat b{font-size:15px}.rv article.duty .stat .nb{white-space:nowrap}
@media(prefers-reduced-motion:reduce){.rv .dgrid>article.duty{animation:none}}
.rv article.duty header{display:flex;justify-content:space-between;align-items:center;gap:8px}
.rv article.duty .badge{font-size:11.5px;font-weight:800;color:var(--ac);border-radius:999px;padding:calc(3px + .14em) 10px;line-height:normal;background:rgba(255,255,255,.85);box-shadow:0 1px 3px rgba(0,0,0,.06)}
.rv article.duty .when{font-size:12px;color:var(--ac);font-weight:700}
.rv article.duty h4{margin:2px 0 0;font-size:19px;font-weight:800;letter-spacing:-.02em;line-height:1.3;color:#1f2430}
.rv .dgrid.small article.duty h4{font-size:16px}
.rv article.duty .stat{align-self:flex-start;margin:4px 0 0;padding:8px 12px;background:#fff;border-radius:14px;box-shadow:0 6px 16px -10px rgba(40,30,70,.35);font-size:12.5px;color:#5b6070;font-weight:600}.rv article.duty .stat b{display:inline;font-size:20px;font-weight:900;letter-spacing:-.03em;color:var(--ac);margin:0 1px}
.rv article.duty.sqc{container-type:inline-size}
.dgrid:has(>.sqn){grid-template-columns:repeat(auto-fill,minmax(min(290px,100%),1fr));gap:14px}
.rv article.duty.sqn{padding:0;display:flex;flex-direction:column;background:#fff;border-radius:26px;container-type:inline-size}
.rv article.duty.sqn>.dtop{display:flex;flex-direction:column;gap:0;border-radius:26px 26px 0 0}
.rv article.duty.sqn .sqn-ban{position:relative;height:138px;-webkit-mask-image:linear-gradient(180deg,#000 70%,rgba(0,0,0,.35) 88%,transparent);mask-image:linear-gradient(180deg,#000 70%,rgba(0,0,0,.35) 88%,transparent);background:linear-gradient(135deg,var(--ac),#221d3d) center 40%/cover no-repeat;border-radius:26px 26px 0 0;overflow:hidden}
.rv article.duty.sqn .sqn-ban::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(18,14,42,.6) 72%,rgba(18,14,42,.35));-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);-webkit-mask-image:linear-gradient(180deg,transparent 35%,#000 78%);mask-image:linear-gradient(180deg,transparent 35%,#000 78%);pointer-events:none}
.rv article.duty.sqn .sqn-ban header{position:absolute;left:12px;right:12px;top:11px;z-index:1;padding-right:30px}
.rv article.duty.sqn .badge,.rv article.duty.sqn .when{display:inline-flex;align-items:center;justify-content:center;height:22px;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.88);color:#3b3170;font-size:11.5px;font-weight:800;line-height:22px;box-shadow:none;white-space:nowrap}
.rv article.duty.sqn .badge{min-width:0;overflow:hidden;text-overflow:ellipsis}
.rv article.duty.sqn .sqn-ban h4{position:absolute;left:14px;right:14px;bottom:38px;z-index:1;margin:0;color:#fff;font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:900;letter-spacing:-.02em;line-height:1.25;text-shadow:0 2px 10px rgba(0,0,0,.5)}
.rv article.duty.sqn .sqs{margin:-8px 10px 0;position:relative;z-index:1;width:auto;background:#f6f5fb;box-shadow:none;border-radius:16px}
.rv article.duty.sqn .sqs>span{padding:4px 4px;gap:0}
.rv article.duty.sqn .sqs>span b{font-size:13.5px}
.rv article.duty.sqn .sqs>span small{font-size:9.5px}
.rv article.duty.sqn .sqs small{font-size:11px}
.rv article.duty.sqn .sqs b{font-size:clamp(14px,4cqi,17px)}
.rv article.duty.sqn .sqs b.k{color:#1f8a55}
.rv article.duty.sqn .sqn-days{margin:6px 10px 0}
.rv article.duty.sqn .sqn-dt{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;height:26px;padding:0 12px;border-radius:12px;background:#fafafe;border:1px solid #efeef7;transition:background .2s,border-color .2s}
.rv article.duty.sqn .sqn-dt:hover{background:#f1effc;border-color:#dcd8f3}
.rv article.duty.sqn .sqn-dt:focus-visible,.rv article.duty.sqn .sqn-day:focus-visible,.rv article.duty.sqn .sqn-go:focus-visible{outline:2px solid #2a241d;outline-offset:2px}
.rv article.duty.sqn .sqn-dt b{font-size:11.5px;font-weight:900;color:#1f1b2d}
.rv article.duty.sqn .sqn-dt span{display:inline-flex;align-items:center;gap:8px;font-size:11px;font-weight:700;color:#7a7690;font-variant-numeric:tabular-nums}
.rv article.duty.sqn .sqn-dt i{font-style:normal;font-size:11px;line-height:1;transition:transform .25s}
.rv article.duty.sqn .sqn-dt[aria-expanded=true] i{transform:rotate(180deg)}
.rv article.duty.sqn .sqn-dl{display:grid;gap:6px;margin-top:6px;max-height:340px;overflow:auto;animation:sqnIn .25s ease both}
.rv article.duty.sqn .sqn-dl[hidden]{display:none}
@keyframes sqnIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.rv article.duty.sqn .sqn-day{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:96px minmax(0,1fr) 62px 12px;align-items:center;gap:12px;padding:9px 12px;border-radius:14px;background:#fafafe;border:1px solid #efeef7;transition:background .2s,border-color .2s}
.rv article.duty.sqn .sqn-day:hover{background:#f1effc;border-color:#dcd8f3}
.rv article.duty.sqn .sqn-day .dn{display:flex;flex-direction:column;gap:2px;min-width:0}
.rv article.duty.sqn .sqn-day .dn b{font-size:13px;font-weight:900;color:#1f1b2d;white-space:nowrap}
.rv article.duty.sqn .sqn-day .dn small,.rv article.duty.sqn .sqn-day .dm small{font-size:11.5px;font-weight:700;color:#7a7690;white-space:nowrap;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis}
.rv article.duty.sqn .sqn-day .dm{display:flex;flex-direction:column;gap:5px;min-width:0}
.rv article.duty.sqn .sqn-day .bar{display:block;position:relative;height:9px;border-radius:999px;background:#ebe9f5;overflow:hidden}
.rv article.duty.sqn .sqn-day .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,#8b7cf6,#4b3bd6)}
.rv article.duty.sqn .sqn-day.k .bar i{background:linear-gradient(90deg,#4cc38a,#1f8a55)}
.rv article.duty.sqn .sqn-day .dv{text-align:right;font-size:15px;font-weight:900;color:#2f3a8f;font-variant-numeric:tabular-nums;white-space:nowrap}
.rv article.duty.sqn .sqn-day.k .dv{color:#1f8a55}
.rv article.duty.sqn .sqn-day .da{color:#b3afc8;font-weight:900;text-align:center}
.rv article.duty.sqn .sqf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 10px 10px}
.rv article.duty.sqn .sqn-go{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:26px;padding:1.5px 11px 0;box-sizing:border-box;border-radius:999px;background:#221d3d;color:#fff;font-size:11px;font-weight:800;line-height:26px;white-space:nowrap;transition:background .2s}
.rv article.duty.sqn .sqn-go:hover{background:#3b3170}
.rv article.duty.sqn{overflow:hidden;padding-bottom:0!important;gap:0!important}
.rv article.duty.sqn .sqn-ban{height:150px!important;-webkit-mask-image:none!important;mask-image:none!important;background-position:center 38%!important}
.rv article.duty.sqn .sqn-ban::after{background:linear-gradient(90deg,rgba(18,14,42,.88) 0%,rgba(18,14,42,.6) 48%,rgba(18,14,42,.12))!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;-webkit-mask-image:none!important;mask-image:none!important}
.rv article.duty.sqn .sqc-in{position:absolute;left:14px;top:12px;bottom:13px;right:104px;z-index:1;display:flex;flex-direction:column;align-items:flex-start;min-width:0;text-align:left}
.rv article.duty.sqn .sqc-in .badge{background:rgba(255,255,255,.16)!important;color:#fff!important;border:1px solid rgba(255,255,255,.28);max-width:100%}
.rv article.duty.sqn .sqn-ban .sqc-in h4{position:static!important;margin:auto 0 4px!important;max-width:100%;font-size:15px!important}
.rv article.duty.sqn .sqc-mem{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:20px;line-height:20px;padding:1px 9px 0;margin:0 0 4px;border-radius:999px;background:rgba(255,255,255,.22);color:#fff;font-size:11px;font-weight:800;white-space:nowrap;word-break:keep-all;max-width:100%;overflow:hidden;text-overflow:ellipsis}@media(max-resolution:.85dppx){.sqc-mem{padding-top:0}}
.sqc-mt{font-size:11px;font-weight:700;color:rgba(255,255,255,.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;font-variant-numeric:tabular-nums}
.rv article.duty.sqn .sqc-rg{position:absolute;right:14px;top:50%;width:80px;height:80px;margin-top:-40px;z-index:1;color:#fff}
.rv article.duty.sqn .sqc-rg svg{display:block;width:80px;height:80px}
.rv article.duty.sqn .sqc-rg circle{fill:none;stroke-width:7}
.rv article.duty.sqn .sqc-rg .tr{stroke:rgba(255,255,255,.2)}
.rv article.duty.sqn .sqc-rg .fg{stroke:#c4b8ff;stroke-linecap:round;transition:stroke-dasharray .8s cubic-bezier(.3,.9,.3,1)}
.rv article.duty.sqn .sqc-rg.k .fg{stroke:#5fe0a0}
.rv article.duty.sqn .sqc-rg span{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding-top:2px}
.rv article.duty.sqn .sqc-rg b{font-size:14px;font-weight:900;letter-spacing:-.02em;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}
.rv article.duty.sqn .sqc-rg small{font-size:9px;font-weight:700;opacity:.75;line-height:1;white-space:nowrap}
.rv article.duty.sqn .sqc-ft{display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px;padding:8px 10px 9px}
.rv article.duty.sqn .sqc-ft .sqn-days{margin:0!important;flex:1 1 150px;min-width:0}
.rv article.duty.sqn .sqc-ft .sqf{margin:0!important;flex:none;align-self:center}
.rv article.duty.sqn .sqc-ft .sqf:empty{display:none}
.rv article.duty.sqn .sqn-ban{height:186px!important}
.rv article.duty.sqn .sqc-in{bottom:52px!important}
.rv article.duty.sqn .sqc-rg{top:72px!important}
.rv article.duty.sqn .sqc-ft{position:relative;z-index:2;display:block!important;margin-top:-44px;padding:0 8px 8px!important}
.rv article.duty.sqn .sqc-ft::before{content:'';position:absolute;left:8px;right:8px;top:0;height:36px;border-radius:14px;background:rgba(255,255,255,.14);-webkit-backdrop-filter:blur(12px) saturate(1.3);backdrop-filter:blur(12px) saturate(1.3);border:1px solid rgba(255,255,255,.22);box-sizing:border-box;pointer-events:none}
.rv article.duty.sqn .sqc-ft .sqn-days{position:relative}
.rv article.duty.sqn .sqc-ft .sqn-dt{height:36px!important;background:transparent!important;border:0!important;justify-content:flex-start!important;padding:1px 12px 0!important;border-radius:14px!important}
.rv article.duty.sqn .sqc-ft .sqn-dt:hover{background:rgba(255,255,255,.1)!important}
.rv article.duty.sqn .sqc-ft .sqn-dt b{color:#fff!important}
.rv article.duty.sqn .sqc-ft .sqn-dt span{color:rgba(255,255,255,.65)!important}
.rv article.duty.sqn .sqc-ft .sqn-dl{margin-top:8px}
.rv article.duty.sqn .sqc-ft .sqf{position:absolute;right:14px;top:7px;z-index:1}
.rv article.duty.sqn .sqc-ft .sq-fb{background:rgba(255,255,255,.14)!important;color:rgba(255,255,255,.85)!important}
.rv article.duty.sqn .sqc-ft .sq-fb.ok{background:rgba(76,195,138,.28)!important;color:#c9ffe2!important;box-shadow:inset 0 0 0 1px rgba(120,230,170,.45)}
.rv article.duty.sqn .sq-fb{display:inline-flex;align-items:center;justify-content:center;height:22px;padding:1.5px 9px 0;box-sizing:border-box;margin-left:auto;border-radius:999px;font-size:10.5px;font-weight:800;line-height:22px;color:#6b6f7c;background:#f1f0f6;white-space:nowrap}@media(min-resolution:1.9dppx){.rv article.duty.sqn .sq-fb{padding-top:.5px}}
.rv article.duty.sqn .sq-fb.ok{color:#1f8a55;background:#e6f6ee}
.rv article.duty.sqc header{flex-direction:row!important;flex-wrap:nowrap;align-items:center;justify-content:flex-start;gap:12px;min-width:0;max-width:100%;padding-right:28px;box-sizing:border-box}
.rv article.duty.sqc .badge{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:clamp(10px,2.6cqi,11.5px)}
.rv article.duty.sqc .when{flex:none;white-space:nowrap;font-size:clamp(10px,2.7cqi,12px);padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.5);line-height:1.3;font-variant-numeric:tabular-nums}
.rv article.duty.sqc .sqf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px}.rv article.duty.sqc .sqf .more2{margin-top:0}
.rv article.duty.sqc .sq-fb{margin-left:auto;flex:none;font-size:11px;font-weight:800;color:#6b6f7c;background:rgba(255,255,255,.6);border-radius:999px;padding:5px 9px 4px;line-height:normal;font-variant-numeric:tabular-nums;white-space:nowrap}.rv article.duty.sqc .sq-fb.ok{color:#1f8a55}
.rv article.duty .sqs{align-self:stretch;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));max-width:100%;margin:4px 0 0;background:#fff;border-radius:14px;box-shadow:0 6px 16px -10px rgba(40,30,70,.35);overflow:hidden}
.rv article.duty .sqs>span{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:2px;padding:8px 4px;min-width:0}
.rv article.duty .sqs>span+span{border-left:1px solid rgba(0,0,0,.07)}
.rv article.duty .sqs small{font-size:clamp(9.5px,2.6cqi,10.5px);letter-spacing:-.03em;font-weight:700;color:#8a8f9c;white-space:nowrap}
.rv article.duty .sqs b{font-size:clamp(13px,3.6cqi,17px);font-weight:900;letter-spacing:-.02em;color:var(--ac);white-space:nowrap;font-variant-numeric:tabular-nums}
.rv article.duty .sq-rils{display:flex;flex-wrap:wrap;gap:4px 3px;align-items:center;margin:2px 0 0}
.rv article.duty .sq-rils button{all:unset;cursor:pointer;display:inline-flex;align-items:baseline;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.78);box-shadow:0 1px 3px rgba(0,0,0,.07);font-size:12.5px;font-weight:900;color:var(--ac);font-variant-numeric:tabular-nums;white-space:nowrap;transition:background .15s,transform .15s}
.rv article.duty .sq-rils button small{font-size:10.5px;font-weight:800;color:#8a8f9c}
.rv article.duty .sq-rils button:hover{background:#fff;transform:translateY(-1px)}.rv article.duty .sq-rils button:focus-visible{outline:2px solid #2a241d;outline-offset:2px}
.rv article.duty .sq-rils button.k{background:#1f9d55;color:#fff}.rv article.duty .sq-rils button.k small{color:#d8f5e4}
.rv article.duty .sq-rils i{font-style:normal;font-weight:900;color:#a3a8b4;font-size:13px}
.rv article.duty .boss{margin-top:8px;padding-top:10px;border-top:1px dashed rgba(0,0,0,.15)}
.rv article.duty .bh{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.rv article.duty .bh b{font-size:14.5px}.rv article.duty .bh span{font-size:12px;color:#5a5045;white-space:nowrap}
.rv article.duty .fights{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.rv article.duty .fights button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;padding:9px 12px;border-radius:12px;font-size:13.5px;background:rgba(255,255,255,.7);border:1px solid rgba(0,0,0,.06);color:#2a241d}
.rv article.duty .fights button:hover{background:#fff;border-color:rgba(0,0,0,.25)}
.rv article.duty .fights button.kill b{color:#1f8a55}.rv article.duty .fights button.wipe b{color:#c8103a}
.rv article.duty .fights button span{margin:0;font-size:12px;color:#5a5045;font-weight:600;white-space:nowrap}
.rv article.duty details.tr{margin-top:8px}.rv article.duty details.tr summary{cursor:pointer;font-size:13px;color:#5a5045;font-weight:700}
.rv .fights button span{color:var(--sub,#6f6c78);font-weight:500;margin-left:4px}
.rv .tabs2{display:flex;gap:4px}
.rv details.zone summary{display:flex;gap:10px;align-items:baseline;cursor:pointer;list-style:none}
.rv details.zone summary::-webkit-details-marker{display:none}
.rv details.zone summary::before{content:'▸';transition:transform .2s;display:inline-block}
.rv details.zone[open] summary::before{transform:rotate(90deg)}
.rv details.zone h4{margin:0}
.rv .boss{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line,#dddbe2)}
.rv .boss .bh{display:flex;gap:8px;align-items:baseline}
.rv details.byurl{margin-top:14px}.rv details.byurl summary{cursor:pointer}
.rv .stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:12px 0}
.rv .stat{border-radius:14px;padding:12px;background:var(--card,#ececef)}
.rv .stat b{display:block;font-size:22px;font-weight:900;letter-spacing:-.02em}
.rv .stat span{font-size:12px;color:var(--sub,#6f6c78);font-weight:700}
.rv .fb{border-radius:16px;padding:14px 16px;background:#fff3f5;border:1.5px solid #ffb3c0;color:#2a1b20;margin:12px 0}
.rv .fb h3{margin:0 0 8px;font-size:15px;font-weight:900;color:#c8103a}
.rv .fb ul.sv{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.rv .fb li{display:grid;grid-template-columns:auto auto 1fr;gap:8px;align-items:baseline;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.6)}
.rv .fb li i{font-style:normal;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;color:#fff;background:#8a8796}
.rv .fb li.s3 i{background:#d6113f}.rv .fb li.s2 i{background:#e58a00}.rv .fb li.s1 i{background:#3f7fd6}
.rv .fb li b{color:#c8103a;white-space:nowrap}
.rv .good{border-radius:16px;padding:12px 16px;background:#effaf3;border:1.5px solid #9fdcb6;color:#163a24;margin:12px 0}
.rv .good h3{margin:0 0 6px;font-size:14px;font-weight:900;color:#1f8a55}
.rv table{width:100%;border-collapse:collapse;font-size:13px}.rv td,.rv th{padding:6px 8px;border-bottom:1px solid var(--line,#dddbe2);text-align:left}
.rv .xa{margin-top:12px;border-radius:14px;overflow:hidden;border:1px solid var(--line,#dddbe2);height:min(70vh,700px)}
.rv .xa iframe{width:100%;height:100%;border:0;background:#fff}
.rv .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.rv .note{border:1px solid var(--line,#dddbe2);border-radius:14px;padding:12px 14px;margin-bottom:10px}
.rv .note .meta{font-size:12px;color:var(--sub,#6f6c78)}
.rv .note p{white-space:pre-wrap;margin:6px 0 0}
@media(prefers-color-scheme:dark){.rv .fb li{background:rgba(0,0,0,.25)}.rv .fb{background:#3a1820;color:#ffe3e8;border-color:#7a2a3a}.rv .fb h3,.rv .fb li b{color:#ff8fa3}.rv .good{background:#16301f;color:#d9f5e3;border-color:#2c6a43}.rv .good h3{color:#7fe0a6}}
/* 글래스: 은은한 색 번짐 위에 반투명 유리 (테마 색 그대로 따라감) */
dialog.rv{background:radial-gradient(55% 45% at 8% 0%,rgba(120,170,255,.22),transparent 70%),radial-gradient(45% 40% at 95% 6%,rgba(214,140,255,.18),transparent 70%),radial-gradient(60% 50% at 75% 100%,rgba(90,210,170,.16),transparent 70%),radial-gradient(40% 40% at 0% 90%,rgba(255,170,120,.14),transparent 70%),var(--bg,#f6f5f8)}
dialog.rv::backdrop{background:rgba(20,18,26,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.rv-hd{position:relative;z-index:2;background:color-mix(in srgb,var(--bg,#f6f5f8) 52%,transparent);-webkit-backdrop-filter:blur(20px) saturate(1.6);backdrop-filter:blur(20px) saturate(1.6);border-bottom:1px solid color-mix(in srgb,#fff 55%,transparent);box-shadow:0 12px 32px -26px rgba(30,40,90,.55)}
.rv-hd .tabs{background:color-mix(in srgb,var(--bg,#f6f5f8) 45%,transparent);border:1px solid color-mix(in srgb,#fff 70%,transparent);border-radius:999px;padding:4px;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 8px 22px -18px rgba(30,40,90,.5)}
.rv-hd .tabs button{border-radius:999px;background:transparent;padding:7px 15px;transition:background .25s,color .25s,box-shadow .25s}
.rv-hd .tabs button:hover{background:color-mix(in srgb,#fff 40%,transparent)}
.rv-hd .tabs button[aria-pressed=true]{background:color-mix(in srgb,var(--ink,#16151a) 88%,transparent);color:var(--bg,#fff);box-shadow:0 10px 22px -12px rgba(20,20,50,.65)}
.rv .x{border-radius:50%;background:color-mix(in srgb,var(--bg,#f6f5f8) 45%,transparent);border:1px solid color-mix(in srgb,#fff 70%,transparent);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 8px 20px -14px rgba(30,40,90,.5);transition:transform .2s}
.rv .x:hover{transform:rotate(90deg)}
.rv .sq-chip[aria-pressed=false]{background:color-mix(in srgb,var(--bg,#f6f5f8) 45%,transparent)!important;border-color:color-mix(in srgb,#fff 75%,transparent)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 6px 16px -12px rgba(30,40,90,.45)}
.rv .duty{border:1px solid color-mix(in srgb,#fff 70%,transparent);box-shadow:0 20px 44px -30px rgba(30,40,90,.55),inset 0 1px 0 rgba(255,255,255,.55);transition:transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s}
.rv .duty:hover{transform:translateY(-4px);box-shadow:0 28px 54px -30px rgba(30,40,90,.6),inset 0 1px 0 rgba(255,255,255,.6)}
`;
  let dlg, bd, tab = '', cur = null;
  const firstTab = () => (!window.JamAuth || window.JamAuth.can('review.squad') !== 'h') ? 'squad' : 'logs';
  const gateOk = () => A().on;
  async function enter(t) { if (gateOk()) { open(t); trySide(window.JAM_VIEW); } }
  // 회초리 꾸밈: 관리자 · 방문자 둘 다 (방문자는 boot 를 안 거치니 열 때 넣음)
  let cssOn = false;
  function ensureCss() {
    if (cssOn) return; cssOn = true;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@600;700&display=swap'; document.head.appendChild(fl);
  }
  function boot() {
    if (!A().on) return;
    document.documentElement.classList.add('rv-on');
    ensureCss();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rv-fab'; b.textContent = '공격대';
    b.title = 'FFLogs 기록으로 반성노트'; b.addEventListener('click', () => enter());
    document.body.appendChild(b);
    // FFLogs 로그인에서 돌아온 경우
    const q = new URLSearchParams(location.search);
    if (q.get('code') && q.get('state') && lsGet(PK, null)) {
      history.replaceState(null, '', location.pathname + location.hash);
      finishPkce(q.get('code'), q.get('state')).then(() => enter('logs')).catch(e => { open('set'); setErr(e.message); });
    }
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(boot, 0)); else setTimeout(boot, 0);

  // 입구(hub.js)에서 쓰는 열기·닫기. 페이지처럼 열 때 위쪽 메뉴를 회초리 안으로 옮겨 같이 보이게
  let quietClose = false;
  window.JamReview = {
    open: t => { open(t); dlg.classList.add('pg'); document.querySelectorAll('.jnav,.jnf,.jnf-h').forEach(x => dlg.appendChild(x)); },
    close: quiet => { quietClose = !!quiet; if (dlg && dlg.open) dlg.close(); else quietClose = false; },
    isOpen: () => !!(dlg && dlg.open),
    compareAct: (zone, pulls, from) => compareAct(zone, pulls, from),
    awardList: rows => awardList(rows),
    crumb: parts => crumb(parts)
  };
  // 접힌 메뉴 줄 글자: 지금 탭 › (공격대면) 공대 › 보기
  function crumb() { if (!dlg) return; const b = dlg.querySelector('.rv-t2 [data-t][aria-pressed="true"]'), el = dlg.querySelector('.rv-ttl .tn'); if (el) el.textContent = b ? b.textContent : '회초리'; }
  // 탭 밑줄이 고른 탭으로 미끄러지듯 이동
  function moveUl(an) { if (!dlg) return; const ul = dlg.querySelector('.rv-ul'), b = dlg.querySelector('.rv-t2 [data-t][aria-pressed="true"]'); if (!ul || !b || !b.offsetWidth) return; ul.style.transition = an === false ? 'none' : ''; ul.style.width = b.offsetWidth + 'px'; ul.style.transform = `translateX(${b.offsetLeft}px)`; }
  function open(t, skip) {
    if (window.JamAuth && window.JamAuth.active && (!window.JamAuth.ready || window.JamAuth.can('review') === 'h')) return; // 계정 모드: 회초리를 숨긴 사람(수호자)은 어떤 길로도 안 열림
    ensureCss();
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'rv';
      dlg.innerHTML = `<div class="rv-in"><div class="rv-hd"><h2>공격대</h2><div class="rv-top"><div class="rv-t1"><h2 class="rv-ttl"><span class="tn">공격대</span><i aria-hidden="true">›</i></h2><div class="rv-sqs"></div><div class="rv-act"></div></div><div class="rv-t2"><div class="tabs" role="tablist">
        <button type="button" data-t="squad">공격대</button><button type="button" data-t="dash">대시보드</button><button type="button" data-t="board">전략게시판</button><button type="button" data-t="logs">내 기록</button><button type="button" data-t="set">설정</button><span class="rv-ul" aria-hidden="true"></span></div><div class="rv-vw"></div></div></div>
        <button type="button" class="x" aria-label="닫기">✕</button></div><div class="rv-bd"></div><button type="button" class="rv-up" aria-label="맨 위로">↑</button></div>`;
      document.body.appendChild(dlg);
      bd = dlg.querySelector('.rv-bd');
      // 아래로 스크롤하면 위쪽 메뉴·탭 줄이 부드럽게 접히고, 위로 올리면 다시 나옴
      { let lastY = 0, hid = false; const hd = dlg.querySelector('.rv-hd');
        // 메뉴가 접히고 펴질 때 화면 높이가 바뀌어 스크롤이 튀면 다시 펴지고 접히는 걸 반복(덜덜)했음 → 바꾼 직후 잠깐 무시 + 충분히 길 때만 접음
        let lock = 0;
        bd.addEventListener('scroll', () => { if (dlg.classList.contains('rvc')) return; const y = bd.scrollTop, now = performance.now(); if (now < lock) { lastY = y; return; } const dy = y - lastY; let h = hid;
          const room = bd.scrollHeight - bd.clientHeight > hd.offsetHeight + 160;
          if (y < 40 || !room || tab === 'dash') h = false; else if (dy > 8) h = true; else if (dy < -8) h = false;   // 대시보드는 메뉴를 늘 보임
          if (Math.abs(dy) > 8 || y < 40) lastY = y;
          if (h !== hid) { if (h) dlg.style.setProperty('--hdH', hd.offsetHeight + 'px'); hid = h; dlg.classList.toggle('hdh', h); lock = now + 450; } }, { passive: true });
        dlg.addEventListener('close', () => { hid = false; lastY = 0; dlg.classList.remove('hdh'); });
        // 내용이 바뀌어 짧아지면(스크롤할 곳이 없어지면) 메뉴가 숨은 채로 갇히지 않게 다시 보임 · 위로 굴리기만 해도 보임
        const unhide = () => { if (hid) { hid = false; dlg.classList.remove('hdh'); lock = performance.now() + 450; } };
        new MutationObserver(() => { if (hid && (tab === 'dash' || bd.scrollHeight - bd.clientHeight < 40 || bd.scrollTop < 40)) unhide(); }).observe(bd, { childList: true });
        bd.addEventListener('wheel', e => { if (e.deltaY < -4) unhide(); }, { passive: true }); }
      const shut = () => { if (dlg.open) dlg.close(); };
      dlg.querySelector('.x').addEventListener('click', () => { if (history.state && history.state.rv) history.back(); else shut(); });
      dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; dlg.querySelectorAll('.jnav,.jnf,.jnf-h').forEach(x => document.body.appendChild(x)); if (history.state && history.state.rv) history.back(); if (!quietClose) { try { dispatchEvent(new CustomEvent('jam:review-close')); } catch (e) {} } quietClose = false; });
      addEventListener('popstate', () => { if (dlg.open && !(history.state && history.state.rv)) shut(); });
      dlg.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { if (b.dataset.t !== tab) show(b.dataset.t); }));
      // 위쪽 메뉴는 접어 둠: 「회초리 › 공격대 › …」 한 줄 · 마우스를 올리거나(터치는 누르면) 탭 · 공대 고르기가 펼쳐짐
      dlg.classList.add('rvc');
      { const top = dlg.querySelector('.rv-top'), sqs = top.querySelector('.rv-sqs'), act = top.querySelector('.rv-act'), vw = top.querySelector('.rv-vw');
        // 공격대 고르기 · 버튼 · 전투 기록/공대 일지 전환을 제목 줄과 탭 줄로 옮겨 붙임 (탭을 바꾸면 비움)
        const put = (slot, el) => { if (el) { if (slot.firstChild !== el) slot.replaceChildren(el); } else if (slot.firstChild) slot.replaceChildren(); };
        const dock = () => { const pi = bd.querySelector('.sq-head .sq-pi'); if (pi) { const q = k => pi.querySelector(k); if (pi.dataset.dk !== '1') { pi.dataset.dk = '1'; put(sqs, q('.sq-bar')); put(act, q('.sq-act')); put(vw, q('.sq-vw')); } } else if (!bd.querySelector('.sq-head')) { put(sqs, null); put(act, null); put(vw, null); } top.classList.toggle('hsq', !!sqs.firstChild); };
        new MutationObserver(dock).observe(bd, { childList: true, subtree: true });
        // 내용이 머리 밑으로 지나가면 머리에 흐린 배경을 깔아 글자가 겹쳐 보이지 않게
        bd.addEventListener('scroll', () => { const st = bd.scrollTop, tp = dlg.querySelector('.rv-top'); if (tp) { tp.style.transform = st ? `translateY(${-st}px)` : ''; tp.style.visibility = st > 260 ? 'hidden' : ''; } dlg.classList.toggle('upon', st > 500); }, { passive: true }); // 머리는 고정하지 않고 내용과 함께 위로 올라감
        dlg.querySelector('.rv-up').addEventListener('click', () => bd.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
        // 「가나공대 ▾」 를 누르면 공대 목록이 펼쳐짐 · 고르면 닫힘
        sqs.addEventListener('click', e => { const bar = sqs.querySelector('.sq-bar'); if (!bar) return; const c = e.target.closest('.sq-chip,.sq-new');
          if (!bar.classList.contains('open')) { if (c && c.getAttribute('aria-pressed') === 'true') { e.preventDefault(); e.stopPropagation(); bar.classList.add('open'); } }
          else if (c && c.getAttribute('aria-pressed') === 'true') { e.preventDefault(); e.stopPropagation(); bar.classList.remove('open'); } else bar.classList.remove('open'); }, true);
        dlg.addEventListener('pointerdown', e => { const bar = sqs.querySelector('.sq-bar.open'); if (bar && !bar.contains(e.target)) bar.classList.remove('open'); });
        addEventListener('resize', () => moveUl(false)); }
    }
    // 방문자: 「공격대」 탭만
    const vis = !!(window.JamVisitor && window.JamVisitor.on);
    if (vis) { dlg.querySelectorAll('[data-t]').forEach(b => { b.hidden = b.dataset.t !== 'squad'; }); t = 'squad'; tab = 'squad'; }
    if (!dlg.open) { dlg.showModal(); { const f = document.activeElement; if (f && f.closest && f.closest('.rv-top')) f.blur(); } requestAnimationFrame(() => moveUl(false)); document.documentElement.style.overflow = 'hidden'; try { history.pushState({ rv: 1 }, '', '#회초리'); } catch (e) {} }
    if (!skip) show(t || (['squad', 'dash', 'board', 'logs'].includes(tab) ? tab : firstTab())); /* 전투 화면·비교 화면에서 닫았으면 다시 열 때 첫 탭부터 */ // 처음엔 공격대부터 (못 보면 내 기록)
  }

  /* ---------- 공략 페이지 오른쪽: 이 레이드의 내 트라이 ---------- */
  let tp = null;
  const normEn = s => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9()]+/g, ' ').trim();
  function triesFor(raid) {
    const en = normEn(raid.en), nm = String(raid.name || '').replace(/\s*(토벌전|수렵전)$/, '');
    const out = [];
    (reps || []).forEach(r => (r.fights || []).forEach(f => {
      if (!f.encounterID) return;
      const zen = (f.gameZone && f.gameZone.name) || '', zk = koZone(zen, [f.name], []).name;
      const hit = (en && normEn(zen) === en) || (en && normEn(zen) + ' (extreme)' === en && /극/.test(nm)) || zk.replace(/\s*토벌전$/, '') === nm || (nm && zk.startsWith(nm));
      if (hit) out.push({ r, f, at: r.startTime + f.startTime });
    }));
    return out.sort((a, b) => b.at - a.at);
  }
  async function trySide(id) {
    if (tp) { tp.remove(); tp = null; }
    if (!id || !gateOk() || !cfg.name) return;
    const raid = (window.JAM_RAIDS || []).find(x => x.id === id); if (!raid) return;
    tp = document.createElement('aside'); tp.className = 'rv-side';
    tp.innerHTML = `<div class="hd"><b>내 트라이</b><span>FFLogs</span><button type="button" class="fold" aria-label="접기">–</button></div><div class="bd"><p class="hint">불러오는 중…</p></div>`;
    document.body.appendChild(tp);
    tp.querySelector('.fold').addEventListener('click', () => { tp.classList.toggle('mini'); });
    try { await loadReps(); } catch (e) { tp.querySelector('.bd').innerHTML = `<p class="hint">${e.message === 'NEED_LOGIN' ? '회초리 설정에서 FFLogs 연결 필요' : '불러오기 실패'}</p>`; return; }
    if (!tp || window.JAM_VIEW !== id) return;
    const list = triesFor(raid), b = tp.querySelector('.bd');
    if (!list.length) { b.innerHTML = `<p class="hint">최근 FFLogs 기록에 「${esc(raid.name)}」 트라이가 없음.</p>`; return; }
    const days = new Map(); list.forEach(x => { const k = new Date(x.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }); if (!days.has(k)) days.set(k, []); days.get(k).push(x); });
    const sc = window.JamFight ? window.JamFight.scores() : {};
    b.innerHTML = `<button type="button" class="cmpall">트라이 ${list.length}번 비교하기 →</button>` + [...days.entries()].map(([d, arr]) => `<div class="day"><p>${esc(d)} <span>${arr.length}번 · ${arr.some(x => x.f.kill) ? '클리어' : '최고 ' + Math.min(...arr.map(x => x.f.fightPercentage != null ? x.f.fightPercentage : 100)).toFixed(1) + '%'}</span></p>${arr.map(x => { const s = sc[x.r.code + ':' + x.f.id]; return `<button type="button" class="t ${x.f.kill ? 'kill' : 'wipe'}" data-o="${esc(x.r.code)}:${x.f.id}"><b>${x.f.kill ? '클리어' : (x.f.fightPercentage != null ? x.f.fightPercentage.toFixed(1) + '%' : '전멸')}</b><span>${new Date(x.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} · ${mmss(x.f.endTime - x.f.startTime)}</span>${s ? `<i class="g-${s.grade}">${s.score}</i>` : ''}</button>`; }).join('')}</div>`).join('');
    b.querySelectorAll('[data-o]').forEach(el => el.addEventListener('click', () => { const [c, f] = el.dataset.o.split(':'); open(null, true); openFight(c, +f); }));
    b.querySelector('.cmpall').addEventListener('click', () => { open(null, true); openCompare(raid.name, raid.name, list.slice().sort((a, c) => a.at - c.at)); });
  }
  addEventListener('jam:view', e => trySide(e.detail && e.detail.id));
  function setErr(m) { const e = bd && bd.querySelector('.err'); if (e) e.textContent = m; }
  let pulledOnce = false;
  function show(t) {
    if (dlg) dlg.classList.remove('hdh');
    if (window.JamVisitor && window.JamVisitor.on && t !== 'squad') t = 'squad';
    if (window.JamAuth && window.JamAuth.active) t = window.JamAuth.fixTab('review', t); // 계정 모드: 숨긴 탭이면 볼 수 있는 탭으로
    if (!pulledOnce && window.JamFight && window.JamFight.pull) { pulledOnce = true; window.JamFight.pull().then(n => { if (n && tab === t && t !== 'live' && t !== 'set') show(tab); }); }
    const prevTab = tab; tab = t; dlg.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === (t === 'live' ? 'set' : t))));
    crumb([]); moveUl();
    if (prevTab !== t && dlg.open && bd.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const ord = ['squad', 'dash', 'board', 'logs', 'set', 'live'], dir = ord.indexOf(t) < ord.indexOf(prevTab) ? -1 : 1; bd.scrollTop = 0; requestAnimationFrame(() => bd.animate([{ opacity: 0, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.9,.3,1)' })); const tt = dlg.querySelector('.rv-ttl .tn'); if (tt && tt.animate) tt.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
    if (t === 'live') { // 실시간은 설정 안쪽 (← 설정으로 돌아감)
      bd.innerHTML = '<div class="row" style="margin:0 0 12px"><button type="button" class="dbtn lvbk">← 설정</button></div><div class="lvh"></div>';
      bd.querySelector('.lvbk').addEventListener('click', () => show('set'));
      if (window.JamLive) window.JamLive.render(bd.querySelector('.lvh')); else bd.querySelector('.lvh').innerHTML = '<p class="hint">실시간 모듈을 못 불러옴</p>'; }
    else if (t === 'board') { if (window.JamHub && window.JamHub.renderBoard) window.JamHub.renderBoard(bd); else bd.innerHTML = '<p class="hint">전략게시판을 못 불러옴</p>'; }
    else if (t === 'set') renderSet(); else if (t === 'notes') renderNotes(); else if (t === 'dash') renderDash(); else if (t === 'squad') renderSquad(); else renderLogs();
  }

  function renderSet() {
    const t = lsGet(TOK, null);
    bd.innerHTML = `<h3 style="margin:0 0 4px">실시간</h3><p class="hint">ACT로 지금 하는 전투를 실시간으로 봐요.</p><div class="row"><button type="button" class="dbtn golive">📡 실시간 열기</button></div>
      <h3 style="margin:18px 0 4px">공대원 명단</h3><p class="hint">대시보드 「누구」·공대 비교·주간 리포트에 쓰는 이름이에요 (게임 캐릭터 이름 그대로, 쉼표나 줄바꿈으로 구분). ${A().on ? '저장하면 공격대 데이터에 함께 저장돼서 모든 PC와 방문자 화면에 같은 명단이 보여요.' : '관리자가 저장한 공격대 명단을 보여 드려요. 여기서 고치면 이 PC에서만 바뀌어요.'}</p>
      <div class="row" style="gap:8px;align-items:flex-start"><textarea class="memtx" style="flex:1;min-height:60px;font:inherit;font-size:14px;padding:8px 10px;border-radius:10px;border:1px solid var(--line,#dddbe2)">${esc((window.JamLive ? window.JamLive.members() : []).join(', '))}</textarea><button type="button" class="dbtn memsv">저장</button></div><p class="hint memmsg"></p>
      <h3 style="margin:18px 0 4px">FFLogs 연결</h3>
      <p class="hint">① <a href="${FF}/api/clients" target="_blank" rel="noopener">fflogs.com/api/clients</a> 에서 클라이언트 만들기 · Redirect URL 에 <code>${esc(redirect())}</code> 그대로 넣기<br>
      ② 비공개 로그도 보려면 <b>Public Client</b>(PKCE) 체크 → Client ID 만 넣고 "FFLogs 로그인"<br>
      ③ 공개 로그만이면 Client ID + Secret 을 넣어도 됨(이 브라우저에만 저장)</p>
      <div class="grid" style="margin-top:12px">
        <label>Client ID<input name="id" value="${esc(cfg.id)}" autocomplete="off"></label>
        <label>Client Secret (선택)<input name="secret" type="password" value="${esc(cfg.secret)}" autocomplete="off"></label>
        <label>캐릭터 이름<input name="name" value="${esc(cfg.name)}" placeholder="예: 우연히살았네"></label>
        <label>서버<select name="server">${SERVERS.map(([v, n]) => `<option value="${v}" ${cfg.server === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <div class="row"><button type="button" class="pri save">저장</button><button type="button" class="login">FFLogs 로그인</button><button type="button" class="out">연결 끊기</button>
      <span class="hint">${t && t.exp > Date.now() ? (t.user ? '내 계정으로 연결됨' : '키로 연결됨') : '연결 안 됨'}</span></div>
      <p class="hint rl">FFLogs 사용량 확인 중…</p><p class="hint"><span class="cc">저장된 전투 데이터 확인 중…</span> <button type="button" class="ccl" style="padding:3.75px 10px 2.25px;font-size:12px">저장 데이터 비우기</button></p><div class="err" aria-live="polite"></div>`;
    gql('query{rateLimitData{limitPerHour pointsSpentThisHour pointsResetIn}}').then(d => { const x = d.rateLimitData, el = bd.querySelector('.rl'); if (el && x) el.textContent = `FFLogs 사용량: 이번 1시간 ${Math.round(x.pointsSpentThisHour)} / ${x.limitPerHour} 포인트 · ${Math.ceil(x.pointsResetIn / 60)}분 뒤 초기화`; }).catch(e => { const el = bd.querySelector('.rl'); if (el) el.textContent = e.message === 'RATE' ? 'FFLogs 사용량 한도를 다 씀 (1시간 안에 풀림)' : ''; });
    window.JamFFCache.count().then(n => { const el = bd.querySelector('.cc'); if (el) el.textContent = `이 브라우저에 저장된 전투 데이터 ${n || 0}개 (다시 열 때 FFLogs 사용량 0)`; });
    bd.querySelector('.golive').addEventListener('click', () => show('live'));
    // 공격대 데이터의 명단을 읽어 오면 칸을 새로 채움 (그사이 손대지 않았을 때만)
    if (window.JamLive && window.JamLive.sqLoad) { const tx = bd.querySelector('.memtx'), v0 = tx.value; window.JamLive.sqLoad().catch(() => null).then(() => { if (tx.isConnected && tx.value === v0 && document.activeElement !== tx) tx.value = window.JamLive.members().join(', '); }); }
    bd.querySelector('.memsv').addEventListener('click', async () => { const v = bd.querySelector('.memtx').value.split(/[,\n]+/).map(x => x.trim()).filter(Boolean), msg = bd.querySelector('.memmsg');
      if (!window.JamLive || !window.JamLive.setMembers) { lsSet('jamkeon.live.members', v); msg.textContent = `이 PC에 저장했어요 · ${v.length}명`; return; }
      msg.textContent = '저장하는 중이에요…'; const r = await window.JamLive.setMembers(v);
      msg.textContent = !r.shared ? `이 PC에 저장했어요 · ${v.length}명` : r.ok ? `공격대 데이터에 저장했어요 · ${v.length}명 · 방문자 화면 반영까지 1~2분` : `이 PC에는 저장했지만 공격대 데이터 저장은 실패했어요 · 잠시 뒤 자동으로 다시 저장해요`; });
    bd.querySelector('.ccl').addEventListener('click', async () => { if (!await JamUI.confirm('저장된 전투 데이터를 비울까?\n다음에 열 때 FFLogs 에서 다시 받아옴.', { ok: '비우기' })) return; await window.JamFFCache.clear(); renderSet(); });
    const val = n => bd.querySelector(`[name=${n}]`).value.trim();
    const keep = () => { cfg = { id: val('id'), secret: val('secret'), name: val('name'), server: val('server'), region: 'KR' }; lsSet(LS, cfg); };
    bd.querySelector('.save').addEventListener('click', () => { keep(); lsSet(TOK, null); show('logs'); });
    bd.querySelector('.login').addEventListener('click', () => { keep(); if (!cfg.id) { setErr('Client ID 를 넣어야 함'); return; } startPkce(); });
    bd.querySelector('.out').addEventListener('click', () => { lsSet(TOK, null); renderSet(); });
  }

  let view = 'zone', reps = null;
  let { lfType = '전체', lfPer = 'all', lfFrom = '', lfTo = '' } = lsGet('jamkeon.review.lf', {});
  if (lfType === '필드') lfType = '전체'; // 필드(잡몹) 기록은 분석 의미가 없어서 안 보임
  // 기간 필터: [시작, 끝) 밀리초
  function lfRange() {
    const now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
    if (lfPer === '1') return [d0.getTime(), Infinity];
    if (lfPer === '7' || lfPer === '30') return [d0.getTime() - (+lfPer - 1) * 864e5, Infinity];
    if (lfPer === 'custom') { const a = lfFrom ? new Date(lfFrom + 'T00:00:00').getTime() : -Infinity, b = lfTo ? new Date(lfTo + 'T00:00:00').getTime() + 864e5 : Infinity; return [a, b]; }
    return [-Infinity, Infinity];
  }
  const inRange = t => { const [a, b] = lfRange(); return t >= a && t < b; };
  async function renderLogs(force) {
    if (!ffOn()) {
      bd.innerHTML = `<div class="err" aria-live="polite"></div><div class="list"><p class="hint">ACT 기록 불러오는 중…</p></div>
        <div class="row" style="margin-top:28px;gap:10px;align-items:center"><button type="button" class="ffon">FFLogs 기록도 보기</button><span class="hint">예전 FFLogs 기록(가루다 트라이 등)을 볼 때만 · FFLogs 사용량을 씀</span></div>`;
      bd.querySelector('.ffon').addEventListener('click', () => { lsSet(FF_KEY, true); renderLogs(); });
      mountAct(bd.querySelector('.list'), true);
      return;
    }
    bd.innerHTML = `<div class="row" style="margin:0 0 12px">
      <button type="button" class="re" style="margin-left:auto">새로고침</button><button type="button" class="ffoff">ACT 기록만 보기</button></div>
      <div class="lfil"><div class="seg" role="group" aria-label="분류">${['전체', '던전', '토벌전', '레이드'].map(k => `<button type="button" data-ty="${k}" aria-pressed="${lfType === k}">${k}</button>`).join('')}</div>
        <div class="seg" role="group" aria-label="기간">${[['all', '전체 기간'], ['1', '오늘'], ['7', '7일'], ['30', '30일'], ['custom', '직접 지정']].map(([k, n]) => `<button type="button" data-pe="${k}" aria-pressed="${lfPer === k}">${n}</button>`).join('')}</div>
        <input type="search" class="lq" placeholder="이름으로 찾기 (예: 라무)" value="${esc(lfQ)}">
        <span class="cust" ${lfPer === 'custom' ? '' : 'hidden'}><input type="date" class="d1" value="${lfFrom}"> ~ <input type="date" class="d2" value="${lfTo}"></span></div>
      <div class="err" aria-live="polite"></div><div class="list"><p class="hint">최근 전투 불러오는 중…</p></div>
      <details class="byurl"><summary class="hint">목록에 없는 로그를 주소로 열기</summary><div class="row"><input class="url" placeholder="https://www.fflogs.com/reports/AbCd1234#fight=5" style="flex:1;min-width:240px"><button type="button" class="go">열기</button></div></details>`;
    bd.querySelectorAll('[data-ty]').forEach(b => b.addEventListener('click', () => { lfType = b.dataset.ty; lsSet('jamkeon.review.lf', { lfType, lfPer, lfFrom, lfTo }); renderLogs(); }));
    bd.querySelectorAll('[data-pe]').forEach(b => b.addEventListener('click', () => { lfPer = b.dataset.pe; if (lfPer === 'custom' && !lfFrom) { lfTo = dayKey(Date.now()); lfFrom = dayKey(Date.now() - 6 * 864e5); } lsSet('jamkeon.review.lf', { lfType, lfPer, lfFrom, lfTo }); renderLogs(); }));
    const lq = bd.querySelector('.lq'); lq.addEventListener('input', () => { lfQ = lq.value.trim(); draw(); });
    bd.querySelectorAll('.cust input').forEach(inp => inp.addEventListener('change', () => { lfFrom = bd.querySelector('.d1').value; lfTo = bd.querySelector('.d2').value; lsSet('jamkeon.review.lf', { lfType, lfPer, lfFrom, lfTo }); draw(); }));
    view = 'zone'; // 로그별 보기는 뺌 (던전·레이드별만)
    bd.querySelector('.re').addEventListener('click', () => renderLogs(true));
    bd.querySelector('.ffoff').addEventListener('click', () => { lsSet(FF_KEY, false); renderLogs(); });
    bd.querySelector('.go').addEventListener('click', async () => {
      const u = bd.querySelector('.url').value.trim(); const m = u.match(/reports\/([A-Za-z0-9]+)/) || u.match(/^([A-Za-z0-9]{12,})$/);
      if (!m) { setErr('로그 주소에서 코드를 못 찾음'); return; }
      const f = u.match(/fight=(\d+)/);
      if (f) { openFight(m[1], +f[1]); return; }
      try { const r = (await gql(Q_REPORT, { c: m[1] })).reportData.report; reps = [r].concat((reps || []).filter(x => x.code !== r.code)); draw(); } catch (e) { fail(e); }
    });
    if (reps && !force) { draw(); return; }
    try { repPage = 0; repMore = true; reps = []; await fetchPage(); draw(); }
    catch (e) {
      // 목록을 못 받으면(한도 초과 등) 지금까지 열어 본 전투로 목록을 만들어 보여 줌
      const cached = e.message !== 'NEED_LOGIN' ? await window.JamFFCache.reports() : [];
      if (cached.length) { reps = cached; repMore = false; staleNote = true; draw(); const er = bd.querySelector('.err'); if (er) er.textContent = ''; }
      else fail(e);
    }
  }
  // 로그 한 쪽(40개)씩: 캐릭터가 나온 로그 + (FFLogs 로그인이면) 내가 올린 로그
  let repPage = 0, repMore = true;
  async function fetchPage() {
    repPage++;
    const all = new Map((reps || []).map(r => [r.code, r])); let more = false;
    if (cfg.name) {
      const c = (await gql(Q_CHAR, { n: cfg.name, s: cfg.server, r: cfg.region, p: repPage })).characterData.character;
      ((c && c.recentReports && c.recentReports.data) || []).forEach(r => all.set(r.code, r));
      if (c && c.recentReports && c.recentReports.has_more_pages) more = true;
      if (!c) setErr(`FFLogs 에서 "${cfg.name}" (${cfg.server}) 캐릭터를 못 찾음. 설정에서 이름·서버 확인.`);
    }
    const t = lsGet(TOK, null);
    if (t && t.user) {
      try { const u = (await gql(Q_MINE)).userData.currentUser; if (u) { const q = (await gql(Q_UREP, { u: u.id, p: repPage })).reportData.reports; (q.data || []).forEach(r => { if (!all.has(r.code)) all.set(r.code, r); }); if (q.has_more_pages) more = true; } } catch (e) {}
    }
    repMore = more;
    reps = [...all.values()].sort((a, b) => b.startTime - a.startTime);
  }
  let lfQ = '';
  function drawFoot() {
    const l = bd.querySelector('.list'); if (!l) return;
    const old = (reps || []).length ? new Date(Math.min(...reps.map(r => r.startTime))) : null;
    const f = document.createElement('div'); f.className = 'lfoot';
    if (staleNote) { const n = document.createElement('p'); n.className = 'err'; n.textContent = 'FFLogs 사용량 한도(또는 연결 문제) 때문에 마지막으로 저장해 둔 목록을 보여 주는 중. 새 트라이는 한도가 풀린 뒤 「새로고침」.'; l.prepend(n); staleNote = false; }
    f.innerHTML = `<span class="hint">FFLogs 에서 불러온 로그 ${(reps || []).length}개${old ? ` · ${old.toLocaleDateString('ko-KR')} 이후` : ''}. 찾는 전투가 없으면 → ${repMore ? '' : '더 예전 로그 없음 · '}FFLogs 에 그 로그가 올라가 있는지(업로드·공개 여부) 확인</span>${repMore ? '<button type="button" class="more">더 예전 로그 불러오기</button>' : ''}`;
    l.appendChild(f);
    const b = f.querySelector('.more');
    if (b) b.addEventListener('click', async () => { b.disabled = true; b.textContent = '불러오는 중…'; try { await fetchPage(); draw(); } catch (e) { fail(e); } });
  }
  function draw() {
    drawMain(); drawFoot();
    // ACT 실시간 기록을 내 기록 맨 위에 묶어서 (누르면 실시간 탭에서 그 전투 열기)
    const l = bd && bd.querySelector('.list');
    mountAct(l);
  }
  function drawMain() { if (view === 'rep') drawReports((reps || []).filter(r => (r.fights || []).some(f => inRange(r.startTime + f.startTime)))); else drawZones(reps); }
  /* 지역 이름(영문 → 한섭). FFLogs 는 보스·몬스터 이름은 한국어로 주지만 지역 이름은 영어로 줌 */
  const ZONE_KO = {
    'Sastasha': '사스타샤 침식 동굴', 'The Tam-Tara Deepcroft': '탐타라 묘소', 'Copperbell Mines': '구리종 광산', 'Halatali': '할라탈리 수련장', 'The Thousand Maws of Toto-Rak': '토토라크 감옥', 'Haukke Manor': '하우케타 별궁',
    "Brayflox's Longstop": '브레이플록스의 야영지', 'The Sunken Temple of Qarn': '카른의 무너진 사원', 'The Stone Vigil': '돌방패 경계초소', 'Dzemael Darkhold': '제멜 요새', 'The Aurum Vale': '금빛 골짜기', "The Wanderer's Palace": '방랑자의 궁전',
    'Castrum Meridianum': '카스트룸 메리디아눔', 'The Praetorium': '마도성 프라이토리움', 'Amdapor Keep': '옛 암다포르 성', 'Pharos Sirius': '시리우스 대등대', 'The Sirensong Sea': '세이렌 해', 'The Ridorana Lighthouse': '리도라나 대등대',
    "Saint Mocianne's Arboretum": '성 모샨 식물원', 'The Aery': '용의 둥지', 'The Vault': '성 이슈가르드 교황청', 'The Great Gubal Library': '구브라 환상도서관', 'Sohm Al': '솜 알', 'The Dusk Vigil': '어스름 요새',
    'Central Thanalan': '중부 다날란', 'Western Thanalan': '서부 다날란', 'Eastern Thanalan': '동부 다날란', 'Southern Thanalan': '남부 다날란', 'Northern Thanalan': '북부 다날란',
    'Central Shroud': '검은장막 숲 중부삼림', 'East Shroud': '검은장막 숲 동부삼림', 'South Shroud': '검은장막 숲 남부삼림', 'North Shroud': '검은장막 숲 북부삼림',
    'Middle La Noscea': '중부 라노시아', 'Lower La Noscea': '저지 라노시아', 'Eastern La Noscea': '동부 라노시아', 'Western La Noscea': '서부 라노시아', 'Upper La Noscea': '고지 라노시아', 'Outer La Noscea': '외지 라노시아',
    'Coerthas Central Highlands': '커르다스 중앙고지', 'Coerthas Western Highlands': '커르다스 서부고지', 'Mor Dhona': '모르도나',
    'The Sea of Clouds': '아발라시아 구름바다', 'Azys Lla': '아지스 라', 'The Dravanian Forelands': '고지 드라바니아', 'The Dravanian Hinterlands': '저지 드라바니아', 'The Churning Mists': '드라바니아 구름바다',
    'The Fringes': '기라바니아 변경지대', 'The Peaks': '기라바니아 산악지대', 'The Lochs': '기라바니아 호반지대', 'The Ruby Sea': '홍옥해', 'Yanxia': '얀샤', 'The Azim Steppe': '아지무 대초원',
    'Lakeland': '레이크랜드', 'Kholusia': '콜루시아 섬', 'Amh Araeng': '아므 아랭', 'Il Mheg': '일 메그', "The Rak'tika Greatwood": '라케티카 대삼림', 'The Tempest': '템페스트',
    'Labyrinthos': '라비린토스', 'Thavnair': '사베네어 섬', 'Garlemald': '갈레말드', 'Mare Lamentorum': '비탄의 바다', 'Elpis': '엘피스', 'Ultima Thule': '울티마 툴레'
  };
  const RAID_RX = /(Ridorana|Rabanastre|Orbonne|Omega|Deltascape|Sigmascape|Alphascape|Gates of Pandaemonium|Mythic|Aloalo|Alexander|Deltascape|Sigmascape|Alphascape|Eden|Pandaemonium|Arcadion|Bahamut|Coil|Labyrinth of the Ancients|Syrcus|World of Darkness|Void Ark|Weeping City|Dun Scaith|Royal City|Orbonne|Copied Factory|Puppets|Tower at Paradigm|Aglaia|Euphrosyne|Thaleia|Jeuno)/i;
  function koZone(en, bosses, trash) {
    const hard = /\s*\(Hard\)\s*$/i.test(en), base = en.replace(/\s*\((Hard|Extreme|Savage)\)\s*$/i, '');
    const ext = /\(Extreme\)/i.test(en), sav = /\(Savage\)/i.test(en);
    const multi = bosses.length === 1 && /\s\/\s/.test(bosses[0]);  // 한 전투에 보스가 여럿(마도성 등) → 토벌전 아님
    let type = !bosses.length ? '필드' : RAID_RX.test(en) ? '레이드' : bosses.length >= 2 || multi ? '던전' : '토벌전';
    let name = ZONE_KO[base] ? ZONE_KO[base] + (hard ? '(어려움)' : '') : '';
    if (!name) {
      if (type === '토벌전') name = (ext ? '극 ' : '') + bosses[0] + ' 토벌전';
      else if (type === '필드') name = '필드 · ' + trash.slice(0, 2).join(', ') + (trash.length > 2 ? ' 외' : '');
      else name = (multi ? bosses[0].split(/\s*\/\s*/).slice(-1)[0] + ' 외' : bosses.join(' → ')) + (sav ? ' (영웅)' : '');
    }
    return { name, type };
  }
  window.JamZoneKo = (en, boss) => koZone(en || '', boss ? [boss] : [], []).name;
  const when = t => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  function fightBtn(r, f) {
    const b = document.createElement('button'); b.type = 'button';
    const at = r.startTime + f.startTime;
    if (!f.encounterID) { b.className = 'trash'; b.innerHTML = `<b>${esc(f.name)}</b><span>${mmss(f.endTime - f.startTime)} · ${when(at)}</span>`; }
    else { b.className = f.kill ? 'kill' : 'wipe'; b.innerHTML = `<b>${f.kill ? '클리어' : (f.fightPercentage != null ? f.fightPercentage.toFixed(1) + '%' : '전멸')} · ${mmss(f.endTime - f.startTime)}</b><span>${when(at)}</span>`; }
    b.title = f.name; b.addEventListener('click', () => openFight(r.code, f.id)); return b;
  }
  // 던전·레이드(전투 지역) 하나 = 카드 하나. 안에 보스별 트라이, 잡몹은 접어 둠
  const openCards = new Set();
  function drawZones(list) {
    const l = bd.querySelector('.list');
    const zones = new Map();
    (list || []).forEach(r => (r.fights || []).forEach(f => {
      if (!inRange(r.startTime + f.startTime)) return;
      const zn = (f.gameZone && f.gameZone.name) || (r.zone && r.zone.name) || '기타', key = (f.gameZone && f.gameZone.id) || zn;
      if (!zones.has(key)) zones.set(key, { en: zn, last: 0, first: Infinity, bosses: new Map(), trash: [] });
      const z = zones.get(key), at = r.startTime + f.startTime; z.last = Math.max(z.last, at); z.first = Math.min(z.first, at);
      if (f.encounterID) { if (!z.bosses.has(f.name)) z.bosses.set(f.name, []); z.bosses.get(f.name).push({ r, f, at }); }
      else z.trash.push({ r, f, at });
    }));
    if (!zones.size) { l.innerHTML = `<p class="hint">${lfPer !== 'all' ? '이 기간에 전투 기록 없음.' : '최근 전투 기록 없음. FFLogs 에 로그가 올라가 있는지, 설정의 캐릭터 이름·서버를 확인.'}</p>`; return; }
    const all = [...zones.values()].map(z => {
      const bossOrder = [...z.bosses.entries()].sort((a, b) => Math.min(...a[1].map(x => x.at)) - Math.min(...b[1].map(x => x.at))).map(e => e[0]);
      return Object.assign(z, koZone(z.en, bossOrder, [...new Set(z.trash.map(x => x.f.name))]), { bossOrder });
    }).filter(z => z.type !== '필드' && (lfType === '전체' || z.type === lfType) && (!lfQ || [z.name, z.en, ...z.bossOrder, ...z.trash.map(x => x.f.name)].some(t => String(t).toLowerCase().includes(lfQ.toLowerCase())))).sort((a, b) => b.last - a.last);
    if (!all.length) { l.innerHTML = `<p class="hint">「${lfType}」 기록이 이 기간에 없음.</p>`; return; }
    const duties = all.filter(z => z.type !== '필드'), fields = all.filter(z => z.type === '필드');
    l.innerHTML = `<div class="dgrid"></div>${fields.length ? `<h3 class="sec">필드 · 잡몹 <small>${fields.length}곳</small></h3><div class="dgrid small"></div>` : ''}`;
    const card = (z, small) => {
      const pulls = [...z.bosses.values()].flat(), kills = pulls.filter(x => x.f.kill).length;
      const c = document.createElement('article'); c.className = 'duty t-' + z.type;
      const key = 'z:' + z.en, isOpen = openCards.has(key);
      const bestAll = pulls.length ? (kills ? '클리어' : '최고 ' + Math.min(...pulls.map(x => x.f.fightPercentage != null ? x.f.fightPercentage : 100)).toFixed(1) + '%') : '';
      const zi = window.JamZoneImg && window.JamZoneImg(z.name); if (zi) { c.classList.add('hasimg'); if (window.JamTint) window.JamTint(c, zi); }
      if (isOpen) c.classList.add('open');
      c.innerHTML = `<button type="button" class="dtop" aria-expanded="${isOpen}">${zi ? `<div class="dimg" style="background-image:url('${zi}')"></div>` : ''}<header><span class="badge">${z.type}</span><span class="when">${when(z.last)}</span></header>
        <h4>${esc(z.name)}</h4>
        <p class="stat">${pulls.length ? `보스전 <b>${pulls.length}</b>번 · 클리어 <b>${kills}</b>번` : ''}${z.trash.length ? `${pulls.length ? ' · ' : ''}잡몹 <b>${z.trash.length}</b>번` : ''}${bestAll && !kills ? ` · <b>${bestAll}</b>` : ''}</p>
        <span class="more2">${isOpen ? '접기 ▲' : '펼치기 ▼'}</span></button><div class="dbody" ${isOpen ? '' : 'hidden'}></div>`;
      const body = c.querySelector('.dbody');
      c.querySelector('.dtop').addEventListener('click', () => { const o = !c.classList.contains('open'); window.JamFold ? window.JamFold(body, o, c) : (body.hidden = !o); c.querySelector('.dtop').setAttribute('aria-expanded', String(o)); c.querySelector('.more2').textContent = o ? '접기 ▲' : '펼치기 ▼'; if (o) openCards.add(key); else openCards.delete(key); });
      z.bossOrder.forEach(bn => {
        const arr = z.bosses.get(bn).sort((a, b) => b.at - a.at);
        const best = arr.some(x => x.f.kill) ? '클리어' : '최고 ' + Math.min(...arr.map(x => x.f.fightPercentage != null ? x.f.fightPercentage : 100)).toFixed(1) + '%';
        const box = document.createElement('div'); box.className = 'boss';
        box.innerHTML = `<div class="bh"><b>${esc(bn)}</b><span>${arr.length}번 · ${best}</span></div>${arr.length >= 2 ? `<button type="button" class="cmpb">트라이 ${arr.length}번 비교하기 →</button>` : ''}<div class="fights"></div>`;
        const cb = box.querySelector('.cmpb'); if (cb) cb.addEventListener('click', () => openCompare(z.name, bn, arr.slice().sort((a, b) => a.at - b.at)));
        arr.forEach(x => box.querySelector('.fights').appendChild(fightBtn(x.r, x.f)));
        body.appendChild(box);
      });
      if (z.trash.length) {
        const d = document.createElement('details'); d.className = 'tr'; if (small) d.open = true;
        d.innerHTML = `<summary>잡몹 ${z.trash.length}번</summary><div class="fights"></div>`;
        z.trash.sort((a, b) => a.at - b.at).forEach(x => d.querySelector('.fights').appendChild(fightBtn(x.r, x.f)));
        body.appendChild(d);
      }
      return c;
    };
    const g1 = l.querySelector('.dgrid'); duties.forEach(z => g1.appendChild(card(z)));
    if (!duties.length) g1.innerHTML = '<p class="hint">최근 던전·레이드 기록 없음.</p>';
    const g2 = l.querySelector('.dgrid.small'); if (g2) fields.forEach(z => g2.appendChild(card(z, 1)));
  }
  // ACT 실시간 기록 묶음 (FFLogs 가 안 될 때도 보이게)
  const openAct = (id, m, who) => { tab = 'fight'; dlg.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === 'logs'))); window.JamLive.setBack(() => show('logs')); window.JamLive.openIn(bd, id, m, who); };
  // 공격대 탭: 내가 담아 둔 ACT 전투만
  function renderSquad() {
    if (!window.JamLive || !window.JamLive.mountSummary) { bd.innerHTML = '<p class="hint">ACT 모듈을 못 불러옴</p>'; return; }
    bd.innerHTML = '<div class="list"><p class="hint">불러오는 중…</p></div>';
    const go = (id, m, who) => { tab = 'fight'; dlg.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === 'squad'))); window.JamLive.setBack(() => show('squad')); window.JamLive.openIn(bd, id, m, who); };
    window.JamLive.mountSummary(bd.querySelector('.list'), go, { only: 1, sq: 1 });
  }
  const mountAct = (l, only) => { if (l && window.JamLive && window.JamLive.mountSummary) window.JamLive.mountSummary(l, openAct, { only }); };
  // FFLogs 는 사용량 제한이 있어서 기본은 ACT 기록만. 버튼으로 켤 때만 FFLogs 목록을 불러옴
  const FF_KEY = 'jamkeon.review.ffOn', ffOn = () => lsGet(FF_KEY, false);
  function fail(e) {
    setTimeout(() => mountAct(bd.querySelector('.list')), 0);
    if (e.message === 'RATE') { setErr('FFLogs 사용량 한도(1시간 단위)를 다 썼음. 보통 1시간 안에 풀림. 설정 탭에서 남은 양 확인 가능.'); const l = bd.querySelector('.list'); if (l) l.innerHTML = ''; return; }
    if (e.message === 'NEED_LOGIN') { bd.querySelector('.list').innerHTML = '<p class="hint">FFLogs 기록을 보려면 설정 탭에서 FFLogs 연결 (이 PC에서 한 번).</p>'; return; }
    setErr('불러오기 실패: ' + e.message + ' (네트워크나 FFLogs 설정 확인)'); const l = bd.querySelector('.list'); if (l) l.innerHTML = '';
  }
  function drawReports(reps) {
    const l = bd.querySelector('.list');
    if (!reps || !reps.length) { l.innerHTML = '<p class="hint">최근 기록 없음.</p>'; return; }
    l.innerHTML = '';
    reps.forEach(r => {
      const d = document.createElement('div'); d.className = 'rep';
      d.innerHTML = `<h4>${esc(r.title || r.code)}</h4><div class="meta">${new Date(r.startTime).toLocaleString('ko-KR')} · ${esc(r.zone ? r.zone.name : '')} · <a href="${FF}/reports/${esc(r.code)}" target="_blank" rel="noopener">FFLogs</a></div><div class="fights"></div>`;
      const fw = d.querySelector('.fights');
      (r.fights || []).forEach(f => { const b = fightBtn(r, f); b.insertAdjacentText('afterbegin', f.name + ' '); fw.appendChild(b); });
      if (!(r.fights || []).length) fw.innerHTML = '<span class="meta">보스 전투 없음</span>';
      l.appendChild(d);
    });
  }

  /* ---------- 트라이 비교: 같은 보스의 트라이들을 나란히 ---------- */
  let cmpCtx = null;
  /* ACT 기록 트라이 비교 — FFLogs 비교와 같은 화면. 트라이마다 점수(파티원 전원)를 ACT 원본으로 계산해서 이 PC에 저장 */
  // 점수 보기 권한(계정 모드): 공대원은 자기 점수만 — 모든 점수 표시는 이 함수를 거쳐요
  const seeSc = n => !window.JamAuth || !window.JamAuth.seeScore || window.JamAuth.seeScore(n);
  const meNow = () => (window.JamAuth && window.JamAuth.active && !window.JamAuth.isOwner() && window.JamAuth.myName) ? window.JamAuth.myName() : null;
  const myRow = s => !!s && (s.party && s.party.length ? s.party.some(p => p.me && seeSc(p.name)) : seeSc(s.meN || ''));
  const ACT_CMP = 'jamkeon.act.cmp4'; // 해석기·이름 고칠 때 올리면 트라이 비교 점수를 새로 계산
  async function compareAct(zone, pulls, from) {
    tab = 'cmp'; dlg.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const arr = pulls.map(p => ({ act: 1, month: p.month, at: p.start, deaths: p.deaths, r: { code: p.id }, f: { id: 1, kill: p.result === 'kill', fightPercentage: p.result === 'kill' ? 0 : (p.bossPct != null ? p.bossPct : null), startTime: 0, endTime: p.dur } }));
    const C = cmpCtx = { zone, boss: zone, arr, act: 1 };
    const cache = lsGet(ACT_CMP, {}), SV = actV(), MN = meNow(), okC = c => !!(c && c.sv === SV && (MN == null || c.meN === MN)); // 계정 모드: 「나」가 바뀌면 다시 // 점수 규칙 버전이 다른 예전 계산은 다시
    const rowsOf = () => arr.map((x, i) => ({ i: i + 1, x, s: okC(cache[x.r.code]) ? cache[x.r.code] : null }));
    // 보던 판이 있으면 위 메뉴(트라이 비교 · 전투 리포트 · 개인 코칭)를 그대로 보여 줌 → 언제든 그 판으로 돌아감
    const modeBar = from ? `<div class="jf" style="padding:0;margin:0 0 12px"><div class="jmode" role="group" aria-label="보기"><button type="button" aria-pressed="true">📊 트라이 비교<small>${from.all ? '이 목록의 트라이 전부' : '공격대에 담은 판만'}</small></button>${window.JamFB ? '<button type="button" data-fm="fb" aria-pressed="false">🏫 파티 피드백<small>칭찬스티커 · 오답노트</small></button>' : ''}<button type="button" data-fm="party" aria-pressed="false">🛡 전투 리포트<small>파티 전체</small></button><button type="button" data-fm="coach" aria-pressed="false">🎯 개인 코칭<small>당신을 위한 피드백</small></button></div></div>` : '';
    const HD = from && window.JamFight && window.JamFight.cmpHead && String(window.JamFight.cmpHead.id) === String(from.id) ? window.JamFight.cmpHead : null;
    const headH = HD ? `<div class="jf jfh" style="padding:0">${HD.top}${HD.pick}<div class="hrow">${HD.mode}</div></div>` : `<div class="row ctop" style="margin:0 0 12px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px"><button type="button" class="back">← 기록으로</button></div>${modeBar}`;
    bd.innerHTML = `<div class="cmp${from ? ' cmpj' : ''}">${headH}
      <div class="dbar"><span class="prog hint"></span></div><div class="cbody"></div></div>`;
    bd.querySelector('.back').addEventListener('click', () => show('logs'));
    if (HD) {
      const hj = bd.querySelector('.jfh');
      hj.querySelectorAll('.jshr,.jppt').forEach(x => x.remove());
      const jm = hj.querySelector('.jmode'); jm.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.classList.contains('jcmp'))));
      const goMode = (b, m) => { if (window.JamFight.glassMove) { jm.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); window.JamFight.glassMove(jm, b); } cmpCtx = null; tab = 'fight'; window.JamLive.setBack(() => show('logs')); window.JamLive.openIn(bd, from.id, from.month, from.who, m); };
      jm.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => goMode(b, b.dataset.mode)));
      { const ind = jm.querySelector('.jind'), on = jm.querySelector('.jcmp'); if (ind && on) { ind.style.transition = 'none'; const fit = () => { if (window.JamFight.glassMove) window.JamFight.glassMove(jm, on); }; fit(); requestAnimationFrame(() => { fit(); requestAnimationFrame(() => { ind.style.transition = ''; }); }); setTimeout(fit, 350); } }
      const P = HD.P; hj.querySelectorAll('[data-pr]').forEach(b => b.addEventListener('click', () => { const g = P && P.R[+b.dataset.pr]; if (!g || b.getAttribute('aria-pressed') === 'true') return; const x = g.list[g.list.length - 1]; cmpCtx = null; tab = 'fight'; window.JamLive.setBack(() => show('logs')); window.JamLive.openIn(bd, x.id, x.m, from.who, 'cmp'); }));
    }
    if (window.JamFight && window.JamFight.glass) window.JamFight.glass(bd.querySelector('.jmode'));
    bd.querySelectorAll('[data-fm]').forEach(b => b.addEventListener('click', () => { if (window.JamFight.glassMove) { bd.querySelectorAll('.jmode button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); window.JamFight.glassMove(bd.querySelector('.jmode'), b); } cmpCtx = null; tab = 'fight'; window.JamLive.setBack(() => show('logs')); window.JamLive.openIn(bd, from.id, from.month, from.who, b.dataset.fm); }));
    const pg = bd.querySelector('.prog');
    drawCompare(rowsOf());
    const todo = arr.filter(x => !okC(cache[x.r.code]));
    for (let k = 0; k < todo.length; k++) {
      if (cmpCtx !== C) return;
      if (pg) pg.textContent = `점수 계산 중 ${k + 1} / ${todo.length}…`;
      const x = todo[k];
      try {
        const sum = await window.JamLive.getSum(x.r.code, x.month);
        const meN = MN != null ? MN : ((sum.players || []).find(p => p.me) || {}).name || sum.me || '';
        const y = await window.JamFight.scoreAct(sum, meN); // 대시보드·전투 화면과 같은 계산 경로
        if (y) { if (MN != null) y.meN = MN; cache[x.r.code] = y; }
      } catch (e) {}
      if (k % 3 === 2 || k === todo.length - 1) { lsSet(ACT_CMP, cache); if (cmpCtx === C) drawCompare(rowsOf()); }
    }
    if (pg) pg.textContent = '';
  }
  // 클리어 판 세분: 파티 사망 수(파티 인원 대비)로 완벽 / 무난 / 간신히
  function clearTag(deaths, size) {
    if (deaths == null) return { t: '클리어', c: 'k' };
    const r = deaths / Math.max(1, size || 8);
    return deaths === 0 ? { t: '완벽 클리어', c: 'k nail' } : r <= 0.25 ? { t: '무난 클리어', c: 'k' } : { t: '간신히 클리어', c: 'k close' };
  }
  async function openCompare(zone, boss, arr) {
    tab = 'cmp'; cmpCtx = { zone, boss, arr, a: null, b: null };
    dlg.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    renderCompare();
  }
  async function renderCompare(run, after) {
    const C = cmpCtx; if (!C) return; const { boss, zone } = C;
    const sc = window.JamFight.scores();
    const rows = C.arr.map((x, i) => ({ i: i + 1, x, s: (sc[x.r.code + ':' + x.f.id] && sc[x.r.code + ':' + x.f.id].v >= 3) ? sc[x.r.code + ':' + x.f.id] : null }));
    const todo = rows.filter(r => !r.s), stale = rows.filter(r => r.s && r.s.v < 4);  // stale: 예전 방식 점수 → 저장된 원본으로 조용히 다시 계산
    bd.innerHTML = `<div class="cmp"><div class="row ctop" style="margin:0 0 12px"><button type="button" class="back">← 기록으로</button></div>
      ${todo.length ? `<div class="dbar"><span class="hint">아직 분석하지 않은 트라이 ${todo.length}개가 있어요 (파티원 전원 점수까지 · 트라이당 몇 초)</span><button type="button" class="dbtn runc">${run ? '분석 중…' : '전부 분석하기'}</button><span class="prog hint"${C.msg ? ' style="color:#d6113f;font-weight:700"' : ''}>${esc(C.msg || '')}</span></div>` : ''}
      <div class="cbody"></div></div>`;
    bd.querySelector('.back').addEventListener('click', () => show('logs'));
    const rb = bd.querySelector('.runc');
    const runAll = async (onlyCached) => {
      if (C.busy) { const p0 = bd.querySelector('.prog'); if (p0 && !onlyCached) p0.textContent = '이미 분석 중… 잠깐만'; return; }
      C.msg = '';
      let list = todo;
      if (onlyCached) { list = []; for (const t of todo.concat(stale)) if (await window.JamFFCache.has(t.x.r.code, t.x.f.id)) list.push(t); if (!list.length) return; }
      C.busy = 1; if (rb) rb.disabled = true; const pg = bd.querySelector('.prog');
      let n = 0;
      for (let k = 0; k < list.length; k++) {
        if (cmpCtx !== C) break;
        if (pg) pg.textContent = `${k + 1}/${list.length} 분석 중…${onlyCached ? ' (저장된 데이터로 다시 계산)' : ''}`;
        try { await window.JamFight.analyzeOnly({ code: list[k].x.r.code, fid: list[k].x.f.id, gql, cfg, party: true }); n++; } catch (e) { C.msg = (e.message === 'RATE' ? 'FFLogs 사용량 한도를 다 써서 멈춤 — 1시간 안에 풀리면 다시 누르기' : e.message === 'NEED_LOGIN' ? 'FFLogs 로그인이 풀림 — 설정에서 다시 연결' : '중단: ' + e.message) + (n ? ` (그 전까지 ${n}개는 분석 완료)` : ''); break; }
      }
      C.busy = 0; if (cmpCtx === C) renderCompare(false, true);
    };
    if (rb && !run) rb.addEventListener('click', () => runAll(false));
    // 저장된 전투 원본이 있는 트라이는 열자마자 자동으로 다시 계산(FFLogs 사용량 거의 0)
    if ((todo.length || stale.length) && !C.autoDone) { C.autoDone = 1; runAll(true); }
    drawCompare(rows);
  }
  function drawCompare(rows) {
    const body = bd.querySelector('.cbody'); if (!body) return;
    const done = rows.filter(r => r.s);
    const remain = r => r.x.f.kill ? 0 : (r.x.f.fightPercentage != null ? r.x.f.fightPercentage : 100);
    const fmtT = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
    // ② 그날 트라이: 전반 vs 후반으로 나눠서 나아진 것 / 아직 부족한 것 (바로 앞 한 판보다 흐름이 보임)
    const dk = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    const lastDay = rows.length ? dk(rows[rows.length - 1].x.at) : '', dayRows = rows.filter(r => dk(r.x.at) === lastDay), DR = dayRows.length >= 2 ? dayRows : rows;
    const dayLbl = DR.length && DR === dayRows ? new Date(DR[0].x.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }) : '';
    const hz = Math.ceil(DR.length / 2), E1 = DR.slice(0, hz), E2 = DR.slice(hz);
    const better = [], worse = [];
    const avA = a => { const v = a.filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
    const pAvg = r => r.s && r.s.party && r.s.party.length ? r.s.party.reduce((a, p) => a + p.score, 0) / r.s.party.length : null;
    const pUp = r => r.s && r.s.party && r.s.party.length ? avA(r.s.party.map(p => p.up)) : null;
    const pMist = r => r.s && r.s.party ? r.s.party.reduce((a, p) => a + (p.mist || 0), 0) : (r.s ? r.s.mist : null);
    if (E2.length) {
      const cmp = (k, a, b, fmt, good, min) => { if (a == null || b == null || Math.abs(a - b) < (min || 1e-9)) return; ((b > a) === good ? better : worse).push(`${k} ${fmt(a)} → ${fmt(b)}`); };
      const bestOf = A => A.some(r => r.x.f.kill) ? 0 : Math.min(...A.map(remain));
      cmp('최고 진도(보스 남은 HP)', bestOf(E1), bestOf(E2), v => v === 0 ? '클리어' : v.toFixed(1) + '%', false, .05);
      cmp('트라이당 파티 사망', avA(E1.map(r => r.s ? r.s.partyDeaths : r.x.deaths)), avA(E2.map(r => r.s ? r.s.partyDeaths : r.x.deaths)), v => v.toFixed(1) + '번', false, .3);
      cmp('트라이당 기믹 실수(파티 합)', avA(E1.map(pMist)), avA(E2.map(pMist)), v => v.toFixed(1) + '번', false, .1);
      cmp('첫 사망 시점', avA(E1.map(r => r.s && r.s.firstDeath ? r.s.firstDeath.t : null)), avA(E2.map(r => r.s && r.s.firstDeath ? r.s.firstDeath.t : null)), v => mmss(v), true, 3000);
      cmp('파티 평균 점수', avA(E1.map(pAvg)), avA(E2.map(pAvg)), v => Math.round(v) + '점', true, 1);
      cmp('파티 GCD 적용', avA(E1.map(pUp)), avA(E2.map(pUp)), v => (v * 100).toFixed(1) + '%', true, .005);
      cmp('버틴 시간', avA(E1.map(r => r.x.f.endTime - r.x.f.startTime)), avA(E2.map(r => r.x.f.endTime - r.x.f.startTime)), v => mmss(v), true, 5000);
    }
    // 반복되는 실수: 여러 트라이에서 같은 원인으로 죽거나 같은 공격을 혼자 맞음
    const cnt = new Map(); done.filter(r => myRow(r.s)).forEach(r => { (r.s.myDeaths || []).forEach(d => cnt.set('사망 · ' + d.by, (cnt.get('사망 · ' + d.by) || 0) + 1)); (r.s.mistNames || []).forEach(m => cnt.set('혼자 맞음 · ' + m, (cnt.get('혼자 맞음 · ' + m) || 0) + 1)); });
    const rep = [...cnt.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]);
    const wipe = new Map(); done.forEach(r => { if (r.s.firstDeath) { const k = r.s.firstDeath.by; wipe.set(k, (wipe.get(k) || 0) + 1); } });
    // ③ 트라이별 표
    const cell = (r, f, good, prevR, mine) => { if (!r.s || (mine !== false && !myRow(r.s))) return '<td class="n meta">-</td>'; const v = f(r.s), pv = prevR && prevR.s ? f(prevR.s) : null; let dl = ''; if (pv != null && v != null && typeof v === 'number' && v !== pv) { const up = v > pv; dl = ` <em class="${up === good ? 'up' : 'down'}">${up ? '▲' : '▼'}</em>`; } return `<td class="n">${v == null ? '-' : typeof v === 'number' && v % 1 ? v.toFixed(1) : v}${dl}</td>`; };
    const keys = [...new Set(done.flatMap(r => (r.s.parts || []).map(p => p.k)))];
    const tag = r => { if (!r.x.f.kill) return `<span class="w">${remain(r).toFixed(1)}%</span>`; const d = r.s ? r.s.partyDeaths : r.x.deaths, t = clearTag(d, r.s && r.s.party ? r.s.party.length : 8); return `<span class="${t.c}">${t.t}</span>`; };
    const C0 = cmpCtx || {}, ct = C0.ctab || 'all', zn = String(C0.zone || C0.boss || '').replace(/\s*(토벌전|섬멸전|파괴작전|수렵전|공략전)$/, '');
    const tabsH = `<div class="ctabs" role="tablist" style="display:flex;gap:6px;margin:0 0 14px"><button type="button" role="tab" data-ct="all" aria-selected="${ct === 'all'}" style="${ctS(ct === 'all')}">📊 한눈에 비교</button><button type="button" role="tab" data-ct="aw" aria-selected="${ct === 'aw'}" style="${ctS(ct === 'aw')}">🏆 ${esc(zn)} 어워드</button></div>`;
    const bindCt = () => { body.querySelectorAll('[data-ct]').forEach(b => b.addEventListener('click', () => { if (cmpCtx) cmpCtx.ctab = b.dataset.ct; drawCompare(rows); }));
      // 검은 알약이 이전 탭 자리에서 새 탭으로 미끄러지게
      const bar = body.querySelector('.ctabs'), on = bar && bar.querySelector('[aria-selected=true]'); if (!on) return;
      const ind = document.createElement('i'); ind.className = 'ind'; bar.prepend(ind); bar.classList.add('has-ind');
      const at = el => { ind.style.left = el.offsetLeft + 'px'; ind.style.width = el.offsetWidth + 'px'; };
      const prev = ctLast && bar.querySelector(`[data-ct="${ctLast}"]`); ctLast = ct;
      if (prev && prev !== on) { ind.style.transition = 'none'; at(prev); void ind.offsetWidth; ind.style.transition = ''; requestAnimationFrame(() => at(on)); } else at(on); };
    // 어워드는 「공격대」 탭에 담아 둔 전투만 (ACT 기록)
    // 머리 카드: 제목 · 날짜·트라이 수·시간 · 한 줄 판정 · 숫자 4개(후반 값 + 전반 대비 ▲▼)
    const kills = rows.filter(r => r.x.f.kill).length, bestAll = rows.length ? (kills ? 0 : Math.min(...rows.map(remain))) : 100;
    const dOf = r => r.s ? r.s.partyDeaths : r.x.deaths, durOf = r => r.x.f.endTime - r.x.f.startTime, split = E2.length > 0;
    const ttl = String(C0.boss || C0.zone || '').replace(/\s*(토벌전|섬멸전|파괴작전|수렵전|공략전)$/, '');
    const dLbl = t => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
    const d0 = rows.length ? dLbl(rows[0].x.at) : '', d1 = rows.length ? dLbl(rows[rows.length - 1].x.at) : '';
    const meta = [d0 === d1 ? d0 : `${d0} ~ ${d1}`, `트라이 ${rows.length}번`, rows.length ? `${fmtT(rows[0].x.at)} ~ ${fmtT(rows[rows.length - 1].x.at)}` : '', !C0.act && dashFilter ? `「${dashFilter}」 전투만` : ''].filter(Boolean);
    const vd = !split ? null : better.length > worse.length ? (worse.length ? { c: 'good', t: '🌱 전반보다 후반이 좋아졌어요' } : { c: 'good', t: '🌱 전반보다 후반이 확실히 좋아졌어요' }) : worse.length > better.length ? { c: 'bad', t: '🔧 후반에 아쉬운 점이 더 많았어요' } : better.length ? { c: 'mid', t: '⚖️ 좋아진 것과 아쉬운 것이 비슷해요' } : { c: 'mid', t: '➖ 전반과 후반이 비슷해요' };
    // 작은 글씨: ▲▼ = 숫자가 오르내린 방향, 색 = 좋아졌는지(초록) 나빠졌는지(빨강)
    const dl = (now, was, fmt, good, min) => { if (!split || now == null || was == null) return ''; if (Math.abs(now - was) < (min || 1e-9)) return `<small class="kd">전반 ${fmt(was)}와 비슷</small>`; const up = now > was; return `<small class="kd ${up === good ? 'up' : 'down'}">${up ? '▲' : '▼'} 전반 ${fmt(was)}</small>`; };
    const bestOf2 = A => A.some(r => r.x.f.kill) ? 0 : Math.min(...A.map(remain));
    const pct = v => v === 0 ? '클리어' : v.toFixed(1) + '%';
    const half = (f) => split ? avA(E2.map(f)) : avA(rows.map(f)), wasH = f => split ? avA(E1.map(f)) : null, sub = split ? '<i>후반</i>' : '';
    const pNow = half(pAvg), dNow = half(dOf), tNow = half(durOf);
    const kpis = `<div class="kp">
      <div><span>${kills ? '클리어' : '최고 기록'}</span><b>${kills ? kills + '번' : rows.length ? bestAll.toFixed(1) + '%' : '-'}</b>${kills ? `<small class="kd">첫 클리어 ${rows.find(r => r.x.f.kill).i}트</small>` : split ? dl(bestAll, bestOf2(E1), pct, false, .05) : rows.length ? `<small class="kd">${rows.find(r => remain(r) === bestAll).i}트 · 보스 남은 HP</small>` : ''}</div>
      <div><span>파티 평균${sub}</span><b>${pNow != null ? Math.round(pNow) + '점' : '-'}</b>${dl(pNow, wasH(pAvg), v => Math.round(v) + '점', true, 1)}</div>
      <div><span>트라이당 사망${sub}</span><b>${dNow != null ? dNow.toFixed(1) + '번' : '-'}</b>${dl(dNow, wasH(dOf), v => v.toFixed(1) + '번', false, .3)}</div>
      <div><span>버틴 시간${sub}</span><b>${tNow != null ? mmss(tNow) : '-'}</b>${dl(tNow, wasH(durOf), v => mmss(v), true, 5000)}</div></div>`;
    const hero = `<section class="hero"><div class="hl"><h2 class="ctt">${esc(ttl)}</h2><div class="hmeta">${meta.map(esc).join(' · ')}</div>${vd ? `<div class="vpill ${vd.c}">${esc(vd.t)}</div>` : ''}</div>${kpis}</section>`;
    if (ct === 'aw') { const sq = rows.filter(r => r.x.act && window.JamLive && window.JamLive.isSq && window.JamLive.isSq({ id: r.x.r.code }));
      body.innerHTML = hero + tabsH + `<p class="hint" style="margin:0 0 10px">🏆 어워드는 「공격대」에 담아 둔 트라이만으로 뽑아요 · 이 비교 ${rows.length}판 중 ${sq.length}판이 담겨 있어요${window.JamLive && window.JamLive.canShare && window.JamLive.canShare() ? ' (「공격대」 탭 → 「＋ 전투 추가」)' : ''}</p>` + (sq.length >= 2 ? awards(sq, zn) : '<p class="hint">공격대에 담은 트라이가 2판 이상이면 시상식이 열려요.</p>'); bindCt(); return; }
    // 트라이 막대: 높이 = 보스를 깎은 양(100 − 남은 HP), 색 = 빨강 → 노랑 → 초록, 보라 점 = 파티 평균 점수. 누르면 그 트라이로
    const hueOf = r => { if (r.x.f.kill) return 140; const rm = Math.max(0, Math.min(100, remain(r))), q = Math.max(0, Math.min(1, 1 - rm / 70)); return Math.round((350 + q * 140) % 360); };
    const bestR = kills ? rows.find(r => r.x.f.kill) : rows.find(r => remain(r) === bestAll);
    const oOf = r => `${esc(r.x.r.code)}:${r.x.f.id}${r.x.act ? ':' + esc(r.x.month || '') : ''}`;
    const bars = rows.map(r => { const rm = remain(r), got = r.x.f.kill ? 100 : Math.max(0, Math.min(100, 100 - rm)), h = hueOf(r), pv = pAvg(r);
      const tt = `${r.i}트 · ${r.x.f.kill ? '클리어' : `보스 ${rm.toFixed(1)}% 남음`}${pv != null ? ` · 파티 평균 ${Math.round(pv)}점` : ''} · ${fmtT(r.x.at)}`;
      return `<button type="button" class="tbar${r.x.f.kill ? ' kill' : ''}${r === bestR ? ' best' : ''}" data-o="${oOf(r)}" title="${esc(tt)}" aria-label="${esc(tt)}"><span class="tplot"><span class="tcol" style="height:${got.toFixed(1)}%;--h:${h}"><em>${r.x.f.kill ? '클리어' : Math.round(rm) + '%<small>&nbsp;남음</small>'}</em></span>${pv != null ? `<span class="tdot" style="bottom:${Math.max(0, Math.min(100, pv)).toFixed(1)}%"></span>` : ''}</span><b>${r.i}트</b></button>`; }).join('');
    const strip = `<section class="tl"><h3 class="serif">트라이 흐름 <small>막대 = 보스를 얼마나 깎았는지 · 보라 선 = 파티 평균 점수 · 막대를 누르면 그 트라이로 가요</small></h3>
      <div class="tbars"><div class="tbrow" style="min-width:${34 + rows.length * 42}px"><div class="tax">${[100, 50, 0].map(v => `<span style="top:${100 - v}%">${v}%</span><i style="top:${100 - v}%"></i>`).join('')}</div>${bars}</div></div>
      <div class="tlg"><span><i style="background:hsl(350 80% 62%)"></i>초반 전멸</span><span><i style="background:hsl(50 90% 58%)"></i>중반</span><span><i style="background:hsl(140 55% 50%)"></i>막바지·클리어</span><span><i class="pline"></i>파티 평균 점수</span></div></section>`;
    // 전멸 원인 줄: 파티에서 처음 쓰러진 기술 (많은 순)
    const WC = [...wipe.entries()].sort((a, b) => b[1] - a[1]), wTot = WC.reduce((a, [, c]) => a + c, 0);
    const wchips = WC.length ? `<div class="wchips"><span class="wl">처음 쓰러진 원인</span>${WC.slice(0, 6).map(([k, c], j) => `<span class="wc${j ? '' : ' top'}"><b>${esc(k)}</b><i>${c}번</i></span>`).join('')}${WC.length > 6 ? `<span class="wc more">외 ${WC.length - 6}개</span>` : ''}</div>` : '';
    // 생존 타임라인: 한 줄 = 한 트라이, ✕ = 누가 쓰러진 시각, 여러 트라이에서 겹치는 구간 = 벽
    const svR = rows.filter(r => r.s), maxD = Math.max(1, ...svR.map(durOf));
    const svD = r => r.s.pDeaths || (r.s.firstDeath ? [r.s.firstDeath] : []);
    const NB = 20, bins = new Array(NB).fill(0); svR.forEach(r => { const seen = new Set(); svD(r).forEach(d => { const b = Math.min(NB - 1, Math.floor(d.t / maxD * NB)); if (!seen.has(b)) { seen.add(b); bins[b]++; } }); });
    const wb = bins.indexOf(Math.max(...bins)), wall = svR.length >= 3 && bins[wb] >= Math.max(3, Math.ceil(svR.length * .4)) ? wb : -1;
    const surv = svR.length < 2 ? '' : `<section class="sv"><h3 class="serif">생존 타임라인 <small>한 줄 = 한 트라이 · ✕ = 쓰러진 시각 · 붉은 띠 = 여러 트라이에서 쓰러짐이 몰린 구간 · 줄을 누르면 그 트라이로</small></h3>
      <div class="svw${wall >= 0 ? ' hw' : ''}">${wall >= 0 ? `<div class="svwall" style="left:calc(64px + (100% - 64px) * ${wb / NB});width:calc((100% - 64px) * ${1 / NB})"><span>벽 ${mmss(wb / NB * maxD)}~${mmss((wb + 1) / NB * maxD)}</span></div>` : ''}
      ${svR.map(r => { const dd = svD(r), w = durOf(r) / maxD * 100;
        return `<button type="button" class="svr" data-o="${oOf(r)}" aria-label="${r.i}트 · ${mmss(durOf(r))} · 쓰러짐 ${dd.length}번"><span class="svn">${r.i}트</span><span class="svt"><span class="svb${r.x.f.kill ? ' kill' : ''}" style="width:${w.toFixed(2)}%"></span>${dd.map(d => `<i style="left:${(d.t / maxD * 100).toFixed(2)}%" title="${mmss(d.t)} · ${esc(d.who || '')}${d.by ? ' · ' + esc(d.by) : ''}">✕</i>`).join('')}</span></button>`; }).join('')}
      <div class="svax"><span>0:00</span><span>${mmss(maxD / 2)}</span><span>${mmss(maxD)}</span></div></div>
      ${wall >= 0 ? `<p class="hint" style="margin:8px 0 0">${bins[wb]}번의 트라이가 ${mmss(wb / NB * maxD)}~${mmss((wb + 1) / NB * maxD)} 사이에서 쓰러졌어요. 이 구간 기믹을 먼저 맞춰 보세요.</p>` : ''}</section>`;
    // 전반 → 후반: 나아진 것 / 아직 부족한 것 / 계속 반복되는 것 (카드 3장)
    const bwLi = x => { const m = String(x).match(/^(.*\S)\s+(\S+)\s*→\s*(\S+)$/); return m ? `<li><span>${esc(m[1])}</span><span class="v"><s>${esc(m[2])}</s><i>→</i>${esc(m[3])}</span></li>` : `<li><span>${esc(x)}</span></li>`; };
    const repL = rep.slice(0, 5).map(([k, c]) => `<li><span>${esc(k)}</span><span class="v">${c}트에서</span></li>`).join('');
    const flow = `<div class="fhd"><h3 class="serif">${dayLbl ? esc(dayLbl) + ' ' : ''}트라이 ${DR.length}번 <small>${split ? `전반 ${E1.length}트 → 후반 ${E2.length}트 흐름` : '트라이가 2번 이상이면 흐름이 보여요'}</small></h3>${!done.length ? `<p class="hint">${C0.act ? '점수가 아직 없어요. 계산이 끝나면 여기가 채워져요.' : '「전부 분석하기」를 누르면 점수·항목 비교가 채워져요.'}</p>` : ''}</div>
      <div class="flow3"><section class="fc g"><h4><i>🌱</i>나아진 것</h4>${better.length ? '<ul>' + better.map(bwLi).join('') + '</ul>' : '<p class="hint">눈에 띄게 달라진 건 아직 없어요</p>'}</section>
        <section class="fc b"><h4><i>🔧</i>아직 부족한 것</h4>${worse.length ? '<ul>' + worse.map(bwLi).join('') + '</ul>' : '<p class="hint">전반보다 나빠진 건 없어요 👍</p>'}</section>
        <section class="fc r"><h4><i>🔁</i>계속 반복되는 것</h4>${repL ? '<ul>' + repL + '</ul>' : '<p class="hint">여러 트라이에서 반복된 실수는 아직 없어요</p>'}</section></div>`;
    body.innerHTML = hero + tabsH + strip.replace('</section>', wchips + '</section>') + surv + flow + `
      ${partyCmp(rows)}
      <section><details class="ctd"><summary>트라이별 세부 표 <small>점수 항목 · GCD · DPS · 처음 죽은 사람 · ▲▼ = 바로 앞 트라이 대비 · 열을 누르면 그 트라이 상세</small></summary><div style="overflow-x:auto;margin-top:10px"><table class="dtab ctab">
        <tr><th></th>${rows.map(r => `<th class="n click" data-o="${esc(r.x.r.code)}:${r.x.f.id}${r.x.act ? ':' + esc(r.x.month || '') : ''}">${r.i}트<br><span class="meta">${fmtT(r.x.at)}</span></th>`).join('')}</tr>
        <tr><td>결과</td>${rows.map(r => `<td class="n">${tag(r)}</td>`).join('')}</tr>
        <tr><td>전투 시간</td>${rows.map(r => `<td class="n">${mmss(r.x.f.endTime - r.x.f.startTime)}</td>`).join('')}</tr>
        <tr><td><b>내 점수</b></td>${rows.map((r, i) => r.s && myRow(r.s) ? `<td class="n"><span class="sb g-${r.s.grade}">${r.s.score}</span>${i && rows[i - 1].s && myRow(rows[i - 1].s) ? (r.s.score > rows[i - 1].s.score ? ' <em class="up">▲</em>' : r.s.score < rows[i - 1].s.score ? ' <em class="down">▼</em>' : '') : ''}</td>` : '<td class="n meta">-</td>').join('')}</tr>
        ${keys.map(k => `<tr><td>${esc(k)}</td>${rows.map((r, i) => cell(r, s => ((s.parts || []).find(p => p.k === k) || {}).v, true, rows[i - 1])).join('')}</tr>`).join('')}
        <tr><td>GCD 적용 시간(%)</td>${rows.map((r, i) => cell(r, s => s.up != null ? +(s.up * 100).toFixed(1) : null, true, rows[i - 1])).join('')}</tr>
        <tr><td>내 사망</td>${rows.map((r, i) => cell(r, s => s.deaths, false, rows[i - 1])).join('')}</tr>
        <tr><td>기믹 실수</td>${rows.map((r, i) => cell(r, s => s.mist, false, rows[i - 1])).join('')}</tr>
        <tr><td>파티 사망</td>${rows.map((r, i) => cell(r, s => s.partyDeaths, false, rows[i - 1], false)).join('')}</tr>
        <tr><td>실전투 DPS</td>${rows.map((r, i) => cell(r, s => s.dps != null ? Math.round(s.dps) : null, true, rows[i - 1])).join('')}</tr>
        <tr><td>처음 죽은 사람</td>${rows.map(r => `<td class="n" style="white-space:normal;min-width:110px">${r.s && r.s.firstDeath ? `${mmss(r.s.firstDeath.t)} ${esc(r.s.firstDeath.who)}<br><span class="meta">${esc(r.s.firstDeath.by)}</span>` : r.s ? '-' : '<span class="meta">-</span>'}</td>`).join('')}</tr>
      </table></div></details></section>`;
    { const row = body.querySelector('.cmp .tbrow');
      const drawAvg = () => { if (!row) return; row.querySelectorAll('.tavg').forEach(x => x.remove()); const R = row.getBoundingClientRect(), pts = [...row.querySelectorAll('.tdot')].map(d => { const b = d.getBoundingClientRect(); return [(b.left + b.width / 2 - R.left).toFixed(1), (b.top + b.height / 2 - R.top).toFixed(1)]; }); if (pts.length < 2) return;
        row.insertAdjacentHTML('beforeend', `<svg class="tavg" width="${R.width}" height="${R.height}" viewBox="0 0 ${R.width} ${R.height}" aria-hidden="true"><polyline points="${pts.map(p => p.join(',')).join(' ')}"/></svg>`); };
      if (row) { requestAnimationFrame(drawAvg); try { new ResizeObserver(() => requestAnimationFrame(drawAvg)).observe(row); } catch (e) {} } }
    bindCt();
    body.querySelectorAll('[data-ptm]').forEach(b => b.addEventListener('click', () => { if (ptM === b.dataset.ptm) return; ptM = b.dataset.ptm; const sc = body.closest('.bd') || body.parentElement, y = sc ? sc.scrollTop : 0; drawCompare(rows); if (sc) sc.scrollTop = y; }));
    body.querySelectorAll('[data-o]').forEach(th => th.addEventListener('click', () => { const [c, f, m] = th.dataset.o.split(':'); if (m != null) { const C0 = cmpCtx; tab = 'fight'; window.JamLive.setBack(() => { cmpCtx = C0; compareAct(C0.zone, C0.arr.map(x => ({ id: x.r.code, month: x.month, start: x.at, dur: x.f.endTime, result: x.f.kill ? 'kill' : 'wipe', bossPct: x.f.fightPercentage, deaths: x.deaths }))); }); window.JamLive.openIn(bd, c, m); return; } openFight(c, +f); }));
  }

  let ctLast = null;
  const ctS = on => `width:auto;border-radius:999px;padding:8px 16px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer`;
  // 어워드: 트라이 전체를 놓고 파티원에게 주는 (웃긴) 상
  function awards(rows, zn) {
    const R = awardList(rows); if (typeof R === 'string') return R; const { A, done } = R;
    const RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
    return `<section><h3 class="serif">🏆 ${esc(zn)} 어워드 <small>${done.length}판 기준 · 절반 넘게 함께한 사람만 후보 · 재미로 보는 상</small></h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px">${A.map(a => `<div style="border-radius:16px;padding:14px 16px;background:linear-gradient(160deg,${a.c}22,var(--card,#fff) 70%);border:1px solid ${a.c}55">
        <div style="font-size:30px;line-height:1">${a.ic}</div><div style="margin:6px 0 2px;font-size:12.5px;font-weight:800;color:${a.c}">${esc(a.t)}</div>
        <div style="font-size:19px;font-weight:900"><span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;word-break:keep-all;height:18px;line-height:18px;font-size:10.5px;font-weight:800;color:#fff;border-radius:5px;padding:1px 6px 0;margin-right:6px;vertical-align:1px;background:${RC[a.q.role] || '#888'}">${esc(a.q.job || '')}</span>${esc(a.q.n)}${a.q.me ? ' <span class="meta" style="font-size:12px">(나)</span>' : ''}</div>
        <div style="font-size:13px;font-weight:800;margin:4px 0">${esc(a.v)}</div><div class="meta" style="font-size:12.5px;line-height:1.5">${esc(a.line)}</div></div>`).join('')}</div></section>`;
  }
  // 상 목록만 계산 (어워드 탭 · 피드백 칭찬스티커에서 같이 씀). rows = [{ i, s: { party:[{name,job,role,me,score,deaths,mist,up}], firstDeath:{who} } }]
  function awardList(rows) {
    const done = rows.filter(r => r.s && r.s.party && r.s.party.length);
    if (done.length < 2) return '<p class="hint">트라이 점수가 2판 이상 계산되면 시상식이 열림 🎤 (위에서 점수 계산이 끝날 때까지 잠깐만)</p>';
    const P = new Map();
    done.forEach((r, k) => r.s.party.forEach(p => { const q = P.get(p.name) || P.set(p.name, { n: p.name, job: p.job, role: p.role, me: p.me, sc: [], d: 0, m: 0, up: [], fd: 0, tr: 0, idx: [] }).get(p.name);
      q.sc.push(p.score); q.idx.push(k); q.d += p.deaths || 0; q.z = (q.z || 0) + (p.deaths ? 0 : 1); q.m += p.mist || 0; if (p.up != null) q.up.push(p.up); q.tr++; }));
    done.forEach(r => { const w = r.s.firstDeath && r.s.firstDeath.who; if (w && P.has(w)) P.get(w).fd++; });
    const L = [...P.values()].filter(q => q.tr >= Math.max(2, Math.ceil(done.length / 2)));
    if (!L.length) return '<p class="hint">여러 트라이에 함께한 사람이 없어서 시상 보류 🙈</p>';
    const av = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => { const m = av(a); return Math.sqrt(av(a.map(x => (x - m) ** 2))); };
    L.forEach(q => { q.avg = av(q.sc); q.sd = sd(q.sc); const h = Math.max(1, Math.floor(q.sc.length / 3)); q.gr = av(q.sc.slice(-h)) - av(q.sc.slice(0, h)); q.dpt = q.d / q.tr; q.mpt = q.m / q.tr; q.upA = q.up.length ? av(q.up) : null; });
    const W = new Map(), wc = x => W.get(x.n) || 0, pick = arr => { const c3 = arr.slice(0, 3), m = Math.min(...c3.map(wc)); return c3.find(x => wc(x) === m) || arr[0]; }, top = (f, dir) => pick(L.slice().sort((a, b) => dir * (f(b) - f(a))));
    const A = [];
    // ns = 점수 숫자를 뺀 글 (계정 모드: 그 사람 점수를 못 보는 공대원 화면에는 ns 가 나가요 · 상 이름과 주인공은 그대로)
    const add = (ic, t, q, v, line, c, ns, sc) => { if (q) { W.set(q.n, wc(q) + 1); const n0 = ns != null ? ns : v; if (sc != null && sc < 80) v = n0; /* 80점 안 되는 점수는 숫자 대신 글로 칭찬 */ A.push({ ic, t, q, v: seeSc(q.n) ? v : n0, ns: n0, line, c }); } };
    { const q = top(x => x.avg, 1); add('👑', '이 구역의 주인공상', q, `평균 ${Math.round(q.avg)}점`, `${done.length}판 내내 점수판 꼭대기. 다들 이 사람 따라 하면 됨`, '#d6a700', '점수판 꼭대기', q.avg); }
    { const q = top(x => x.gr, 1); if (q.gr > 0) add('🚀', '폭풍 성장상', q, `초반 대비 +${Math.round(q.gr)}점`, `처음이랑 지금이랑 완전 다른 사람. 트라이가 사람을 만든다는 산증인`, '#2e9e55', '초반보다 쑥 올랐어요', q.sc[q.sc.length - 1]); }
    { const C = L.filter(x => x.tr >= 3); const q = C.length ? pick(C.slice().sort((a, b) => a.sd - b.sd)) : null; if (q) add('🤖', '인간 메트로놈상', q, `점수 흔들림 ±${q.sd.toFixed(1)}`, `무슨 일이 터져도 늘 그 점수. 혹시 사람 아니고 봇 아님?`, '#5b6bd6', '점수가 늘 한결같아요'); }
    { const q = top(x => -x.dpt, 1); add('🪶', '불사조상', q, q.d ? `${q.tr}판 동안 ${q.d}번 사망` : `${q.tr}판 동안 사망 0`, q.d ? `바닥에 거의 안 누움. 목숨 관리 장인` : `한 번도 안 누웠음. 신내림 의심`, '#e0533c'); }
    { const q = top(x => -x.mpt, 1); add('🕺', '장판 위의 무용수상', q, `기믹 실수 판당 ${q.mpt.toFixed(1)}번`, `장판이 알아서 비켜 가는 수준. 스텝이 예술`, '#8a5fd0'); }
    { const C = L.filter(x => x.upA != null); const q = C.length ? pick(C.slice().sort((a, b) => b.upA - a.upA)) : null; if (q) add('⌨️', '손가락 과열상', q, `GCD ${(q.upA * 100).toFixed(1)}%`, `글쿨이 쉴 틈이 없음. 키보드 수리비 청구 예정`, '#2a6fd0'); }
    { const q = L.slice().sort((a, b) => b.fd - a.fd)[0]; if (q.fd >= 2) add('🎬', '오프닝 테이프 커팅상', q, `파티 첫 사망 ${q.fd}번`, `기믹을 제일 먼저 몸으로 확인해 주는 정찰대장. 덕분에 다들 배워 감`, '#c0283a'); }
    { const q = L.slice().sort((a, b) => b.dpt - a.dpt)[0]; if (q.d >= 3) add('🦸', '몸 사리지 않는 상', q, `${q.tr}판 동안 ${q.d}번 사망`, `누구보다 먼저 기믹에 뛰어드는 용기. 그 용기, 다음엔 살짝만 아껴 두기`, '#6f6c78'); }
    { const C = L.filter(x => x.tr >= 3); const q = C.length ? pick(C.slice().sort((a, b) => b.sd - a.sd)) : null; if (q && q.sd >= 8) add('🎢', '롤러코스터상', q, `최고 ${Math.max(...q.sc)} · 최저 ${Math.min(...q.sc)}`, `터질 땐 확실히 터지는 한 방의 소유자. 최고점 다시 찍을 날 기대 중`, '#d08a2e', '오르내림이 큰 편이에요'); }
    // ── 추가 상 ──
    { const q = top(x => Math.max(...x.sc), 1); const mx = Math.max(...q.sc), at = done[q.idx[q.sc.indexOf(mx)]]; add('🎯', '인생 트라이상', q, `최고 ${mx}점 (${at ? at.i + '트' : ''})`, `그 판만큼은 게임이 이 사람을 위해 존재했음. 액자에 걸어 둘 기록`, '#e0533c', at ? at.i + '트' : '최고의 한 판', mx); }
    { const q = top(x => x.sc[x.sc.length - 1], 1); add('🏁', '막판 스퍼트상', q, `마지막 판 ${q.sc[q.sc.length - 1]}점`, `끝날수록 더 잘함. 엔진 예열이 끝나면 아무도 못 말림`, '#2a9d8f', '마지막 판이 으뜸', q.sc[q.sc.length - 1]); }
    { let best = null; L.forEach(x => { for (let i = 1; i < x.sc.length; i++) { const d = x.sc[i] - x.sc[i - 1]; if (!best || d > best.d) best = { q: x, d, i }; } }); if (best && best.d >= 8) add('🔄', '역전의 명수상', best.q, `한 판 만에 +${best.d}점`, `어제의 나를 한 판 만에 따라잡은 사람. 반성 속도 세계 1위`, '#3a86ff', '한 판 만에 껑충', best.q.sc[best.i]); }
    { const q = top(x => x.z / x.tr, 1); if (q.z >= 2) add('🧷', '끝까지 버틴 상', q, `${q.tr}판 중 ${q.z}판 생존`, `파티가 무너져도 마지막까지 서 있던 사람. 불 꺼진 무대의 마지막 조명`, '#8338ec'); }
    { const S2 = L.slice().sort((a, b) => b.tr - a.tr), q = S2[0]; if (q.tr >= 3 && (!S2[1] || S2[1].tr < q.tr)) add('📅', '개근상', q, `${q.tr}판 출석`, `한 판도 안 빠지고 출근 도장. 체력이 무한인지 연구가 필요함`, '#6c757d'); }
    { const T = L.filter(x => x.role === 'T'); if (T.length) { const q = pick(T.slice().sort((a, b) => b.avg - a.avg)); if (q && q.avg >= 80) add('🛡️', '움직이는 성벽상', q, `탱커 평균 ${Math.round(q.avg)}점`, `보스가 이 사람만 보면 한숨 쉼. 파티의 등짝을 책임지는 사람`, '#2f6fe4', '탱커 으뜸'); } }
    { const H = L.filter(x => x.role === 'H'); if (H.length) { const q = pick(H.slice().sort((a, b) => b.avg - a.avg)); if (q && q.avg >= 80) add('💚', '생명보험 설계사상', q, `힐러 평균 ${Math.round(q.avg)}점`, `이 사람 있을 땐 HP바가 이상하게 안 닳음. 보장 범위 넓음`, '#2e9e55', '힐러 으뜸'); } }
    { const Dd = L.filter(x => x.role === 'D'); if (Dd.length) { const q = pick(Dd.slice().sort((a, b) => b.avg - a.avg)); if (q && q.avg >= 80) add('⚔️', '딜 미터기 파괴자상', q, `딜러 평균 ${Math.round(q.avg)}점`, `보스 HP가 이 사람 근처에서 유독 빨리 녹음. 딜 미터기 AS 접수 중`, '#d24545', '딜러 으뜸'); } }
    { const C = L.filter(x => x.sc.length >= 4); if (C.length) { const q = pick(C.slice().sort((a, b) => (a.sc[0] - av(a.sc)) - (b.sc[0] - av(b.sc)))); if (av(q.sc) - q.sc[0] >= 5) add('☕', '예열 장인상', q, `첫 판 ${q.sc[0]}점 → 평균 ${Math.round(av(q.sc))}점`, `첫 판은 몸풀기일 뿐. 커피 한 잔 들어가면 그때부터 진짜 시작`, '#b5838d', '첫 판보다 뒤가 훨씬 좋아요', av(q.sc)); } }
    { const pav = av(L.map(x => x.avg)), q = pick(L.slice().sort((a, b) => Math.abs(a.avg - pav) - Math.abs(b.avg - pav))); add('🪞', '파티의 거울상', q, `평균 ${Math.round(q.avg)}점 (파티 평균 ${Math.round(pav)}점)`, `이 사람 점수만 보면 오늘 파티 컨디션이 다 보임. 걸어 다니는 파티 평균`, '#4d908e', '파티 평균과 가장 비슷해요', q.avg); }
    // ── 기믹 장인상: 그날 여러 판에서 파티가 자주 맞은 기믹을 한 번도 안 맞은 사람 (최대 2개) ──
    { const G = new Map(), KO = n => (window.JamKoName ? window.JamKoName(n) : n);
      done.forEach(r => (r.s.pain || []).forEach(p => { if (!p || !p.who || /^(이름 없는 기술|unknown)/i.test(p.n || '')) return;
        const g = G.get(p.n) || G.set(p.n, { n: p.n, tot: 0, tr: 0, who: {} }).get(p.n); g.tr++; for (const k in p.who) { g.tot += p.who[k]; g.who[k] = (g.who[k] || 0) + p.who[k]; } }));
      const used = new Set();
      [...G.values()].filter(g => g.tr >= 2 && g.tot >= 3 && Object.keys(g.who).length >= 2).sort((a, b) => b.tot - a.tot).forEach(g => {
        if (used.size >= 2) return; const C = L.filter(q => !g.who[q.n] && !used.has(q.n)); if (!C.length || C.length > L.length / 2) return;
        const q = C.slice().sort((a, b) => wc(a) - wc(b))[0]; used.add(q.n); const nm = KO(g.n);
        add('🧘', '기믹 장인상', q, `「${nm}」 피격 0`, `파티가 ${g.tot}번 맞은 「${nm}」를 한 번도 안 맞음. 이 기믹은 이 사람한테 물어보기`, '#5b8def'); }); }
    return { A, done };
  }
  // 트라이 비교: 파티원별 점수 흐름 (색 히트맵 · 작은 흐름선 · 첫→끝 변화)
  // 파티원 표에서 볼 숫자: 점수 · 쓰러짐 · 기믹 피격 · GCD
  let ptM = 'score';
  const PTM = { score: { t: '점수', v: p => p.score, g: v => v, f: v => String(v), hi: true },
    deaths: { t: '쓰러짐', v: p => p.deaths, g: v => 100 - v * 40, f: v => v + '번', hi: false },
    mist: { t: '기믹 피격', v: p => p.mist, g: v => 100 - v * 20, f: v => v + '번', hi: false },
    up: { t: 'GCD', v: p => p.up != null ? Math.round(p.up * 1000) / 10 : null, g: v => 50 + (v - 70) * 1.7, f: v => v + '%', hi: true } };
  function partyCmp(rows) {
    const done = rows.filter(r => r.s && r.s.party);
    if (!done.length) return '';
    const people = new Map(); done.forEach(r => r.s.party.forEach(p => { if (!people.has(p.name)) people.set(p.name, p); }));
    const hid = [...people.keys()].filter(n => !seeSc(n)).length; // 공대원: 다른 사람 줄은 빼고 파티 평균 + 내 줄만
    [...people.keys()].forEach(n => { if (!seeSc(n)) people.delete(n); });
    const order = { T: 0, H: 1, D: 2 }, list = [...people.values()].sort((a, b) => (order[a.role] - order[b.role]) || a.name.localeCompare(b.name));
    const get = (r, n) => r.s && r.s.party ? r.s.party.find(p => p.name === n) : null;
    const avgOf = r => r.s && r.s.party && r.s.party.length ? Math.round(r.s.party.reduce((a, p) => a + p.score, 0) / r.s.party.length) : null;
    const RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
    // 첫 트라이 → 마지막 트라이 변화가 큰 사람
    const first = done[0], last = done[done.length - 1];
    const ch = list.map(p => { const a = get(first, p.name), b = get(last, p.name); return a && b ? { n: p.name, d: b.score - a.score } : null; }).filter(Boolean).sort((a, b) => b.d - a.d);
    // 칸 색: 50점 이하 빨강 → 75점 노랑 → 100점 초록 (글씨는 같은 색의 진한 톤)
    // 점수 색: 빨강 → 주황 → 노랑 → 연두 → 초록 → 파랑 (낮은 점수부터)
    const CST = [[55, 0], [65, 28], [72, 48], [80, 80], [90, 135], [100, 210]];
    const col = v => { let h = CST[0][1]; if (v >= 100) h = 210; else for (let i = 1; i < CST.length; i++) if (v < CST[i][0]) { const [a0, h0] = CST[i - 1], [a1, h1] = CST[i]; h = v <= a0 ? h0 : h0 + (h1 - h0) * (v - a0) / (a1 - a0); break; }
      h = Math.round(h); const L = h > 160 ? 88 : h > 100 ? 86 : 89; return `background:hsl(${h} 72% ${L}%);color:hsl(${h} 75% ${h > 40 && h < 100 ? 24 : 30}%)`; };
    const M = PTM[ptM] || PTM.score, mv = p => p ? M.v(p) : null;
    const arrow = (v, pv) => v != null && pv != null && v !== pv ? `<em class="${(v > pv) === M.hi ? 'up' : 'down'}">${v > pv ? '▲' : '▼'}</em>` : '';
    const spark = a => { const v = a.filter(x => x != null); if (v.length < 2) return ''; const w = 90, h = 26, mn = Math.min(...v), mx = Math.max(...v);
      const pts = v.map((x, i) => [(i / (v.length - 1) * (w - 4) + 2).toFixed(1), (h - 4 - (x - mn) / (mx - mn || 1) * (h - 8)).toFixed(1)]);
      return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#7b68d6" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="2.6" fill="#7b68d6"/></svg>`; };
    const delta = a => { const v = a.filter(x => x != null); if (v.length < 2) return '<td class="dl"></td>'; const d = Math.round((v[v.length - 1] - v[0]) * 10) / 10; return `<td class="dl ${d && (d > 0) === M.hi ? 'up' : d ? 'down' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}</td>`; };
    const cell = (r, i, n) => { const p = get(r, n); if (!p || mv(p) == null) return '<td class="na">-</td>'; const q = i ? get(rows[i - 1], n) : null, v = mv(p);
      return `<td style="${col(M.g(v))}" title="${esc(n)} · ${r.i}트 ${p.score}점 · ${p.ex != null ? `실행 ${p.ex} · 기믹 ${p.mc} · ` : ''}GCD ${(p.up * 100).toFixed(1)}% · 사망 ${p.deaths} · 기믹 실수 ${p.mist}">${M.f(v)}${arrow(v, mv(q))}</td>`; };
    const avs = ptM === 'score' ? rows.map(avgOf) : rows.map(r => { const a = r.s && r.s.party ? r.s.party.map(mv).filter(x => x != null) : []; return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null; });
    const mt = `<div class="ptm" role="tablist" aria-label="표에서 볼 숫자">${Object.entries(PTM).map(([k, o]) => `<button type="button" role="tab" data-ptm="${k}" aria-selected="${k === ptM}">${o.t}</button>`).join('')}</div>`;
    const lastD = ch.length ? ch[ch.length - 1] : null;
    return `<section class="pt"><h3 class="serif">${hid ? '파티 ' : '파티원 '}${M.t} <small>${ptM === 'score' ? '파티원 전원을 같은 기준(100점)으로 매겨요 · ' : ''}실제 전투 시간 기준 · 칸 색 = 좋을수록 초록 · ▲▼ = 앞 트라이 대비 · 칸에 마우스를 올리면 GCD·기믹 실수가 보여요</small></h3>
      ${hid ? `<p class="hint" style="margin:0 0 8px">공대원은 파티 평균과 내 점수만 볼 수 있어요</p>` : ''}
      ${mt}${ptM === 'score' && !hid && done.length >= 2 && ch.length ? `<p class="hint" style="margin:0 0 8px">${done.length}번 중 첫 트라이 → 마지막 트라이: 가장 좋아진 사람 <b>${esc(ch[0].n)}</b> (${ch[0].d >= 0 ? '+' : ''}${ch[0].d}점) · ${lastD.d >= 0 ? '가장 적게 오른 사람' : '가장 떨어진 사람'} <b>${esc(lastD.n)}</b> (${lastD.d >= 0 ? '+' : ''}${lastD.d}점)</p>` : ''}
      <div class="ptw"><table class="hm"><tr><th></th>${rows.map(r => `<th>${r.i}트</th>`).join('')}<th class="sp">흐름</th><th class="dh">첫→끝</th></tr>
      <tr class="avg"><td class="nm">파티 평균</td>${rows.map((r, i) => avs[i] == null ? '<td class="na">-</td>' : `<td style="${col(M.g(avs[i]))}" title="${r.i}트 · 파티 평균 ${M.f(avs[i])}">${M.f(avs[i])}${arrow(avs[i], i ? avs[i - 1] : null)}</td>`).join('')}<td class="sp">${spark(avs)}</td>${delta(avs)}</tr>
      ${list.map(p => { const sc = rows.map(r => mv(get(r, p.name))); return `<tr><td class="nm"><span class="jchip" style="background:${RC[p.role] || '#888'}">${esc(p.job)}</span>${esc(p.name)}${p.me ? ' <span class="meta">(나)</span>' : ''}</td>${rows.map((r, i) => cell(r, i, p.name)).join('')}<td class="sp">${spark(sc)}</td>${delta(sc)}</tr>`; }).join('')}
      </table></div>${ptM === 'score' ? '<div class="scl">50<i></i>100</div>' : ''}</section>`;
  }

  function openFight(code, fid) {
    tab = 'fight'; dlg.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    bd.scrollTop = 0;
    window.JamFight.open(bd, { code, fid, gql, cfg, back: () => show('logs'), saveNote, loadNotes, canSave: !!A().on });
  }

  /* ---------- 대시보드: 전투 점수 모음 (일별 평균 · 주간 · 향상도) ---------- */
  async function loadReps() {
    if (reps) return reps;
    const all = new Map();
    if (cfg.name) { const c = (await gql(Q_CHAR, { n: cfg.name, s: cfg.server, r: cfg.region })).characterData.character; ((c && c.recentReports && c.recentReports.data) || []).forEach(r => all.set(r.code, r)); }
    const t = lsGet(TOK, null);
    if (t && t.user) { try { const u = (await gql(Q_MINE)).userData.currentUser; if (u) ((await gql(Q_UREP, { u: u.id })).reportData.reports.data || []).forEach(r => { if (!all.has(r.code)) all.set(r.code, r); }); } catch (e) {} }
    return (reps = [...all.values()].sort((a, b) => b.startTime - a.startTime));
  }
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const weekKey = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d.getTime()); };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  // 점수 평균: 1분 미만 전투는 빼고 전투 시간에 비례해 (시간 모르는 예전 기록은 3분으로 봄)
  const durW = x => x.dur ? x.dur : 180000, wAvgOf = a => { const v = a.filter(x => x && x.score != null && !(x.dur && x.dur < 60000)); const w = v.reduce((p, x) => p + durW(x), 0); return w ? v.reduce((p, x) => p + x.score * durW(x), 0) / w : null; }, wAvgOr = a => { const r = wAvgOf(a); return r != null ? r : avg(a.map(x => x.score)); };
  // 향상도: 같은 콘텐츠(boss)·같은 직업 묶음마다 앞 절반 vs 뒤 절반(최대 10판씩) → 묶음 판 수로 가중 평균. 묶음이 없으면 null
  const improveOf = list => { const G = new Map(); list.forEach(x => { if (x.score == null || (x.dur && x.dur < 60000)) return; const k = (x.boss || '') + '|' + (x.job || ''); (G.get(k) || G.set(k, []).get(k)).push(x); });
    let s = 0, n = 0; G.forEach(v => { if (v.length < 2) return; v.sort((a, b) => (a.at || 0) - (b.at || 0)); const h = Math.min(10, Math.floor(v.length / 2)), a = wAvgOf(v.slice(-2 * h, -h)), b = wAvgOf(v.slice(-h)); if (a == null || b == null) return; s += (b - a) * 2 * h; n += 2 * h; });
    return n ? { d: s / n, n } : null; };
  const gradeOf = v => v >= 90 ? 'S' : v >= 80 ? 'A' : v >= 65 ? 'B' : v >= 50 ? 'C' : 'D';
  let dashBusy = false, dashFilter = null, dashJob = null;
  const PASTEL = ['#cfe6ee', '#dccbf1', '#def3c8', '#f4c9d9', '#f6e0c4', '#e9e6df', '#cfe9dc', '#f3e5a8'];
  const DOT = ['#3f8fb0', '#8a5fd0', '#5f9e2e', '#d0517e', '#d08a2e', '#8a8478', '#2e9e78', '#b8960e'];
  const colorOf = (() => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, m.size % PASTEL.length); return m.get(k); }; })();
  /* ---------- 대시보드(ACT): 공대원 각자의 점수 흐름 ----------
   * ACT 전투마다 파티 전원을 같은 기준으로 한 번 분석해 이 PC에 저장(분석은 FFLogs 를 안 써서 공짜). 규칙이 바뀌면 ACT_V 를 올려 다시 계산 */
  // 점수 저장 칸 이름·버전은 review-fight.js(JamFight) 하나에서 — 트라이 비교(act-live.js)와 같은 값
  // 점수 저장 칸·규칙 버전은 review-fight.js(JamFight) 하나에만 둠 — act-live.js 파티 점수와 같은 값 (review.js 가 먼저 불려서 쓸 때 읽음)
  const actSC = () => (window.JamFight && window.JamFight.ACT_SC) || 'jamkeon.act.scores', WHO_D = 'jamkeon.dash.who';
  const actV = () => (window.JamFight && window.JamFight.SCORE_V) || 0;
  // 이 판(공대)에서 이 사람 점수를 보여 줘도 되나 — 공대원은 자기 것만, 공대장은 자기 공대 사람 전부
  const visQ = (id, q) => q.me || !window.JamAuth || !window.JamAuth.active || window.JamAuth.seeScore(q.name, (window.JamLive && window.JamLive.sq2 && window.JamLive.sq2.groupOf(id)) || undefined);
  // 점수 설명 (review-fight.js scoreOf 의 실제 항목과 맞춤)
  // 점수 계산법: 긴 글 대신 세 칸 + 접는 「자세히」
  const SCORE_BOX = `<div class="dsc"><div class="dsc-c"><b>실행 <em>60%</em></b><span>역할별 기본기</span></div><div class="dsc-c"><b>기믹 <em>40%</em></b><span>실수 −15 · 실수로 쓰러짐 −30</span></div><div class="dsc-c"><b>평균</b><span>1분 미만 빼고 · 전투 시간 비례</span></div></div>
    <details class="dsc-d"><summary>점수 자세히</summary><ul>
      <li><b>탱커</b> GCD 적용 · 재사용 기술 · 탱버 생존기 · 딜사이클</li><li><b>힐러</b> GCD 적용 · 재사용 기술 · 오버힐 · 딜사이클 · 파티 지원</li><li><b>딜러</b> GCD 적용 · 재사용 기술 · 딜사이클 · 시너지 맞추기</li>
      <li><b>빼고 셈</b> 전멸이 시작된 뒤의 일 · 공략상 맞아야 하는 공격</li><li><b>진도</b> 보스 남은 HP는 파티 공동 기록이라 개인 점수에 안 넣음</li></ul></details>`;
  const SCORE_DESC = '총점 = 실행 60% + 기믹 40%. 실행은 역할마다 다름(탱커: GCD 적용·재사용 기술·탱버 생존기·딜사이클 · 힐러: GCD 적용·재사용 기술·오버힐·딜사이클·파티 지원 · 딜러: GCD 적용·재사용 기술·딜사이클·시너지 맞추기). 기믹은 100점에서 실수 한 번 −15, 기믹 실수로 인한 사망 −30이며, 전멸이 시작된 뒤의 일과 공략상 맞아야 하는 공격은 빼고 셈. 보스 진도는 파티 공동 기록이라 개인 점수에 넣지 않음. 평균은 1분 미만 전투를 빼고 전투 시간에 비례해 냄.';
  let actBusy = false;
  async function actScores(onProg) {
    // 대시보드는 공격대에 넣은 판만 기준 (내 기록은 7일 지나면 지워지고, 공격대 판은 영구 보관)
    const SQ = await window.JamLive.sqLoad(), seen = new Set(), L = [];
    (SQ || []).forEach(e => (e.ids || []).forEach(x => { if (!x || !x.id || seen.has(x.id)) return; seen.add(x.id);
      L.push({ id: x.id, month: x.m, start: x.start, dur: x.dur, zone: e.zone, boss: e.zone, kind: window.JamLive.zoneKind(e.zone), result: x.kill ? 'kill' : 'wipe', bossPct: x.pct }); }));
    L.sort((p, q) => q.start - p.start);
    // 버전이 다르거나 · 지난번에 오류로 못 냈거나(err) 파티 점수가 비어 나온 판은 다시 계산 (잠깐 못 읽은 걸 영원히 기억하지 않게)
    //   다른 PC에서 저장한 판은 그 PC 캐릭터가 「나」라 이 PC에서 못 찾으면 빈 결과가 나왔음 → 이젠 비어도 다시 시도 · 실패한 판은 10분 뒤에 다시
    const ACT_V = actV(), C = lsGet(actSC(), {}), RETRY_MS = 10 * 60000, MN = meNow();
    const todo = L.filter(r => { const c = C[r.id]; if (!c || c.v !== ACT_V || (MN != null && !c.err && c.me !== MN)) return true; if (c.err || !(c.party || []).length) return !c.errAt || Date.now() - c.errAt > RETRY_MS; return false; });
    if (todo.length && !actBusy) {
      actBusy = true;
      try {
        for (let i = 0; i < todo.length; i++) {
          const r = todo[i]; if (onProg) onProg(i + 1, todo.length);
          try {
            const sum = await window.JamLive.getSum(r.id, r.month);
            const meN = MN != null ? MN : ((sum.players || []).find(p => p.me) || {}).name || sum.me || ''; // 계정 모드: 「나」 = 내 계정 닉네임
            const x = await window.JamFight.scoreAct(sum, meN); // 전투 화면과 같은 계산 경로
            const kind = r.kind || window.JamLive.zoneKind(r.zone);
            C[r.id] = Object.assign({ v: ACT_V, id: r.id, month: r.month, at: r.start, zone: r.zone, kind, boss: kind === '던전' ? (r.boss || r.zone) : r.zone, fightBoss: r.boss, kill: r.result === 'kill', pct: r.bossPct, dur: r.dur, me: meN, party: x ? x.party : [] }, x && x.party && x.party.length ? {} : { errAt: Date.now() });
          } catch (e) { C[r.id] = { v: ACT_V, id: r.id, err: e.message, errAt: Date.now(), party: [] }; }
          if (i % 5 === 4) lsSet(actSC(), C);
        }
      } finally { actBusy = false; lsSet(actSC(), C); }
    }
    return { C, L };
  }
  /* ---------- 공대 비교 · 주간 리포트 ---------- */
  const PART_TIP = { 'GCD 적용': '이동 중에도 쓸 수 있는 기술로 GCD 이어 가기', '재사용 기술': '쿨이 돌아오면 바로 누르기', '기믹 처리': '혼자 맞는 공격 피하기', '기믹': '피할 수 있는 공격과 기믹 실수 줄이기 — 점수 해설에서 시각 확인', '탱버 생존기': '탱버 직전에 생존기 켜기', '파티 지원': '피해가 몰릴 때 공격 GCD보다 회복 능력·GCD 힐 먼저', '생존': '죽지 않기 — 사망·전멸 탭에서 원인 확인', '딜사이클': '분석 탭의 직업 체크리스트 확인', '시너지 맞추기': '2분 버스트를 파티 시너지에 맞추기', '오버힐': '능력 힐·보호막 먼저, GCD 힐 줄이기', '도트 유지': '도트 끊기지 않게', '측후방': '다음 방향으로 먼저 움직이고, 못 돌면 진북' };
  function teamStats(R) {
    const M = new Map(), names = ['나', ...(window.JamLive ? window.JamLive.members() : [])];
    R.L.forEach(r => { const c = R.C[r.id]; if (!c || !c.party) return; c.party.forEach(q => { const key = q.me ? '나' : q.name; if (!names.includes(key) || !visQ(r.id, q)) return; const m = M.get(key) || M.set(key, { name: key, real: q.name, rows: [] }).get(key); m.rows.push({ at: c.at, score: q.score, deaths: q.deaths, mist: q.mist, parts: q.parts || [], job: q.job, boss: c.boss, dur: c.dur }); }); });
    return names.map(n => M.get(n)).filter(Boolean).map(m => {
      m.rows.sort((a, b) => a.at - b.at);
      const av = k => m.rows.reduce((a, x) => a + (x[k] || 0), 0) / m.rows.length;
      const pa = {}; m.rows.forEach(x => x.parts.forEach(p => { (pa[p.k] = pa[p.k] || []).push(p.v); }));
      const weak = Object.entries(pa).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => a[1] - b[1])[0];
      const up = improveOf(m.rows), sc = wAvgOr(m.rows); // 최근 변화 = 같은 콘텐츠·직업끼리만 비교
      return { name: m.name, real: m.real, n: m.rows.length, score: sc, deaths: av('deaths'), mist: av('mist'), weak, trend: up ? up.d : null, rows: m.rows, job: m.rows[m.rows.length - 1].job };
    });
  }
  function teamTable(T) {
    const c = v => v >= 80 ? '#1f8a55' : v >= 65 ? '#2a6fd0' : v >= 50 ? '#b86b00' : '#c8103a';
    return `<section style="margin:0 0 14px"><h3 class="serif" style="margin:0 0 8px">공대 비교 <small class="hint">ACT 기록 전체 · 행을 누르면 그 사람만</small></h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px">
      <tr style="text-align:left;color:var(--sub,#6f6c78)"><th style="padding:6px">이름</th><th>판</th><th>평균 점수</th><th>최근 변화</th><th>판당 사망</th><th>판당 기믹 실수</th><th>가장 약한 항목</th></tr>
      ${T.sort((a, b) => b.score - a.score).map(t => `<tr data-tw="${esc(t.name)}" style="border-top:1px solid var(--line,#dddbe2);cursor:pointer"><td style="padding:7px 6px"><b>${esc(t.name === '나' ? t.real + ' (나)' : t.name)}</b> <small class="hint">${esc(t.job || '')}</small></td><td>${t.n}</td><td><b style="color:${c(t.score)}">${Math.round(t.score)}</b> <small class="hint">${gradeOf(t.score)}</small></td>
        <td>${t.trend == null ? '-' : `<b style="color:${t.trend >= 0 ? '#1f8a55' : '#c8103a'}">${t.trend >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(t.trend))}</b>`}</td><td>${t.deaths.toFixed(1)}</td><td>${t.mist.toFixed(1)}</td><td>${t.weak ? `${esc(t.weak[0])} <small class="hint">${Math.round(t.weak[1])}점</small>` : '-'}</td></tr>`).join('')}</table></div></section>`;
  }
  async function renderWeekly() {
    const R = renderDash.R; if (!R) return;
    const now = Date.now(), wk = weekKey(now), lw = weekKey(now - 7 * 864e5);
    bd.innerHTML = '<p class="hint">이번 주 기록 모으는 중…</p>';
    const T = teamStats(R), inW = (x, k) => weekKey(x.at) === k;
    // 반복 실수: 이번 주 전투의 사망·혼자 맞은 공격을 사람별로
    const rows = R.L.filter(r => weekKey(r.start) === wk), MIS = new Map();
    for (let i = 0; i < rows.length; i += 6) await Promise.all(rows.slice(i, i + 6).map(async r => { try { const sm = await window.JamLive.getSum(r.id, r.month);
      try { if (window.JamActFight && window.JamActFight.clean) window.JamActFight.clean(sm); } catch (e) { } // 요정·힐러 기술은 사망 원인에서 뺌
      (sm.deaths || []).forEach(d => { const m = MIS.get(d.name) || MIS.set(d.name, new Map()).get(d.name); m.set(d.by, (m.get(d.by) || 0) + 3); });
      (sm.players || []).forEach(p => (p.taken || []).filter(x => (window.JAM_MECH ? JAM_MECH.soloMiss(sm, x) : x.solo) && x.n && !/^(공격|attack|unknown_|이름 없는 기술)/i.test(x.n)).forEach(x => { const m = MIS.get(p.name) || MIS.set(p.name, new Map()).get(p.name); m.set(x.n, (m.get(x.n) || 0) + x.hits); }));
    } catch (e) {} }));
    const L = T.map(t => { const a = t.rows.filter(x => inW(x, wk)), b = t.rows.filter(x => inW(x, lw)), av = z => z.length ? wAvgOr(z) : null;
      const top = [...(MIS.get(t.real) || new Map())].sort((x, y) => y[1] - x[1])[0];
      const tip = top ? `「${top[0]}」 피하기·버티기` : t.weak ? PART_TIP[t.weak[0]] || t.weak[0] : '-';
      return { t, n: a.length, now: av(a), prev: av(b), deaths: a.reduce((p, q) => p + q.deaths, 0), top, tip }; }).filter(x => x.n || x.prev != null);
    const fights = rows.length, kills = rows.filter(r => r.result === 'kill').length;
    const txt = [`**공대 주간 리포트 (${wk} 주)**`, `전투 ${fights}판 · 클리어 ${kills}판`, ...L.map(x => `- ${x.t.name === '나' ? x.t.real : x.t.name}: ${x.now != null ? Math.round(x.now) + '점' : '이번 주 기록 없음'}${x.now != null && x.prev != null ? ` (${x.now - x.prev >= 0 ? '+' : ''}${Math.round(x.now - x.prev)})` : ''} · 사망 ${x.deaths} · 고칠 것: ${x.tip}`)].join('\n');
    bd.innerHTML = `<div class="row" style="margin:0 0 12px"><button type="button" class="dbtn wkb">← 대시보드</button></div>
      <h2 class="dtitle">주간 공대 리포트 <small class="hint">${wk} 주 (월요일 시작) · 지난주와 비교</small></h2>
      <p class="hint">전투 ${fights}판 · 클리어 ${kills}판</p>
      <div class="dfights">${L.map(x => `<div class="dfc" style="cursor:default;background:${PASTEL[(x.t.name.length) % PASTEL.length]}"><span class="top"><span class="pill">${esc(x.t.name === '나' ? x.t.real + ' (나)' : x.t.name)}</span><span>${x.n}판</span></span>
        <b class="serif">${x.now != null ? Math.round(x.now) + '점' : '-'}${x.now != null && x.prev != null ? ` <small style="font-size:14px;color:${x.now >= x.prev ? '#1f8a55' : '#c8103a'}">${x.now >= x.prev ? '▲' : '▼'} ${Math.abs(Math.round(x.now - x.prev))}</small>` : ''}</b>
        <span class="meta2">사망 ${x.deaths}${x.top ? ` · 가장 많이 걸린 것 「${esc(x.top[0])}」` : ''}</span><span class="meta2"><b>고칠 것 1개:</b> ${esc(x.tip)}</span></div>`).join('') || '<p class="hint">이번 주 ACT 기록 없음</p>'}</div>
      <section style="margin-top:16px"><h3 style="margin:0 0 6px">디스코드에 붙여 넣기</h3><textarea class="wktxt" readonly style="width:100%;min-height:160px;box-sizing:border-box;font:13px/1.5 ui-monospace,monospace">${esc(txt)}</textarea><button type="button" class="dbtn wkc" style="margin-top:6px">복사</button> <span class="hint wkm"></span></section>`;
    bd.querySelector('.wkb').addEventListener('click', () => renderDash());
    bd.querySelector('.wkc').addEventListener('click', () => { const ta = bd.querySelector('.wktxt'); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => { bd.querySelector('.wkm').textContent = '복사됨'; }).catch(() => { ta.select(); document.execCommand('copy'); bd.querySelector('.wkm').textContent = '복사됨'; }); });
  }
  async function renderDash() {
    bd.innerHTML = '<p class="hint">불러오는 중…</p>';
    let list, cand = [], allList, sc = {};
    const actMode = !!window.JamLive || !ffOn(); let who = lsGet(WHO_D, '나'); // 대시보드는 FFLogs를 켜도 늘 공격대 판(ACT) 기준
    if (actMode) {
      if (!window.JamLive || !window.JamActFight) { bd.innerHTML = '<p class="hint">ACT 모듈을 못 불러옴</p>'; return; }
      let R;
      try { R = await actScores((i, n) => { const h = bd.querySelector('.hint'); if (h && tab === 'dash') h.textContent = `ACT 전투 점수 계산 중… ${i} / ${n} (처음 한 번만, 파티 전원)`; }); }
      catch (e) { bd.innerHTML = `<div class="err">${esc(e.message)}</div>`; return; }
      if (tab !== 'dash') return;
      if (window.JamAuth && window.JamAuth.setCtx) window.JamAuth.setCtx(null); // 대시보드는 여러 공대를 함께 봄 → 판마다 그 공대 권한으로
      // 계정 모드: 점수를 볼 수 있는 사람만 「누구」에 (공대원은 나만)
      const seeN = n => n === '나' || R.L.some(r => { const c = R.C[r.id], q = c && (c.party || []).find(z => z.name === n && !z.me); return q && visQ(r.id, q); });
      renderDash.who = ['나', ...window.JamLive.members()].filter(seeN);
      if (!renderDash.who.includes(who)) who = '나';
      allList = [];
      R.L.forEach(r => { const c = R.C[r.id]; if (!c || !c.party) return; const p = c.party.find(q => (who === '나' ? q.me : q.name === who)); if (!p || !visQ(r.id, p)) return;
        allList.push({ act: 1, id: c.id, month: c.month, at: c.at, boss: c.boss, job: p.job, score: p.score, grade: p.grade, parts: p.parts, up: p.up, deaths: p.deaths, mist: p.mist, ex: p.ex, mc: p.mc, dps: p.dps, kill: c.kill, pct: c.pct, dur: c.dur }); });
      allList.sort((a, b) => a.at - b.at);
      renderDash.team = teamStats(R);
      renderDash.R = R;
      renderDash.cnt = name => R.L.reduce((a, r) => a + (R.C[r.id] && (R.C[r.id].party || []).some(q => (name === '나' ? q.me : q.name === name)) ? 1 : 0), 0);
      // 이번에 못 읽은 판: 영영 빼지 않고 10분 뒤 대시보드가 열려 있으면 다시 시도
      renderDash.wait = R.L.filter(r => { const c = R.C[r.id]; return c && c.errAt && !(c.party || []).length; }).length;
      clearTimeout(renderDash.rt); if (renderDash.wait) renderDash.rt = setTimeout(() => { if (tab === 'dash' && bd && bd.isConnected) renderDash(); }, 10 * 60000 + 2000);
    } else {
    try { await loadReps(); } catch (e) { bd.innerHTML = `<div class="err">${esc(e.message === 'NEED_LOGIN' ? 'FFLogs 연결이 필요함 → 설정 탭' : e.message)}</div>`; return; }
    (reps || []).forEach(r => (r.fights || []).forEach(f => { if (f.encounterID) cand.push({ r, f, id: r.code + ':' + f.id, at: r.startTime + f.startTime }); }));
    sc = window.JamFight ? window.JamFight.scores() : {};
    allList = Object.values(sc).filter(x => !String(x.id).includes('@')).sort((a, b) => a.at - b.at);
    }
    list = allList.filter(x => (!dashFilter || x.boss === dashFilter) && (!dashJob || x.job === dashJob));
    const missing = cand.filter(c => !sc[c.id]);
    const now = Date.now(), today = dayKey(now), wk = weekKey(now), lastWk = weekKey(now - 7 * 864e5);
    const by = (keyFn) => { const m = new Map(); list.forEach(x => { const k = keyFn(x.at); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return m; };
    const days = by(dayKey), weeks = by(weekKey);
    const tAvg = wAvgOf(days.get(today) || []), wAvg = wAvgOf(weeks.get(wk) || []), lwAvg = wAvgOf(weeks.get(lastWk) || []);
    const allAvg = wAvgOf(list);
    // 향상도: 같은 콘텐츠·같은 직업끼리 최근 판 평균 - 그 전 판 평균 (판 수로 가중)
    const upd = improveOf(list), last10 = upd ? upd.d : null, prev10 = upd ? 0 : null;
    const tile = (v, k, sub, cls) => `<div class="dt ${cls || ''}"><b>${v}</b><span>${k}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const fmt = v => v == null ? '-' : Math.round(v);
    const delta = (a, b) => a == null || b == null ? '' : `<em class="${a - b >= 0 ? 'up' : 'down'}">${a - b >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(a - b))}</em>`;
    const bosses = new Map(); allList.forEach(x => bosses.set(x.boss, (bosses.get(x.boss) || 0) + 1));
    const jobs = new Map(); allList.forEach(x => { if (x.job) jobs.set(x.job, (jobs.get(x.job) || 0) + 1); });
    const JOBC = { '나이트': '#2f6fe4', '전사': '#2f6fe4', '암흑기사': '#2f6fe4', '건브레이커': '#2f6fe4', '백마도사': '#2e9e55', '학자': '#2e9e55', '점성술사': '#2e9e55', '현자': '#2e9e55' };
    const fmtD = t => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    bd.innerHTML = `<div class="dash dsty">
      <aside class="dside">${actMode ? `<p class="dlab">누구</p>${(renderDash.who || ['나']).map(n => `<button type="button" class="dli${who === n ? ' on' : ''}" data-who="${esc(n)}"><i style="background:${n === '나' ? '#16151a' : '#7b68d6'}"></i>${esc(n)}<span>${renderDash.cnt(n)}</span></button>`).join('')}` : ''}<p class="dlab">최근</p><button type="button" class="dli${dashFilter ? '' : ' on'}" data-f=""><i style="background:#16151a"></i>전체<span>${allList.length}</span></button>
        ${jobs.size ? `<p class="dlab">직업</p><button type="button" class="dli${dashJob ? '' : ' on'}" data-j=""><i style="background:#16151a"></i>모든 직업<span>${allList.length}</span></button>${[...jobs.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<button type="button" class="dli${dashJob === k ? ' on' : ''}" data-j="${esc(k)}"><i style="background:${JOBC[k] || '#d24545'};border-radius:3px"></i>${esc(k)}<span>${n}</span></button>`).join('')}` : ''}
        <p class="dlab">콘텐츠</p>${[...bosses.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<button type="button" class="dli${dashFilter === k ? ' on' : ''}" data-f="${esc(k)}"><i style="background:${DOT[colorOf(k)]}"></i>${esc(k)}<span>${n}</span></button>`).join('')}</aside>
      <div class="dmain">
      <h2 class="dtitle">${esc([actMode && who !== '나' ? who : '', dashJob, dashFilter].filter(Boolean).join(' · ') || (actMode && who !== '나' ? who + '의 전투 기록' : '나의 전투 기록'))}</h2>
      <p class="ddesc">${dashFilter ? `「${esc(dashFilter)}」 전투만 모아 본 점수 흐름` : (actMode ? `공격대에 넣은 판만 모아 본 ${who === '나' ? '내' : esc(who) + '의'} 점수 · 왼쪽에서 사람 · 직업 · 콘텐츠를 고를 수 있어요` : 'FFLogs에 올라간 내 보스 전투를 모아 본 점수 · 왼쪽에서 콘텐츠를 고를 수 있어요')}</p>${SCORE_BOX}
      ${actMode && who === '나' && renderDash.team && renderDash.team.length ? teamTable(renderDash.team) : ''}
      ${actMode ? '<div class="dbar" style="margin-bottom:6px"><button type="button" class="dbtn wkrep">주간 공대 리포트 →</button><span class="hint">이번 주 공대원 점수 변화 · 각자 고칠 것 1개 · 디스코드에 붙여 넣을 글</span></div>' : ''}
      <div class="dbar"><span class="hint">${list.length ? `점수가 매겨진 전투 ${list.length}개` : '아직 점수가 매겨진 전투가 없음'}${missing.length ? ` · 아직 분석 안 한 보스 전투 ${missing.length}개` : ''}${actMode && renderDash.wait ? ` · 기록을 아직 읽지 못한 전투 ${renderDash.wait}개는 10분 뒤 다시 시도해요` : ''}</span>
        ${missing.length ? `<button type="button" class="dbtn runall">＋ 최근 전투 자동 분석 (${Math.min(15, missing.length)}개)</button>` : ''}<span class="prog hint"></span></div>
      <div class="dtiles">${[['오늘', tAvg, (days.get(today) || []).length + '판', 0], ['이번 주', wAvg, `${(weeks.get(wk) || []).length}판 ${delta(wAvg, lwAvg)}`, 1], ['지난주', lwAvg, (weeks.get(lastWk) || []).length + '판', 5],
        ['향상도', last10 != null && prev10 != null ? last10 - prev10 : null, upd ? `같은 콘텐츠·직업 ${upd.n}판 기준` : '같은 콘텐츠·직업 기록이 더 필요함', 2, 1], ['전체 평균', allAvg, list.length + '판', 3]].map(([k, v, sub, c, sign]) =>
        `<div class="dcard" style="background:${PASTEL[c]};--tint:${PASTEL[c]}"><span class="pill">${k}</span><b class="serif">${v == null ? '-' : (sign && v >= 0 ? '+' : '') + Math.round(v)}${v != null && !sign ? `<small> ${gradeOf(v)}</small>` : ''}</b><em>${sub}</em></div>`).join('')}</div>
      <p class="hint dgrade">등급: <b class="gS">S</b> 90점 이상 · <b class="gA">A</b> 80~89 · <b class="gB">B</b> 65~79 · <b class="gC">C</b> 50~64 · <b class="gD">D</b> 50 미만</p>
      ${list.length ? `<div class="dtabs"><span class="on">점수 흐름</span></div><div class="dpanel"><div class="dtwo"><section><h3 class="serif">일별 평균 <small>최근 14일</small></h3>${lineChart([...days.entries()].sort().slice(-14).map(([k, v]) => [k.slice(5).replace('-', '/'), wAvgOr(v), v.length]))}</section>
        <section><h3 class="serif">주간 평균 <small>최근 8주 · 월요일 시작</small></h3>${barChart([...weeks.entries()].sort().slice(-8).map(([k, v]) => [k.slice(5).replace('-', '/') + '주', wAvgOr(v), v.length]))}</section></div>
        <div class="dtwo"><section><h3 class="serif">항목별 평균 <small>이번 주 vs 지난주</small></h3>${partsCmp(weeks.get(wk) || [], weeks.get(lastWk) || [])}</section>
        <section><h3 class="serif">콘텐츠별 <small>평균 · 최고 · 판 수</small></h3>${contentTable(list)}</section></div></div>
      <div class="dhead"><span>전투 (${list.length})</span><span class="hint">최근 것부터 · 누르면 상세 분석</span></div>
      <div class="dfights">${list.slice(-24).reverse().map(x => `<button type="button" class="dfc" data-o="${x.act ? `act|${esc(x.id)}|${esc(x.month)}` : `${esc(x.code)}:${x.fid}`}" style="background:${PASTEL[colorOf(x.boss)]};--tint:${PASTEL[colorOf(x.boss)]}">
          <span class="top"><span class="pill">${fmtD(x.at)}</span><span>${esc(x.job || '')}</span></span>
          <b class="serif">${esc(x.boss)}</b>
          <span class="meta2">${x.kill ? '클리어' : x.pct != null ? '전멸 ' + Number(x.pct).toFixed(1) + '%' : ''} · GCD ${x.up != null ? (x.up * 100).toFixed(1) + '%' : '-'} · 사망 ${x.deaths} · 기믹 실수 ${x.mist}${x.dps != null ? ' · 실전투 DPS ' + Math.round(x.dps).toLocaleString() : ''}</span>
          <span class="bot"><span class="sc g-${x.grade}">${x.score}<small>${x.grade}</small></span><span class="ring" style="--v:${x.score}"></span></span></button>`).join('')}</div>` : (actMode ? `<p class="hint" style="margin-top:20px">${esc(who)}이(가) 함께한 ACT 전투가 아직 없음.</p>` : '<p class="hint" style="margin-top:20px">전투를 열어 보거나 「최근 전투 자동 분석」을 누르면 점수가 쌓임. 점수는 이 브라우저에 저장됨.</p>')}
      </div></div>`;
    bd.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { dashFilter = b.dataset.f || null; renderDash(); }));
    bd.querySelectorAll('[data-j]').forEach(b => b.addEventListener('click', () => { dashJob = b.dataset.j || null; renderDash(); }));
    bd.querySelectorAll('.dfc[data-o]').forEach(tr => tr.addEventListener('click', () => { const o = tr.dataset.o; if (o.startsWith('act|')) { const [, id, m] = o.split('|'); window.JamLive.setBack(() => show('dash')); tab = 'fight'; window.JamLive.openIn(bd, id, m, who === '나' ? '' : who); return; } const [c, f] = o.split(':'); openFight(c, +f); }));
    { const wr = bd.querySelector('.wkrep'); if (wr) wr.addEventListener('click', () => renderWeekly()); }
    bd.querySelectorAll('tr[data-tw]').forEach(tr => tr.addEventListener('click', () => { lsSet(WHO_D, tr.dataset.tw); dashJob = null; renderDash(); }));
    bd.querySelectorAll('[data-who]').forEach(b => b.addEventListener('click', () => { lsSet(WHO_D, b.dataset.who); dashJob = null; renderDash(); }));
    bd.querySelectorAll('tr[data-o]').forEach(tr => tr.addEventListener('click', () => { const [c, f] = tr.dataset.o.split(':'); openFight(c, +f); }));
    // 저장된 전투 원본이 있는 전투는 자동으로 다시 계산(FFLogs 사용량 거의 0)
    if (missing.length && !dashBusy && !renderDash.auto) {
      renderDash.auto = 1;
      (async () => { dashBusy = true; const pg = bd.querySelector('.prog'); let n = 0;
        const tried = renderDash.tried || (renderDash.tried = new Set());
        for (const m of missing) { if (tab !== 'dash') break; if (tried.has(m.id)) continue; tried.add(m.id); if (!(await window.JamFFCache.has(m.r.code, m.f.id))) continue; if (pg) pg.textContent = `저장된 데이터로 다시 계산 중… ${++n}`; try { await window.JamFight.analyzeOnly({ code: m.r.code, fid: m.f.id, gql, cfg }); } catch (e) { break; } }
        dashBusy = false; renderDash.auto = 0; if (n && tab === 'dash') renderDash(); })();
    }
    const btn = bd.querySelector('.runall');
    if (btn) btn.addEventListener('click', async () => {
      if (dashBusy) return; dashBusy = true; btn.disabled = true;
      const todo = missing.sort((a, b) => b.at - a.at).slice(0, 15), pg = bd.querySelector('.prog');
      for (let i = 0; i < todo.length; i++) {
        pg.textContent = `${i + 1}/${todo.length} · ${todo[i].f.name} 분석 중…`;
        try { await window.JamFight.analyzeOnly({ code: todo[i].r.code, fid: todo[i].f.id, gql, cfg }); } catch (e) { pg.textContent = e.message === 'RATE' ? 'FFLogs 사용량 한도를 다 써서 멈춤 — 1시간 안에 풀리면 다시 누르기' : '중단: ' + e.message; break; }
      }
      dashBusy = false; if (tab === 'dash') renderDash();
    });
  }
  function lineChart(pts) {
    if (!pts.length) return '<p class="hint">데이터 없음</p>';
    const W = 560, H = 200, L = 30, B = 26, X = i => L + (pts.length === 1 ? (W - L) / 2 : i * (W - L - 16) / (pts.length - 1)), Y = v => H - B - v / 100 * (H - B - 12);
    let g = ''; [50, 65, 80, 90].forEach(v => { g += `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".08"/><text x="${L - 4}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`; });
    const path = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
    return `<svg class="ch" viewBox="0 0 ${W} ${H}">${g}<polyline points="${path}" fill="none" stroke="#7b68d6" stroke-width="2.5" stroke-linejoin="round"/>${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p[1])}" r="4.5" fill="#7b68d6"><title>${p[0]} · ${Math.round(p[1])}점 · ${p[2]}판</title></circle><text x="${X(i)}" y="${Y(p[1]) - 9}" text-anchor="middle" class="v">${Math.round(p[1])}</text><text x="${X(i)}" y="${H - 8}" text-anchor="middle">${p[0]}</text>`).join('')}</svg>`;
  }
  function barChart(pts) {
    if (!pts.length) return '<p class="hint">데이터 없음</p>';
    const W = 560, H = 200, L = 10, B = 26, bw = Math.min(54, (W - L) / pts.length - 12), Y = v => H - B - v / 100 * (H - B - 18);
    return `<svg class="ch" viewBox="0 0 ${W} ${H}">${pts.map((p, i) => { const x = L + i * (W - L) / pts.length + 6, c = p[1] >= 80 ? '#2e9e55' : p[1] >= 65 ? '#3f7fd6' : p[1] >= 50 ? '#e58a00' : '#d6113f'; return `<rect x="${x}" y="${Y(p[1])}" width="${bw}" height="${H - B - Y(p[1])}" rx="5" fill="${c}"><title>${p[0]} · ${Math.round(p[1])}점 · ${p[2]}판</title></rect><text x="${x + bw / 2}" y="${Y(p[1]) - 5}" text-anchor="middle" class="v">${Math.round(p[1])}</text><text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${p[0]}</text>`; }).join('')}</svg>`;
  }
  function partsCmp(a, b) {
    const keys = [...new Set([...a, ...b].flatMap(x => (x.parts || []).map(p => p.k)))];
    if (!keys.length) return '<p class="hint">이번 주·지난주 기록이 없음</p>';
    const pa = k => avg(a.flatMap(x => (x.parts || []).filter(p => p.k === k).map(p => p.v))), pb = k => avg(b.flatMap(x => (x.parts || []).filter(p => p.k === k).map(p => p.v)));
    return `<table class="dtab">${keys.map(k => { const x = pa(k), y = pb(k); return `<tr><td>${esc(k)}</td><td style="width:46%"><div class="pbar"><u style="width:${x == null ? 0 : x}%"></u><i style="left:${y == null ? -10 : y}%" title="지난주"></i></div></td><td class="n">${x == null ? '-' : Math.round(x)}</td><td class="n">${x != null && y != null ? `<em class="${x >= y ? 'up' : 'down'}">${x >= y ? '▲' : '▼'}${Math.abs(Math.round(x - y))}</em>` : ''}</td></tr>`; }).join('')}</table><p class="hint">막대 = 이번 주, 세로선 = 지난주</p>`;
  }
  function contentTable(list) {
    const m = new Map(); list.forEach(x => { const k = x.boss; if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    return `<table class="dtab"><tr><th>콘텐츠</th><th class="n">평균</th><th class="n">최고</th><th class="n">판</th></tr>${[...m.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 10).map(([k, v]) => { const a = wAvgOr(v); return `<tr><td>${esc(k)}</td><td class="n"><span class="sb g-${gradeOf(a)}">${Math.round(a)}</span></td><td class="n">${Math.max(...v.map(x => x.score))}</td><td class="n">${v.length}</td></tr>`; }).join('')}</table>`;
  }

  async function renderNotes() {
    bd.innerHTML = '<p class="hint">불러오는 중…</p>';
    const list = await loadNotes();
    if (!list.length) { bd.innerHTML = '<p class="hint">아직 저장한 반성노트가 없음. "내 기록"에서 전투를 열고 저장.</p>'; return; }
    bd.innerHTML = '';
    list.forEach(n => {
      const d = document.createElement('div'); d.className = 'note';
      d.innerHTML = `<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b>${esc(n.boss)}</b><span class="meta">${n.kill ? '클리어' : (n.pct != null ? Number(n.pct).toFixed(1) + '%' : '전멸')} · ${new Date(n.at).toLocaleString('ko-KR')}${n.job ? ' · ' + esc(n.job) : ''}${n.rank != null ? ' · 순위 ' + Math.round(n.rank) + '%' : ''} · 사망 ${n.deaths || 0}</span>
        <span style="margin-left:auto;display:flex;gap:6px"><button type="button" class="op">열기</button>${A().on ? '<button type="button" class="del">삭제</button>' : ''}</span></div>
        ${n.fb && n.fb.length ? `<ol style="margin:8px 0 0;padding-left:20px;font-size:13px">${n.fb.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${n.memo ? `<p>${esc(n.memo)}</p>` : ''}`;
      d.querySelector('.op').addEventListener('click', () => openFight(n.code, n.fid));
      const del = d.querySelector('.del'); if (del) del.addEventListener('click', async () => {
        if (!await JamUI.confirm('이 반성노트를 지울까?', { ok: '지우기' })) return;
        list.splice(list.indexOf(n), 1); await A().save(FILE, JSON.stringify(list, null, 1), '회초리 노트 삭제', '삭제됨'); renderNotes();
      });
      bd.appendChild(d);
    });
  }
})();
