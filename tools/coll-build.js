// tools/coll-build.js — 수집 도감(탈것 · 꼬마 친구 · 오케스트리온) 데이터 묶기
// 사용: node tools/coll-build.js [CSV 받을 폴더]
//   폴더를 안 주면 임시 폴더를 새로 만들어 받음. 이미 받은 CSV 가 그 폴더에 있으면 다시 받지 않음.
// 원본: 한국 서버 게임 데이터 CSV (Ra-Workspace/ffxiv-datamining-ko) — 이름·설명은 모두 한섭 공식 글.
// 출력: data/coll/mount.json · minion.json · orch.json (목록) + *-lore.json (자세한 설명, 카드를 펼 때만 받음)
//
// 목록 파일 모양: { v, n: 만든 날, C: {화폐 아이템 id: [이름, 아이콘]}, J: [제작 종류 이름...], G?: [분류 이름...], E: [...] }
//   E 한 줄 = [id, 이름, 아이콘, 짧은 설명, 해금 아이템 [id, 이름, 아이콘] | 0, 얻는 법 [...], 덤, 이벤트]
//   얻는 법 한 칸 = ['g', 길] · ['s', 화폐 id, 개수] · ['r', 제작 종류 번호, 레벨]
//   덤: 탈것 = 함께 타는 인원(0 이면 혼자) · 오케스트리온 = [분류 번호, 게임 속 얻는 곳 글] · 꼬마 친구 = 0
//   E[7] 기간 한정 이벤트 = 0 | [이름, 근거 글자들]  (근거: q = 이벤트 퀘스트 보상 · s = 이벤트 교환 상점 · o = 악보 분류/안내 글)
//     · q: Quest 의 JournalGenre 가 JournalCategory 97 「기간 한정 이벤트」인 퀘스트의 보상(Item{Reward} · OptionalItem{Reward})에 해금 아이템이 있음.
//          이름 = 그 JournalGenre 이름(수호천절 · 별빛축제 · 신생제 …).
//     · s: SpecialShop 이름에 「이벤트」가 든 상점(기간 한정 이벤트 보상 교환 등)에서 받는 해금 아이템.
//     · o: 오케스트리온 분류(OrchestrionCategory)가 「기간 한정」이거나 게임 속 안내 글에 「기간 한정 이벤트」가 있음.
//     · 넣지 않은 것: 「유료 구매 또는 이벤트로 획득」(유료와 섞여 구분 불가) · 희소 석판(방랑 모그리) 교환품 — 데이터에 이벤트라고 이어지는 칸이 없음.
//     · 주의: 한섭 Quest.csv 는 칸 이름 줄과 값이 128칸쯤 밀려 있어, 아는 퀘스트로 밀린 칸 수를 찾아 맞춘다(아래 must).
// 여기서는 게임 데이터로 바로 이어지는 것(해금 아이템 → 길 상점 / 교환 상점 / 제작법)만 넣고,
// 끝에 tools/coll-src.js 를 이어 돌려 나머지 얻는 법 · 우호부족 · 상점 위치(where.json)를 채운다 (자료 모양은 그 파일 머리말에).
// data/coll 은 이 도구만 다시 돌리면 똑같이 나온다 — 사람이 확인한 표는 tools/data/coll-ko.json.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), https = require('https');

const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const SHEETS = ['Mount', 'MountTransient', 'Companion', 'CompanionTransient', 'Orchestrion', 'OrchestrionUiparam', 'OrchestrionCategory',
  'Item', 'ItemAction', 'GilShopItem', 'SpecialShop', 'TomestonesItem', 'Recipe', 'RecipeLevelTable', 'CraftType', 'Quest', 'JournalGenre'];
const DIR = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'coll-csv-'));
const OUT = path.join(__dirname, '..', 'data', 'coll');

function get(url, dst, n = 0) {
  return new Promise((ok, no) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && n < 5) { res.resume(); return get(res.headers.location, dst, n + 1).then(ok, no); }
      if (res.statusCode !== 200) { res.resume(); return no(new Error(url + ' HTTP ' + res.statusCode)); }
      const f = fs.createWriteStream(dst + '.part'); res.pipe(f);
      f.on('finish', () => f.close(() => { fs.renameSync(dst + '.part', dst); ok(); }));
      f.on('error', no);
    }).on('error', no);
  });
}

