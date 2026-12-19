# 고대무기: 퀘스트 없이 NPC 에게 강화하는 단계에 「강화하는 사람 · 자리」 채우기 — data/quest/relic.json
#   좌표는 게임 자료(ENpcBase 게롤트 → Level 자리)에서 찾은 값: 1025047 아네모스 · 1025945 파고스 · 1026494 피로스 · 1027118 히다토스
#   퀘스트 이름(ko)은 비워 둠 → 화면에서 「🔨 강화」 줄로 보임
# 사용: python3 tools/relic/npc.py && python3 tools/relic/places.py
import json, os
R = os.path.join(os.path.dirname(__file__), '..', '..')
P = os.path.join(R, 'data/quest/relic.json')
d = json.load(open(P, encoding='utf-8'))
G = {
    'anemos': ('에우레카: 아네모스 지대', 18.0, 32.3),
    'pagos': ('에우레카: 파고스 지대', 4.3, 25.1),
    'pyros': ('에우레카: 피로스 지대', 15.3, 23.6),
    'hydatos': ('에우레카: 히다토스 지대', 21.5, 13.7),
}
# 에우레카 웨폰 단계 번호(1부터) → 게롤트가 있는 곳 (1단계 「낡은」은 직업 퀘스트 보상이라 뺌)
EU = {2: 'anemos', 3: 'anemos', 4: 'anemos', 5: 'anemos', 6: 'pagos', 7: 'pagos', 8: 'pagos',
      9: 'pyros', 10: 'pyros', 11: 'pyros', 12: 'hydatos', 13: 'hydatos', 14: 'hydatos', 15: 'hydatos', 16: 'hydatos'}
TIP = {2: '아네모스 지대 돌발 임무에서 받는 아네모스 크리스탈을 게롤트에게 건네면 난속성 크리스탈 2~5개로 바꿔 줘요.'}
n = 0
for s in d['series']:
    if s['key'] != 'eureka': continue
    for i, st in enumerate(s['stages'], 1):
        z = EU.get(i)
        if not z: continue
        q = st.get('quest') or {}
        if q.get('ko'): continue
        place, x, y = G[z]
        st['quest'] = {'ko': None, 'id': None, 'npc': '게롤트', 'place': place, 'x': x, 'y': y, 'up': 1}
        if i in TIP and not st.get('tip'): st['tip'] = TIP[i]
        n += 1
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('강화 NPC 채움', n)
