# 한섭 게임 데이터(Action · Omen 표)에서 「적 기술 한글 이름 → [번호, CastType, EffectRange, XAxisModifier, 부채꼴 각도, 도넛, 예고 장판 경로]」 표를 만듦
# 사용: python3 -I tools/geo-ko-build.py [Action.csv] [Omen.csv]  (없으면 내려받음 · 결과 tools/data/geo-ko.json · 공개 게임 데이터만 씀)
import csv, json, os, re, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'data', 'geo-ko.json')
URL = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/%s.csv'
def get(name, arg):
    if arg: return arg
    p = os.path.join(HERE, 'data', 'dl', name + '.csv')
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        req = urllib.request.Request(URL % name, headers={'User-Agent': 'Mozilla/5.0'})
        open(p, 'wb').write(urllib.request.urlopen(req, timeout=300).read())
    return p
A = get('Action', sys.argv[1] if len(sys.argv) > 1 else '')
O = get('Omen', sys.argv[2] if len(sys.argv) > 2 else '')
def I(v):
    try: return int(v)
    except Exception: return 0
r = list(csv.reader(open(O, encoding='utf-8-sig'))); om = {I(x[0]): x[1] for x in r[3:]}
r = list(csv.reader(open(A, encoding='utf-8-sig'))); h = r[1]
# 이 표는 제목 줄이 값 줄보다 한 칸 앞에 있음 → +1
ix = {k: h.index(k) + 1 for k in ('CastType', 'EffectRange', 'XAxisModifier', 'Omen', 'IsPlayerAction', 'IsPvP')}
M = {}
for x in r[3:]:
    n = x[1].strip()
    if not n or x[ix['IsPlayerAction']] == 'True' or x[ix['IsPvP']] == 'True': continue
    o = om.get(I(x[ix['Omen']]), ''); fan = re.search(r'fan(\d{2,3})', o)
    M.setdefault(n, []).append([I(x[0]), I(x[ix['CastType']]), I(x[ix['EffectRange']]), I(x[ix['XAxisModifier']]), int(fan.group(1)) if fan else 0, 1 if re.search('sircle|donut', o) else 0, o])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(M, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('names', len(M), '→', OUT)
