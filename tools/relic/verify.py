import sys, json, random
sys.path.insert(0, '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic/tools')
from res import *

BASE = '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic'
B = json.load(open(BASE + '/relic.build.json'))

# Claims copied from consolegameswiki pages (dl/web/*.wiki): item -> (cost per unit, currency en)
WIKI_COST = {
 'Radz-at-Han Quenching Oil': (15, 'Poetics'), 'Thavnairian Mist': (20, 'Poetics'), 'Superior Enchanted Ink': (25, 'Poetics'),
 'Sacred Spring Water': (200, 'Poetics'), 'Bombard Core': (20000, 'Seal'), 'Furite Sand': (100000, 'Gil'),
 'Allagan Resin': (100000, 'Gil'), 'Bronze Lake Crystal': (100000, 'Gil'), 'Brass Kettle': (100000, 'Gil'),
 'Unidentifiable Bone': (150, 'Poetics'), 'Unidentifiable Shell': (150, 'Poetics'), 'Unidentifiable Ore': (150, 'Poetics'),
 'Unidentifiable Seeds': (150, 'Poetics'), 'Adamantite Francesca': (5000, 'Seal'), 'Titanium Alloy Mirror': (5000, 'Seal'),
 'Dispelling Arrow': (5000, 'Seal'), 'Kingcake': (5000, 'Seal'), 'Aether Oil': (350, 'Poetics'), 'Umbrite': (75, 'Poetics'),
 'Singing Cluster': (40, 'Poetics'), 'Pneumite': (100, 'Poetics'), 'Archaic Enchanted Ink': (500, 'Poetics'),
 "Pazuzu's Feather": (300, 'Protean Crystal'), "Louhi's Ice": (50, 'Pagos Crystal'), "Penthesilea's Flame": (50, 'Pyros Crystal'),
 'Thavnairian Scalepowder': (250, 'Poetics'), 'Manderium Meteorite': (500, 'Poetics'), 'Complementary Chondrite': (500, 'Poetics'),
 'Amplifying Achondrite': (500, 'Poetics'), 'Cosmic Crystallite': (500, 'Poetics'), 'Arcanite': (500, 'Tomestone'),
 'Waxing Arcanite': (500, 'Tomestone'), 'Waning Arcanite': (500, 'Tomestone'), 'Ecliptic Arcanite': (500, 'Tomestone'),
 'Rroneek Glue': (300000, 'Gil'), "Ut'ohmu Siderite": (600, 'Bicolor'), 'Umbral Clay': (500000, 'Gil'), 'Monarch Whetstone': (500000, 'Gil'),
}
# wiki stated counts per stage
WIKI_EXTRA = {'Pneumite': {'Seal': 4000}}
CUR_CLASS = {28: 'Poetics', 48: 'Tomestone', 1: 'Gil', 20: 'Seal', 21: 'Seal', 22: 'Seal', 26807: 'Bicolor',
             21801: 'Protean Crystal', 22976: 'Pagos Crystal', 24124: 'Pyros Crystal'}
WIKI_N = {
 'Thavnairian Mist': 3, 'Superior Enchanted Ink': 3, 'Alexandrite': 75, 'Bombard Core': 4, 'Sacred Spring Water': 4,
 'Unidentifiable Bone': 10, 'Adamantite Francesca': 4, 'Aether Oil': 5, 'Singing Cluster': 50, 'Pneumite': 15,
 'Archaic Enchanted Ink': 1, 'Thavnairian Scalepowder': 4, 'Tortured Memory of the Dying': 20, 'Bitter Memory of the Dying': 6,
 'Loathsome Memory of the Dying': 15, 'Timeworn Artifact': 15, 'Raw Emotion': 15, 'Manderium Meteorite': 3, 'Arcanite': 3,
 'Crystal Paste': 1200, 'Phantom Dispeller α': 100, 'Eureka Fragment': 100, 'Crystalline Scale': 5, "Penthesilea's Flame": 5,
 'Azurite Demiatma': 3, "Pazuzu's Feather": 3,
}
WIKI_NPC = {  # npc en -> (x, y) as written on the wiki
 'Auriana': (22.7, 6.7), 'Hismena': (5.8, 5.2), 'Jubrunnah': (12.2, 10.9), 'Syndony': (22, 5), 'Ardashir': (7, 11),
 'Ermina': (6.9, 7.3), 'Goplu': (13.1, 12.7), 'Rral Wuruq': (13.8, 12.7), 'Lydirceil': None, 'Zlatan': None,
}