// CSV 읽기 — 따옴표 안 줄바꿈 · "" 처리. 1줄 = 번호, 2줄 = 칸 이름, 3줄 = 칸 종류, 4줄부터 값
function parse(txt) {
  const rows = []; let row = [], f = '', q = false, i = txt.charCodeAt(0) === 0xFEFF ? 1 : 0;
  for (const n = txt.length; i < n; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}
function sheet(name) {
  const r = parse(fs.readFileSync(path.join(DIR, name + '.csv'), 'utf8'));
  const head = r[1], rows = r.slice(3).filter(x => x.length > 1);
  const col = h => { const i = head.indexOf(h); if (i < 0) throw new Error(name + ': 칸 없음 ' + h); return i; };
  const by = {}; rows.forEach(x => { by[x[0]] = x; });
  return { head, rows, col, by };
}
// 칸 이름이 기대와 같은지 (값이 한 칸 밀린 시트가 있어서 아는 줄로 확인)
function must(cond, msg) { if (!cond) throw new Error('확인 실패: ' + msg); }
const clean = s => String(s || '').replace(/\r/g, '').trim();
// 이야기 글: 들여쓰기 표시는 빼고, 캐릭터마다 이름이 갈리는 곳은 나올 수 있는 이름을 모두 적음
const cleanL = s => clean(clean(s).replace(/<Switch\(.*?<\/Switch>/gs, m => [...new Set(m.replace(/<[^>]+>/g, '|').split('|').map(x => x.trim()).filter(Boolean))].join(' · ') + ' 중 하나').replace(/<br\s*\/?>/gi, ' ').replace(/<[A-Za-z/][^>]*>/g, ''));

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  for (const s of SHEETS) {
    const dst = path.join(DIR, s + '.csv');
    if (!fs.existsSync(dst)) { process.stdout.write('받는 중 ' + s + '\n'); await get(KO + s + '.csv', dst); }
  }
  const Item = sheet('Item'), IA = sheet('ItemAction'), Mount = sheet('Mount'), MT = sheet('MountTransient'),
    Comp = sheet('Companion'), CT = sheet('CompanionTransient'), Orch = sheet('Orchestrion'), OU = sheet('OrchestrionUiparam'),
    OC = sheet('OrchestrionCategory'), GSI = sheet('GilShopItem'), SS = sheet('SpecialShop'), TI = sheet('TomestonesItem'),
    Rec = sheet('Recipe'), RLT = sheet('RecipeLevelTable'), CR = sheet('CraftType'), Q = sheet('Quest'), JG = sheet('JournalGenre');

  const iName = Item.col('Name'), iIcon = Item.col('Icon'), iAct = Item.col('ItemAction'), iAdd = Item.col('AdditionalData'), iPrice = Item.col('Price{Mid}');
  must(Item.by['1'][iName] === '길' && Item.by['28'][iName] === '알라그 석판: 시학', 'Item 이름 칸');
  const aType = IA.col('Type'), aD0 = IA.col('Data[0]');
  const mName = Mount.col('Singular'), mIcon = Mount.col('Icon'), mOrder = Mount.col('Order'), mSeat = Mount.col('ExtraSeats');
  must(Mount.by['1'][mName] === '내 초코보' && Mount.by['1'][mIcon] === '4001', 'Mount 칸');
  const cName = Comp.col('Singular'), cIcon = Comp.col('Icon');
  must(Comp.by['1'][cName] === '꼬마 봄' && Comp.by['1'][cIcon] === '4403', 'Companion 칸');
  const oName = Orch.col('Name'), oDesc = Orch.col('Description'), ouCat = OU.col('OrchestrionCategory'), ocName = OC.col('Name'), ocOrd = OC.col('Order'), ocHide = OC.col('HideOrder');
  const mtD = MT.col('Description'), mtL = MT.col('Description{Enhanced}'), mtT = MT.col('Tooltip');
  const ctD = CT.col('Description'), ctL = CT.col('Description{Enhanced}'), ctT = CT.col('Tooltip');

  // ── 해금 아이템: ItemAction 종류 1322 = 탈것(Data[0]) · 853 = 꼬마 친구(Data[0]) · 25183 = 오케스트리온(아이템 AdditionalData)
  const UNL = { m: {}, c: {}, o: {} };
  for (const r of Item.rows) {
    const a = IA.by[r[iAct]]; if (!a || r[iAct] === '0' || !r[iName]) continue;
    const t = a[aType], k = t === '1322' ? 'm' : t === '853' ? 'c' : t === '25183' ? 'o' : null; if (!k) continue;
    const tid = k === 'o' ? r[iAdd] : a[aD0]; if (!tid || tid === '0') continue;
    (UNL[k][tid] = UNL[k][tid] || []).push(r[0]);
  }
  must(UNL.m['1'] && UNL.m['1'].some(i => Item.by[i][iName] === '초코보 호루라기'), '탈것 해금 아이템');
  must(UNL.c['1'] && UNL.c['1'].some(i => Item.by[i][iName] === '꼬마 봄'), '꼬마 친구 해금 아이템');

  // ── 길 상점: GilShopItem 의 Item 칸 · 값은 아이템의 Price{Mid}
  const gilItem = {}; const gI = GSI.col('Item');
  for (const r of GSI.rows) { const it = r[gI]; if (it && it !== '0') gilItem[it] = +Item.by[it][iPrice] || 0; }

  // ── 교환 상점: SpecialShop. 칸 묶음이 60칸씩 → 받는 아이템 i 의 비용 j 는 Item{Cost}[0][j] 시작 칸 + i
  const sName = SS.col('Name'), sRecv = SS.col('Item{Receive}[0][0]'), sCur = SS.col('UseCurrencyType');
  const sCost = [0, 1, 2].map(j => SS.col(`Item{Cost}[0][${j}]`)), sCnt = [0, 1, 2].map(j => SS.col(`Count{Cost}[0][${j}]`));
  must(sCost[1] - sCost[0] === 240 && SS.col('Count{Receive}[0][0]') - sRecv === 60, 'SpecialShop 칸 간격');
  // 석판 번호 → 아이템 (UseCurrencyType 2 · 4): TomestonesItem 의 Tomestones 칸
  const tomb = {}; { const tI = TI.col('Item'), tT = TI.col('Tomestones'); TI.rows.forEach(r => { if (r[tT] !== '0') tomb[r[tT]] = r[tI]; }); }
  must(Item.by[tomb['1']][iName] === '알라그 석판: 시학', '석판 번호표');
  // UseCurrencyType 16 의 작은 번호는 게임 데이터 안에서 어느 화폐인지 이어지지 않아 넣지 않음(얻는 법 비움)
  const curOf = (id, ty) => {
    id = +id; if (!id) return null;
    if ((ty === '2' || ty === '4') && id < 10) return tomb[id] || null;
    if (ty === '16' && id < 10) return null;
    return Item.by[id] && Item.by[id][iName] ? String(id) : null;
  };
  const shopOf = {};
  for (const r of SS.rows) {
    if (/테스트/.test(r[sName])) continue;
    for (let i = 0; i < 60; i++) {
      const it = r[sRecv + i]; if (!it || it === '0') continue;
      const cs = []; let bad = false;
      for (let j = 0; j < 3; j++) { const c = r[sCost[j] + i], n = +r[sCnt[j] + i]; if (!c || c === '0') continue; const cur = curOf(c, r[sCur]); if (!cur) { bad = true; break; } cs.push([cur, n]); }
      if (bad || !cs.length) continue;
      (shopOf[it] = shopOf[it] || []).push(cs);
    }
  }
  // ── 기간 한정 이벤트: 해금 아이템 id → [이름, 근거]
  const isUnl = new Set(); Object.values(UNL).forEach(o => Object.values(o).forEach(L => L.forEach(i => isUnl.add(i))));
  const EVI = {}, GEN = '기간 한정 이벤트';
  const evAdd = (it, name, why) => { const o = EVI[it] || (EVI[it] = [GEN, '']); if (name && o[0] === GEN) o[0] = name; if (!o[1].includes(why)) o[1] += why; };
  { // 퀘스트 보상 — 밀린 칸 수 S 찾기: 보상 칸에 해금 아이템이 가장 많이 걸리는 S
    const jgName = JG.col('Name'), jgCat = JG.col('JournalCategory'), qName = Q.col('Name');
    const rw = [...[0, 1, 2, 3, 4, 5, 6].map(i => Q.col(`Item{Reward}[${i}]`)), ...[0, 1, 2, 3, 4].map(i => Q.col(`OptionalItem{Reward}[${i}]`))];
    const qG = Q.col('JournalGenre');
    let S = 0, best = -1;
    for (let s = 0; s <= 256; s++) { let n = 0; for (const r of Q.rows) if (isUnl.has(r[rw[0] + s])) n++; if (n > best) { best = n; S = s; } }
    const anchor = Q.rows.find(r => r[qName] === '삼림도시의 수호천절과 변신');
    must(anchor && JG.by[anchor[qG + S]] && JG.by[anchor[qG + S]][jgName] === '수호천절', 'Quest 밀린 칸 수(JournalGenre) S=' + S);
    const pump = Q.rows.find(r => rw.some(c => r[c + S] && Item.by[r[c + S]] && Item.by[r[c + S]][iName] === '걸어다니는 호박'));
    must(pump && JG.by[pump[qG + S]][jgName] === '수호천절', 'Quest 보상 칸(걸어다니는 호박 = 수호천절)');
    const evG = {}; JG.rows.forEach(r => { if (r[jgCat] === '97' && clean(r[jgName])) evG[r[0]] = clean(r[jgName]); });
    must(Object.values(evG).includes('별빛축제'), 'JournalCategory 97 = 기간 한정 이벤트');
    for (const r of Q.rows) { const g = evG[r[qG + S]]; if (!g) continue; for (const c of rw) { const it = r[c + S]; if (isUnl.has(it)) evAdd(it, g === '기간 한정 퀘스트' || g === '기타 기간 한정 이벤트' ? '' : g, 'q'); } }
  }
  for (const r of SS.rows) { // 이름에 「이벤트」가 든 교환 상점
    if (!/이벤트/.test(r[sName]) || /테스트/.test(r[sName])) continue;
    for (let i = 0; i < 60; i++) { const it = r[sRecv + i]; if (isUnl.has(it)) evAdd(it, '', 's'); }
  }
  const evOf = (items) => { let o = 0; for (const it of items || []) { const x = EVI[it]; if (!x) continue; if (!o) o = [x[0], x[1]]; else { if (o[0] === GEN) o[0] = x[0]; for (const w of x[1]) if (!o[1].includes(w)) o[1] += w; } } return o; };

  // ── 제작법: Recipe 의 Item{Result} · 제작 종류 · 레벨(RecipeLevelTable.ClassJobLevel)
  const rRes = Rec.col('Item{Result}'), rCt = Rec.col('CraftType'), rLv = Rec.col('RecipeLevelTable'), lvCol = RLT.col('ClassJobLevel');
  const recOf = {};
  for (const r of Rec.rows) { const it = r[rRes]; if (!it || it === '0') continue; const lv = RLT.by[r[rLv]] ? +RLT.by[r[rLv]][lvCol] : 0; (recOf[it] = recOf[it] || []).push([+r[rCt], lv]); }
  const J = CR.rows.map(r => r[CR.col('Name')]);
  must(J[0] === '목공' && J[7] === '요리', 'CraftType 이름');

  const C = {}; // 쓴 화폐
  function howTo(items) {
    const out = [], seen = new Set();
    const add = (x) => { const k = x.join('|'); if (!seen.has(k)) { seen.add(k); out.push(x); } };
    for (const it of items) {
      if (gilItem[it]) add(['g', gilItem[it]]);
      for (const cs of shopOf[it] || []) { // 비용이 여러 개면 첫째 화폐만 대표로 · 나머지는 이어 붙임
        cs.forEach(([cur]) => { if (!C[cur]) C[cur] = [Item.by[cur][iName], +Item.by[cur][iIcon]]; });
        add(['s', ...cs.flat().map((v, i) => i % 2 ? v : +v)]);
      }
      for (const [ct, lv] of recOf[it] || []) add(['r', ct, lv]);
    }
    return out.slice(0, 6);
  }
  const unlockOf = (items) => { const it = (items || [])[0]; return it ? [+it, Item.by[it][iName], +Item.by[it][iIcon]] : 0; };
  // 짧은 설명: 첫 줄 「…에 올라탑니다 / …을 불러낸다」는 이름만 되풀이라 뺌
  const shortDesc = s => { s = clean(s); const L = s.split('\n'); if (L.length > 1 && /(올라탑니다|불러낸다|불러냅니다)\.?$/.test(L[0])) L.shift(); return L.join(' ').trim(); };

  const write = (f, o) => { const p = path.join(OUT, f); fs.writeFileSync(p, JSON.stringify(o)); return fs.statSync(p).size; };
  fs.mkdirSync(OUT, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  const stat = {};

  // 탈것 — 이름 있고 Order 가 -1 이 아닌 것 (Order -1 = 퀘스트 연출용 마도 아머 등, 수집 목록에 안 나옴)
  { const E = [], L = {};
    for (const r of Mount.rows) {
      if (!clean(r[mName]) || r[mOrder] === '-1' || r[mIcon] === '0') continue;
      const id = r[0], t = MT.by[id] || [], it = UNL.m[id];
      E.push([+id, clean(r[mName]), +r[mIcon], shortDesc(t[mtD]), unlockOf(it), howTo(it || []), +r[mSeat] || 0, evOf(it)]);
      if (clean(t[mtL]) || clean(t[mtT])) L[id] = [cleanL(t[mtL]), cleanL(t[mtT])];
    }
    const C1 = {}; E.forEach(e => e[5].forEach(h => { if (h[0] === 's') for (let i = 1; i < h.length; i += 2) C1[h[i]] = C[h[i]]; }));
    stat.mount = { n: E.length, unlock: E.filter(e => e[4]).length, how: E.filter(e => e[5].length).length, ev: E.filter(e => e[7]).length, bytes: write('mount.json', { v: 1, n: day, C: C1, J, E }), lore: write('mount-lore.json', L) };
  }
  // 꼬마 친구 — 이름 있는 것
  { const E = [], L = {};
    for (const r of Comp.rows) {
      if (!clean(r[cName]) || r[cIcon] === '0') continue;
      const id = r[0], t = CT.by[id] || [], it = UNL.c[id];
      E.push([+id, clean(r[cName]), +r[cIcon], shortDesc(t[ctD]), unlockOf(it), howTo(it || []), 0, evOf(it)]);
      if (clean(t[ctL]) || clean(t[ctT])) L[id] = [cleanL(t[ctL]), cleanL(t[ctT])];
    }
    const C1 = {}; E.forEach(e => e[5].forEach(h => { if (h[0] === 's') for (let i = 1; i < h.length; i += 2) C1[h[i]] = C[h[i]]; }));
    stat.minion = { n: E.length, unlock: E.filter(e => e[4]).length, how: E.filter(e => e[5].length).length, ev: E.filter(e => e[7]).length, bytes: write('minion.json', { v: 1, n: day, C: C1, J, E }), lore: write('minion-lore.json', L) };
  }
  // 오케스트리온 — 이름 있고 분류(OrchestrionUiparam)가 있는 것 · 분류 이름은 OrchestrionCategory (Order 순)
  { const E = [];
    const cats = OC.rows.filter(r => clean(r[ocName]) && r[0] !== '1' && r[0] !== '0').sort((a, b) => +a[ocOrd] - +b[ocOrd]);
    const G = cats.map(r => clean(r[ocName])), gIdx = {}; cats.forEach((r, i) => { gIdx[r[0]] = i; });
    for (const r of Orch.rows) {
      if (!clean(r[oName])) continue;
      const u = OU.by[r[0]], cat = u ? u[ouCat] : '0'; if (!(cat in gIdx)) continue;
      const id = r[0], it = UNL.o[id], un = unlockOf(it);
      const ds = clean(r[oDesc]).replace(/\n/g, ' · ');
      let ev = evOf(it); if (G[gIdx[cat]] === '기간 한정' || /기간 한정 이벤트/.test(ds)) { ev = ev || [GEN, '']; if (!ev[1].includes('o')) ev[1] += 'o'; }
      E.push([+id, clean(r[oName]), un ? un[2] : 0, '', un, howTo(it || []), [gIdx[cat], ds], ev]);
    }
    const C1 = {}; E.forEach(e => e[5].forEach(h => { if (h[0] === 's') for (let i = 1; i < h.length; i += 2) C1[h[i]] = C[h[i]]; }));
    stat.orch = { n: E.length, unlock: E.filter(e => e[4]).length, how: E.filter(e => e[5].length).length, desc: E.filter(e => e[6][1]).length, ev: E.filter(e => e[7]).length, bytes: write('orch.json', { v: 1, n: day, C: C1, J, G, E }) };
  }
  console.log(JSON.stringify(stat, null, 1));
  console.log('CSV 폴더', DIR);
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'coll-src.js'), DIR], { stdio: 'inherit' });
})().catch(e => { console.error(e); process.exit(1); });
