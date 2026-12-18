import sys, re, json, functools
sys.path.insert(0, '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic/tools')
from res import *
from spec import SERIES
from tips import STAGE_TIP, SRC_TIP, ABOUT, SHARE

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic/relic.build.json'
NOTES = []
GAPS = []   # (path, field, reason)

# --- jobs
@functools.lru_cache(None)
def job_maps():
    E = S('en', 'ClassJob'); K = S('ko', 'ClassJob')
    ab2ko = {}
    for k, row in E.rows():
        ab = row[E.col('Abbreviation')]
        if ab and k != '0':
            ab2ko.setdefault(ab, clean(K.get(k, 'Name')))
    return ab2ko

def cjc_abbr(cjc):
    return S('en', 'ClassJobCategory').get(cjc, 'Name')

# --- weapons for a stage
def stage_weapons(sel, jobs):
    il = sel[0]; rx = re.compile(sel[1]) if sel[1] else None; rar = sel[2] if len(sel) > 2 else None
    E = S('en', 'Item')
    found = {}
    for k, row in E.rows():
        if int(row[E.col('LevelItem')] or 0) != il: continue
        if row[E.col('EquipSlotCategory')] not in ('1', '2', '13'): continue
        if rar and row[E.col('Rarity')] != rar: continue
        n = clean(row[E.col('Name')]) or ''
        if rx and not rx.search(n): continue
        if 'Replica' in n: continue
        ab = cjc_abbr(row[E.col('ClassJobCategory')])
        if ab not in jobs: continue
        shield = row[E.col('EquipSlotCategory')] == '2'
        key = ab + ('#shield' if shield else '')
        found.setdefault(key, []).append(k)
    out = {}
    ab2ko = job_maps()
    for j in jobs:
        for key in (j, j + '#shield'):
            if key not in found: continue
            if len(found[key]) > 1:
                NOTES.append(f'stage IL{il}: {key} 후보 여러 개 {found[key]} → 첫 번째 사용')
            it = item_by_id(found[key][0])
            name = ab2ko[j] + (' 방패' if key.endswith('#shield') else '')
            out[name] = {'id': it['id'], 'ko': clean(it['ko']), 'icon': it['icon'], '_en': it['en'], '_kr': it['kr']}
    missing = [j for j in jobs if j not in found]
    return out, missing

# --- locations
NPC_FALLBACK = {
    # NPC without Level row in game data; zone + coords from consolegameswiki pages (dl/web)
    'Ermina': ('Phantom Village', 6.9, 7.3),
    'Dodokkuli': ('Phantom Village', 6.7, 7.1),
    1003270: ('Upper La Noscea', 26.0, 26.0),   # Junkmonger, Jijiroon's Trading Post
    1000230: ('North Shroud', 29.0, 19.0),      # Tool Supplier & Mender, Hyrstmill
    1048382: ('Tuliyollal', 13.1, 12.7),        # Goplu
}
# SpecialShop whose NPC link is not decodable from ENpcData/TopicSelect/PreHandler/CustomTalk/FateShop.
# NPC named on consolegameswiki; the NPC exists in data (name resolved by id).
SHOP_NPC_OVERRIDE = {1769635: [1016289]}  # Luminous Crystal Exchange -> Syndony

def npc_place(nid):
    locs = npc_loc(nid)
    if locs:
        l = locs[0]
        return l['place'], l['x'], l['y']
    en = clean(npc_en(nid)) or ''
    for k, v in NPC_FALLBACK.items():
        if (isinstance(k, int) and k == int(nid)) or (isinstance(k, str) and en.lower() == k.lower()):
            pn = placename(v[0])
            NOTES.append(f'NPC {en}({nid}) 좌표는 게임 데이터 Level 에 없어 위키 좌표 사용: {v[1]}, {v[2]}')
            return (pn[0]['ko'] if pn else None), v[1], v[2]
    return None, None, None

def tome_ko(cid):
    real = cost_item(cid)
    it = item_by_id(real)
    return {'id': real, 'ko': clean(it['ko']), 'n': None}

