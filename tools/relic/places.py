# 고대무기 길잡이 지도 자료 — data/quest/places.json
#   relic.json 에서 좌표가 있는 지역 이름만 모아, 저장소에 이미 있는 지도 자료로 지도 번호 · 크기 비율 · 에테라이트를 붙임
#   (새 게임 자료를 만들지 않음 — 아래 파일들에서만 가져옴)
#     data/gather/nodes.json · fish.json · sslog.json 의 zones (map · sf · ae)
#     data/mob/zones.json (map · sf) + data/mob/ae.json (지도 번호 → 에테라이트)
#     data/field/eureka.json (img · sf)
#   지도 자료가 없는 곳(예: 강고스 · 신기루 마을)은 빠짐 → 화면에선 좌표 글만 보임
# 사용: python3 tools/relic/places.py
import json, os
R = os.path.join(os.path.dirname(__file__), '..', '..')
J = lambda p: json.load(open(os.path.join(R, p), encoding='utf-8'))

relic = J('data/quest/relic.json')
want = set()
def walk(o):
    if isinstance(o, dict):
        p = o.get('place') or o.get('where')
        if p and o.get('x'): want.add(p)
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(relic)

Z = {}
def add(ko, mp, sf, ae):
    if ko not in want or not mp or not sf: return
    o = Z.setdefault(ko, {'map': mp, 'sf': sf, 'ae': []})
    if o['map'] != mp: return
    for a in ae or []:
        t = [a[0], a[1], a[2]] if isinstance(a, list) else [a['ko'], a['x'], a['y']]
        if not any(x[0] == t[0] for x in o['ae']): o['ae'].append(t)

for f in ('data/gather/nodes.json', 'data/gather/fish.json', 'data/gather/sslog.json'):
    zs = J(f).get('zones', {})
    for z in (zs.values() if isinstance(zs, dict) else zs):
        add(z.get('ko'), z.get('map'), z.get('sf'), z.get('ae'))
AE = J('data/mob/ae.json')
for z in J('data/mob/zones.json')['Z']:
    add(z['ko'], z['map'], z['sf'], AE.get(z['map']))
for z in J('data/field/eureka.json')['zones']:
    add(z['ko'], z.get('img'), z.get('sf'), [])
# 지도 번호로 에테라이트를 한 번 더 채움 (같은 지도를 쓰는 곳)
for ko, o in Z.items(): add(ko, o['map'], o['sf'], AE.get(o['map']))

out = {'v': 1, 'src': 'tools/relic/places.py', 'Z': dict(sorted(Z.items()))}
json.dump(out, open(os.path.join(R, 'data/quest/places.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(Z), '/', len(want), '지역 · 지도 없음:', sorted(want - set(Z)))
