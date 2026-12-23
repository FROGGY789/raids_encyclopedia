"""카드첩 자료를 화면에 쓰는 만큼만 추려 → data/card/card.json · lessons.json
실행: python3 -I tools/card/pack.py <triad.json · sim.json · lessons.json 이 있는 폴더> <받은 원본 폴더 (ko/Quest.csv)>
빼는 것: 한 곳에서만 확인된 값(이겼을 때 받는 MGP · 대회 보상) · 화면에 안 쓰는 것(아이템 번호 · 패치)"""
import sys, os, json, csv
D = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'card')
js = lambda n: json.load(open(f'{D}/{n}.json', encoding='utf-8'))
t, s, l = js('triad'), js('sim'), js('lessons')
r = t['ref']
# 상대를 만날 수 있는 레벨 = 선행 퀘스트를 거슬러 올라가며 가장 높은 레벨 (그 퀘스트 하나의 레벨만 보면 1인데 앞 퀘스트가 41인 것이 있음)
_q = list(csv.reader(open(sys.argv[2] + '/ko/Quest.csv', encoding='utf-8-sig', newline=''))); _h = _q[1]; Q = {x[0]: x for x in _q[3:]}
LV, JN, PQ = _h.index('ClassJobLevel[0]'), _h.index('PreviousQuestJoin'), [_h.index(f'PreviousQuest[{i}]') for i in range(3)]
sys.setrecursionlimit(20000); memo = {}
def lv(q):
    if q not in memo:
        memo[q] = 0; x = Q[q]; p = [lv(x[i]) for i in PQ if x[i] != '0' and x[i] in Q]
        memo[q] = max(int(x[LV] or 0), (min(p) if x[JN] == '2' else max(p)) if p else 0)
    return memo[q]
out = {'v': 1,
  # [번호, 이름, 별, [위,오른,아래,왼], 유형, 판매가, 카드 번호, [얻는 곳]]
  'cards': [c[:7] + [c[9]] for c in t['cards']],
  # [번호, 이름, 지역, x, y, 지도, 큰 지역, [규칙], 유행 규칙, 참가비, [선행 퀘스트], 퀘스트 조건(2 = 하나만), [늘 쓰는 카드], [바뀌는 카드], [주는 카드], [모의 대결 % 덱 0~3], 만날 수 있는 레벨]
  'npcs': [n[:6] + ['' if n[6] == '???' else n[6]] + n[7:10] + n[11:16] + [s['npc'][str(n[0])], max([lv(str(q)) for q in n[11]] or [0])] for n in t['npcs']],
  'types': t['types'], 'rules': t['rules'], 'ae': t['ae'], 'sf': t['sf'], 'comp': t['comp'],
  'packs': [[p[0], p[1], p[2], len(p[3])] for p in t['packs']],
  'ach': [[a[1], a[2], a[4]] for a in t['ach'] if '종류 입수' in a[2]],
  'ref': {'d': r['d'], 'q': {k: v[:2] for k, v in r['q'].items()}, 'f': {k: v[0] for k, v in r['f'].items()}, 'a': r['a'], 'i': {k: v[0] for k, v in r['i'].items()}},
  'decks': [{k: d[k] for k in ('ids', 'how', 'rate', 'foes')} for d in s['decks']]}
os.makedirs(O, exist_ok=True)
for n, v in (('card', out), ('lessons', [{k: x[k] for k in x if k != 'flip'} for x in l])):
    p = f'{O}/{n}.json'; json.dump(v, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(n, os.path.getsize(p))