# --- source builders
def src_shop(item_id):
    res = []
    seen = set()
    for e in shops_for(item_id):
        npcs = shop_npcs(e['shop']) or fate_shop_npcs(e['shop']) or [str(x) for x in SHOP_NPC_OVERRIDE.get(e['shop'], [])]
        if e['shop'] in SHOP_NPC_OVERRIDE: NOTES.append(f'SpecialShop {e["shop"]} 의 NPC 연결은 데이터에서 풀지 못해 위키의 NPC({npc_en(SHOP_NPC_OVERRIDE[e["shop"]][0])})로 맞춤')
        for nid in npcs:
            place, x, y = npc_place(nid)
            if place is None: continue
            cost = []
            for cid, cn in e['cost']:
                real = cost_item(cid)
                cost.append({'id': real, 'ko': clean(item_by_id(real)['ko']), 'n': cn})
            key = (npc_ko(nid), tuple((c['id'], c['n']) for c in cost))
            if key in seen: continue
            seen.add(key)
            src = {'type': 'shop', 'ko': clean(npc_ko(nid)), 'where': place, 'x': x, 'y': y,
                   'shop': {'npc': clean(npc_ko(nid)), 'place': place, 'x': x, 'y': y, 'cost': cost,
                            '_shop_id': e['shop'], '_npc_id': int(nid), '_recv': e['n']}}
            if e['n'] != 1:
                src['tip'] = f'한 번 교환에 {e["n"]}개를 받아요.'
            res.append(src)
    # cap: prefer tomestone / gil / seal / same-series currencies; keep at most 3
    if len(res) > 3:
        pref = [r for r in res if any(c['id'] in (1, 28, 47, 48, 49, 20, 21, 22) for c in r['shop']['cost'])]
        rest = [r for r in res if r not in pref]
        other_n = len(rest)
        res = (pref + rest)[:3] if pref else res[:3]
        if other_n and pref:
            res[0] = dict(res[0]); res[0]['tip'] = f'이 밖에도 다른 교환처 {other_n}곳(부족 통화 등)에서 교환할 수 있어요.'
    return res

@functools.lru_cache(None)
def _fate_shop():
    F = S('en', 'FateShop'); d = {}
    for k, row in F.rows():
        for i in range(3):
            v = row[F.col(f'SpecialShop[{i}]')]
            if v and v != '0': d.setdefault(int(v), []).append(k)
    return d

def fate_shop_npcs(shop):
    return _fate_shop().get(int(shop), [])

@functools.lru_cache(None)
def _gil_index():
    G = S('en', 'GilShopItem'); d = {}
    for k, row in G.rows():
        shop = k.split('.')[0]
        d.setdefault(row[G.col('Item')], set()).add(shop)
    return d

def src_gil(item_id):
    res = []
    price = S('en', 'Item').get(item_id, 'PriceMid')
    for shop in sorted(_gil_index().get(str(item_id), ()), key=int):
        for nid in shop_npcs(shop):
            place, x, y = npc_place(nid)
            if place is None: continue
            res.append({'type': 'shop', 'ko': clean(npc_ko(nid)), 'where': place, 'x': x, 'y': y,
                        'shop': {'npc': clean(npc_ko(nid)), 'place': place, 'x': x, 'y': y,
                                 'cost': [{'id': 1, 'ko': clean(item_by_id(1)['ko']), 'n': int(price)}],
                                 '_gilshop_id': int(shop), '_npc_id': int(nid)}})
    return res

GC_QM = ['Storm Quartermaster', 'Serpent Quartermaster', 'Flame Quartermaster']
def src_gc(item_id):
    G = S('en', 'GCScripShopItem')
    seals = None
    for k, row in G.rows():
        if row[G.col('Item')] == str(item_id):
            seals = int(row[G.col('CostGCSeals')]); break
    if seals is None: return []
    seal_items = {'Storm Quartermaster': 'Storm Seal', 'Serpent Quartermaster': 'Serpent Seal', 'Flame Quartermaster': 'Flame Seal'}
    res = []
    for q in GC_QM:
        ids = npc_by_en(q)
        for nid in ids:
            place, x, y = npc_place(nid)
            if place is None: continue
            si = item(seal_items[q])
            res.append({'type': 'shop', 'ko': clean(npc_ko(nid)), 'where': place, 'x': x, 'y': y,
                        'shop': {'npc': clean(npc_ko(nid)), 'place': place, 'x': x, 'y': y,
                                 'cost': [{'id': si['id'], 'ko': clean(si['ko']), 'n': seals}], '_npc_id': int(nid)},
                        'tip': '총사령부 계급 조건이 있을 수 있어요.'})
            break
    return res

