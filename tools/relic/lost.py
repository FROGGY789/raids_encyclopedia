# 고대무기: 「잃어버렸을 때」 자료 — data/quest/relic.json 의 단계마다 lost 칸
#   게임 자료 GilShop/GilShopItem(영문 시트) + 상점 NPC 연결(res.shop_npcs)로 찾음:
#     · 진짜 무기를 다시 파는 곳 = 유실물 관리인(Calamity salvager) · 고물상 (조건 퀘스트가 있음)
#     · 겉모습만 같은 「모조」 무기를 파는 곳 = 복원 시스템(아지스 라) · 레가나(강고스) · 맨더빌 가 판매원(라자한) 등
#   값(길)은 Item.PriceMid. 상점이 안 보이는 단계는 lost = {'no':1} (다시 살 수 없음)
# 사용: python3 tools/relic/lost.py  (relic 도구 폴더 res.py 필요 — build.py 와 같음)
import sys, csv, json, os
sys.path.insert(0, '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic/tools')
from res import S, npc_ko, npc_loc, shop_npcs, quest_by_id, clean
DL = '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic/dl/en3/'
R = os.path.join(os.path.dirname(__file__), '..', '..')
P = os.path.join(R, 'data/quest/relic.json')
d = json.load(open(P, encoding='utf-8'))
E = S('en', 'Item'); K = S('ko', 'Item')
price = lambda i: int(E.get(str(i), 'PriceMid') or 0)
gq = {}
for r in csv.reader(open(DL + 'GilShop.csv', encoding='utf-8')):
    if r and r[0].isdigit(): gq[r[0]] = r
by = {}  # item id → [(shop, quest)]
for r in csv.reader(open(DL + 'GilShopItem.csv', encoding='utf-8')):
    try: it = int(r[1])
    except: continue
    k = r[0].split('.')[0]; q = int(r[2] or 0) or 0
    by.setdefault(it, []).append((k, q))
# 모조 이름 → 아이템 번호 (한섭 이름)
ko2id = {}
for k, row in K.rows():
    n = clean(row[K.col('Name')]) if K.col('Name') is not None else None
    if n and n.startswith('모조 '): ko2id.setdefault(n, int(k))
def qname(q):
    if not q: return None
    try:
        x = quest_by_id(q); x = x[0] if isinstance(x, list) and x else x
        return x.get('ko') if isinstance(x, dict) else None
    except Exception: return None
def shop_where(shop):
    ns = sorted(shop_npcs(int(shop)))
    if not ns: return None
    nm = npc_ko(ns[0])
    for n in ns:
        L = npc_loc(n)
        if L: return {'npc': npc_ko(n), 'place': L[0]['place'], 'x': L[0]['x'], 'y': L[0]['y']}
    return {'npc': nm}
n_rebuy = n_rep = n_no = 0
for s in d['series']:
    for st in s['stages']:
        lost = {}
        for job, w in st['weapons'].items():
            o = None
            for shop, q in by.get(w['id'], []):
                wh = shop_where(shop)
                if wh: o = {'k': 'buy', 'g': price(w['id']), **wh, 'q': qname(q) or qname(int(gq.get(shop, [0, 0, 0])[2] or 0))}; break
            if not o:
                rid = ko2id.get('모조 ' + w['ko'])
                for shop, q in by.get(rid, []) if rid else []:
                    wh = shop_where(shop)
                    if wh: o = {'k': 'rep', 'id': rid, 'ko': '모조 ' + w['ko'], 'g': price(rid), **wh, 'q': qname(q) or qname(int(gq.get(shop, [0, 0, 0])[2] or 0))}; break
            lost[job] = o or {'k': 'no'}
        st['lost'] = lost
        ks = {v['k'] for v in lost.values()}
        n_rebuy += 'buy' in ks; n_rep += 'rep' in ks; n_no += ks == {'no'}
# 예전 글의 잘못된 NPC 이름 → 한섭 이름(ENpcResident 1006004 「유실물 관리인」)
for s_ in d['series']:
    for st in s_['stages']:
        if st.get('tip'): st['tip'] = st['tip'].replace('재난 물품 회수 상인', '유실물 관리인')
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('다시 사기', n_rebuy, '모조', n_rep, '없음', n_no)