def kr_shop_slot(shop_id, slot):
    K = S('ko', 'SpecialShop')
    row = K.d.get(str(shop_id))
    if not row: return None
    def g(c):
        i = K.idx.get(c); return row[i] if i is not None else None
    recv = g(f'Item{{Receive}}[{slot}][0]'); n = g(f'Count{{Receive}}[{slot}][0]')
    cost = []
    for j in range(3):
        c = g(f'Item{{Cost}}[{slot}][{j}]'); cn = g(f'Count{{Cost}}[{slot}][{j}]')
        if c and c != '0': cost.append((int(c), int(cn)))
    return int(recv or 0), int(n or 0), cost

def en_shop_slot(shop_id, item_id):
    for e in shops_for(item_id):
        if e['shop'] == shop_id: return e
    return None

checks = []  # (category, label, fn)

for s in B['series']:
    for st in s['stages']:
        for job, w in st['weapons'].items():
            checks.append(('weapon', s['key'], st['n'], job, w))
        if st['quest'] and st['quest'].get('id'):
            checks.append(('quest', s['key'], st['n'], None, st['quest']))
        for m in st['mats']:
            checks.append(('mat', s['key'], st['n'], None, m))
            for r in m['src']:
                if r.get('shop'):
                    checks.append(('shop', s['key'], st['n'], m, r))

random.seed(20261218)
# stratified: 8 weapons, 6 quests, 8 mats, 8 shops
pick = []
for cat, k in (('weapon', 8), ('quest', 6), ('mat', 8), ('shop', 8)):
    pool = [c for c in checks if c[0] == cat]
    pick += random.sample(pool, k)

lines = []
ok_n = 0; warn_n = 0; bad_n = 0
def rec(status, txt):
    global ok_n, warn_n, bad_n
    if status == 'OK': ok_n += 1
    elif status == 'WARN': warn_n += 1
    else: bad_n += 1
    lines.append(f'[{status}] {txt}')