CRAFT_JOB = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL']
def src_craft(item_id):
    R = S('en', 'Recipe'); jobs = []
    for k, row in R.rows():
        if row[R.col('ItemResult')] == str(item_id):
            ct = int(row[R.col('CraftType')])
            if 0 <= ct < 8: jobs.append(job_maps()[CRAFT_JOB[ct]])
    if not jobs: return []
    return [{'type': 'craft', 'ko': ' · '.join(dict.fromkeys(jobs)), 'where': None, 'x': None, 'y': None}]

def zone_ko(en):
    p = placename(en)
    return p[0]['ko'] if p else None

def duty_ko(d):
    if d.startswith('pn:'):
        return place_ko(d[3:])
    if d.startswith('pfx:'):
        v = place_ko(d[4:]) or ''
        return v.split(':')[0].strip() or None
    c = cfc(d)
    return clean(c[0]['ko']) if c else None

def build_src(sr, item_id):
    kind = sr[0]
    if kind == 'shop': return src_shop(item_id)
    if kind == 'gil': return src_gil(item_id)
    if kind == 'gc': return src_gc(item_id)
    if kind == 'craft': return src_craft(item_id)
    if kind == 'market':
        return [{'type': 'market', 'ko': None, 'where': None, 'x': None, 'y': None}]
    if kind == 'fate':
        names = []
        for fn in sr[1]:
            fs = sorted(fate(fn), key=lambda f: -f['id'])
            if fs and fs[0]['ko']: names.append(clean(fs[0]['ko']))
            else: NOTES.append(f'돌발 임무 이름 못 찾음: {fn}')
        z = zone_ko(sr[2])
        o = {'type': 'fate', 'ko': ' · '.join(names) if names else None, 'where': z, 'x': None, 'y': None}
        if sr[3]: o['tip'] = SRC_TIP[sr[3]]
        return [o]
    if kind == 'duty':
        names = [duty_ko(d) for d in sr[1]]
        o = {'type': 'duty', 'ko': ' · '.join(n for n in names if n), 'where': zone_ko(sr[2]) if sr[2] else None, 'x': None, 'y': None}
        if sr[3]: o['tip'] = SRC_TIP[sr[3]]
        return [o]
    if kind == 'drop':
        o = {'type': 'drop', 'ko': None, 'where': zone_ko(sr[1]), 'x': None, 'y': None}
        if sr[2]: o['tip'] = SRC_TIP[sr[2]]
        return [o]
    if kind == 'quest':
        names = []
        for qn in sr[1]:
            q = quest(qn)
            if q: names.append(q[0])
        o = {'type': 'quest', 'ko': ' · '.join(q['ko'] for q in names), 'where': names[0]['place'] if names else None,
             'x': names[0]['x'] if names else None, 'y': names[0]['y'] if names else None}
        if names: o['_quest_ids'] = [q['id'] for q in names]
        if sr[2]: o['tip'] = SRC_TIP[sr[2]]
        return [o]
    if kind == 'npc':
        ids = npc_by_en(sr[1])
        for nid in ids:
            place, x, y = npc_place(nid)
            if place:
                NOTES.append(f'{sr[1]} 교환 수치는 SpecialShop 에 없어 위키 기준으로 tip 에 적음')
                return [{'type': 'other', 'ko': clean(npc_ko(nid)), 'where': place, 'x': x, 'y': y, 'tip': SRC_TIP[sr[2]], '_npc_id': int(nid)}]
        return []
    if kind == 'other':
        return [{'type': 'other', 'ko': None, 'where': None, 'x': None, 'y': None, 'tip': SRC_TIP[sr[1]]}]
    raise ValueError(kind)

