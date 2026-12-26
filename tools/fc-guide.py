#!/usr/bin/env python3
"""패션체크 얻는 곳(data/hw/fc-meta.json 의 ic)에 「드랍템」 자료가 있는 공략 번호를 붙임: [이름, 종류] → [이름, 종류, 공략 id]
   이름은 게임 임무 이름, 공략은 raids.json 이름 — 이름 끝말 · 영웅 표시 자리만 다름. 못 맞추거나 드랍템 자료가 없으면 안 붙임.
   쓰기: python3 -I tools/fc-guide.py  (tools/fc-items-build.py 를 다시 돌린 뒤 · 새 공략을 넣은 뒤)"""
import json, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
L = lambda p: json.load(open(os.path.join(R, p), encoding='utf8'))
NM = {x['name']: x['id'] for x in L('raids.json')}; DR = set(L('data/drops/index.json'))
AL = {'극왕 모그루 모그 XII세 토벌전': '극 모그루 모그 12세'}
def gid(n):
    for x in (n, AL.get(n, ''), re.sub(r' (토벌전|수렵전|파괴작전)$', '', n), re.sub(r'^(차원의 틈 오메가): (\S+)\(영웅\) (\d)$', r'\1(영웅): \2 \3', n), re.sub(r'^(변형|상급 변형|파생) 던전: ', '', n)):
        if x in NM: return NM[x]
P = 'data/hw/fc-meta.json'; m = L(P); no = []
for i, x in enumerate(m['ic']):
    g = gid(x[0]); ok = g in DR; m['ic'][i] = x[:2] + ([g] if ok else [])
    if not ok: no.append(x[0])
open(os.path.join(R, P), 'w', encoding='utf8').write(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
print(f"임무 {len(m['ic'])} · 공략 붙음 {len(m['ic']) - len(no)} · 없음: {' / '.join(no)}")