KI = S('ko', 'Item'); EI = S('en', 'Item')
for i, (cat, key, n, x, o) in enumerate(pick, 1):
    head = f'{i:02d}. {cat} {key}#{n}'
    if cat == 'weapon':
        k = o['id']
        kil = KI.get(k, 'Level{Item}'); eil = EI.get(k, 'LevelItem')
        kic = KI.get(k, 'Icon'); eic = EI.get(k, 'Icon')
        st = 'OK' if (kil == eil and kic == eic and KI.get(k, 'Name')) else 'BAD'
        rec(st, f'{head} {x} {o["ko"]} (id {k}, en "{o["_en"]}") | KR IL {kil} / EN IL {eil} | KR icon {kic} / EN icon {eic}')
    elif cat == 'quest':
        k = o['id']
        kis = S('ko', 'Quest').get(k, 'Issuer{Start}'); eis = S('en', 'Quest').get(k, 'IssuerStart')
        kloc = S('ko', 'Quest').get(k, 'Issuer{Location}'); eloc = S('en', 'Quest').get(k, 'IssuerLocation')
        kx = S('ko', 'Level').get(kloc, 'X'); ex = S('en', 'Level').get(eloc, 'X')
        st = 'OK' if (kis == eis and kloc == eloc and kx == ex) else 'BAD'
        wn = WIKI_NPC.get(clean(npc_en(eis)) or '', 'n/a')
        rec(st, f'{head} 「{o["ko"]}」(id {k}, en "{o["_en"]}") | 시작 NPC KR {kis} / EN {eis} = {o["npc"]} | 위치 Level KR {kloc} / EN {eloc} → {o["place"]} ({o["x"]}, {o["y"]})' + (f' | 위키 좌표 {wn}' if wn not in ('n/a', None) else ''))
    elif cat == 'mat':
        k = o['id']; en = o['_en']
        if o.get('_event'):
            kn = S('ko', 'EventItem').get(k, 'Name'); enn = S('en', 'EventItem').get(k, 'Name')
            st = 'OK' if kn and enn else 'BAD'
            rec(st, f'{head} {o["ko"]} (EventItem {k}) | EN "{clean(enn)}" | 수량 {o["n"]} (위키: 책 9권 중 1권 / 1개)')
            continue
        kic = KI.get(k, 'Icon'); eic = EI.get(k, 'Icon')
        wn = WIKI_N.get(en)
        st = 'OK' if kic == eic and KI.get(k, 'Name') else 'BAD'
        if wn is not None and wn != o['n']: st = 'BAD'
        rec(st, f'{head} {o["ko"]} (id {k}, en "{en}") x{o["n"]} | KR icon {kic} / EN icon {eic} | 위키 수량 {wn if wn is not None else "표기 없음"}')
    elif cat == 'shop':
        m = x; sh = o['shop']
        en = m['_en']
        txt = f'{head} {m["ko"]} ← {sh["npc"]} ({sh["place"]} {sh["x"]}, {sh["y"]}) 비용 ' + ', '.join(f'{c["ko"]} {c["n"]}' for c in sh['cost'])
        status = 'OK'
        if '_shop_id' in sh:
            e = en_shop_slot(sh['_shop_id'], m['id'])
            kr = kr_shop_slot(sh['_shop_id'], e['slot']) if e else None
            if not e or not kr: status = 'BAD'; txt += ' | KR/EN 교환표 못 찾음'
            else:
                kr_cost = [(cost_item(c), cn) for c, cn in kr[2]]
                en_cost = [(cost_item(c), cn) for c, cn in e['cost']]
                txt += f' | EN SpecialShop {sh["_shop_id"]} slot {e["slot"]}: {en_cost} / KR: recv {kr[0]} {kr_cost}'
                if kr[0] != m['id'] or kr_cost != en_cost: status = 'BAD'
        elif '_gilshop_id' in sh:
            kp = KI.get(m['id'], 'Price{Mid}'); ep = EI.get(m['id'], 'PriceMid')
            txt += f' | GilShop {sh["_gilshop_id"]}: KR Price{{Mid}} {kp} / EN PriceMid {ep}'
            if kp != ep: status = 'BAD'
        else:
            txt += ' | 총사령부 군표 상점(GCScripShopItem)'
        wmap = {}
        if en in WIKI_COST: wmap[WIKI_COST[en][1]] = WIKI_COST[en][0]
        wmap.update(WIKI_EXTRA.get(en, {}))
        cls = CUR_CLASS.get(sh['cost'][0]['id']) if sh['cost'] else None
        if cls in wmap:
            got = sh['cost'][0]['n']
            txt += f' | 위키 {wmap[cls]} ({cls})'
            if got != wmap[cls]:
                status = 'BAD' if status == 'OK' else status
        elif wmap:
            txt += f' | 위키에는 다른 통화만 적힘 {wmap} → 이 교환처 수치는 데이터 두 곳만 대조'
            if status == 'OK': status = 'WARN'
        else:
            txt += ' | 위키 비용 표기 없음'
            if status == 'OK': status = 'WARN'
        npc_en_name = clean(npc_en(sh.get('_npc_id'))) if sh.get('_npc_id') else None
        wc = WIKI_NPC.get(npc_en_name or '')
        if wc:
            d = max(abs(wc[0] - (sh['x'] or 0)), abs(wc[1] - (sh['y'] or 0)))
            txt += f' | 위키 NPC 좌표 {wc} (차이 {d:.1f})'
            if d > 1.0 and status == 'OK': status = 'WARN'
        rec(status, txt)

hdr = [
 '고대무기 데이터 대조 결과 (무작위 30개, seed 20261218)',
 '출처 A: 한국어 게임 데이터 (Ra-Workspace/ffxiv-datamining-ko)',
 '출처 B: 영어 게임 데이터 (xivapi/ffxiv-datamining csv/en) — 같은 번호의 행을 비교',
 '출처 C: consolegameswiki 위키 본문 (수량·비용·좌표가 적혀 있는 경우)',
 f'결과: OK {ok_n} / WARN {warn_n} / BAD {bad_n}',
 '',
]
open(BASE + '/verify.txt', 'w').write('\n'.join(hdr + lines) + '\n')
print('\n'.join(hdr + lines))