def mat_obj(name, n, srcs):
    if name.startswith('#ev:'):
        en = name[4:]
        ids = find('EventItem', en, 'Name') or find('EventItem', en, 'Singular')
        k = ids[0]
        ko = clean(S('ko', 'EventItem').get(k, 'Name') or S('ko', 'EventItem').get(k, 'Singular'))
        icon = S('ko', 'EventItem').get(k, 'Icon') or S('en', 'EventItem').get(k, 'Icon')
        m = {'id': int(k), 'ko': ko, 'icon': int(icon) if icon else None, 'n': n, '_en': clean(S('en', 'EventItem').get(k, 'Name')), '_event': True}
        iid = int(k)
    else:
        it = item(name)
        m = {'id': it['id'], 'ko': clean(it['ko']), 'icon': it['icon'], 'n': n, '_en': it['en']}
        iid = it['id']
    out = []
    for sr in srcs:
        out += build_src(sr, iid)
    m['src'] = out
    return m

def qobj(name, prefix=False):
    q = quest(name, prefix)
    if not q: return None
    q0 = q[0]
    ko = q0['ko']
    if prefix and ko:
        ko = re.sub(r'\s*\([^)]*\)$', '', ko)
    return {'ko': ko, 'id': q0['id'], 'npc': clean(q0['npc']), 'place': q0['place'], 'x': q0['x'], 'y': q0['y'],
            '_en': q0['en'], '_variants': [x['id'] for x in q] if prefix else None}

def start_req(qid):
    Q = S('en', 'Quest'); QK = S('ko', 'Quest')
    lv = Q.get(qid, 'ClassJobLevel[0]')
    prev = [Q.get(qid, f'PreviousQuest[{i}]') for i in range(3)]
    prev = [p for p in prev if p and p != '0']
    parts = []
    if lv and lv != '0': parts.append(f'{lv}레벨')
    for p in prev:
        parts.append(f'「{clean(QK.get(p, "Name"))}」 완료')
    return ' · '.join(parts) if parts else None, [int(p) for p in prev]

def main():
    out = {'series': [], 'sources': [], 'notes': []}
    for s in SERIES:
        sq = qobj(s['start']['quest'], True)
        req, prev = start_req(sq['id'])
        ser = {'key': s['key'], 'ko': None, 'exp': s['exp'], 'jobs': [], 'start': {'quest': sq['ko'], 'npc': sq['npc'], 'place': sq['place'], 'x': sq['x'], 'y': sq['y'], 'req': req, '_quest_id': sq['id'], '_prev_ids': prev},
               'about': ABOUT[s['key']], 'share': SHARE[s['key']], 'patch': s['patch'], 'kr': True, 'stages': []}
        allkr = True
        jobs_seen = []
        for i, st in enumerate(s['stages'], 1):
            weapons, missing = stage_weapons(st['sel'], s['jobs'])
            if missing:
                GAPS.append((f'{s["key"]}#{i}', 'weapons', 'missing ' + ','.join(missing)))
            for w in weapons.values():
                allkr &= bool(w['_kr'])
            for jn in weapons:
                if not jn.endswith('방패') and jn not in jobs_seen: jobs_seen.append(jn)
            # stage name = Korean suffix/name of PLD weapon? use common pattern from weapons
            stg = {'n': i, 'ko': None, 'sum': None, 'il': st['sel'][0], 'quest': None, 'mats': [], 'weapons': weapons}
            if st['quest']:
                stg['quest'] = qobj(*st['quest'])
                if stg['quest'] is None: GAPS.append((f'{s["key"]}#{i}', 'quest', 'not found ' + st['quest'][0]))
            else:
                stg['quest'] = {'ko': None, 'id': None, 'npc': None, 'place': None, 'x': None, 'y': None}
            if st.get('pre'):
                stg['_pre_quests'] = [qobj(p) for p in st['pre']]
            for m in st['mats']:
                stg['mats'].append(mat_obj(*m))
            if st.get('tip'): stg['tip'] = STAGE_TIP[st['tip']]
            stg['_en_stage'] = st['n']
            ser['stages'].append(stg)
        ser['jobs'] = jobs_seen
        ser['kr'] = allkr
        out['series'].append(ser)
    out['_gaps'] = GAPS
    out['notes'] = sorted(set(NOTES))
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=1)
    print('wrote', OUT)

if __name__ == '__main__':
    main()
