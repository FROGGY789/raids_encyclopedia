# job-build.py <csv 폴더> → data/job/skills.json  (한섭 게임 데이터: Action · ActionTransient · Trait · TraitTransient)
import csv, json, re, sys
D = sys.argv[1]
def rows(f):
    r = list(csv.reader(open(f'{D}/{f}.csv', encoding='utf-8-sig')))
    return {n: i for i, n in enumerate(r[1]) if n}, r[3:]
JOBS = {'PLD':(19,1),'WAR':(21,3),'DRK':(32,0),'GNB':(37,0),'WHM':(24,6),'SCH':(28,26),'AST':(33,0),'SGE':(40,0),
        'MNK':(20,2),'DRG':(22,4),'NIN':(30,29),'SAM':(34,0),'RPR':(39,0),'VPR':(41,0),'BRD':(23,5),'MCH':(31,0),'DNC':(38,0),
        'BLM':(25,7),'SMN':(27,26),'RDM':(35,0),'PCT':(42,0)}
def clean(t):
    # 색 태그 내용은 버리고, <If(...)>참<Else/>거짓</If> 은 「레벨 100 · 그 직업」 기준으로 참 쪽만 남김
    t = re.sub(r'<UI(Foreground|Glow)>[^<]*</UI(Foreground|Glow)>', '', t or '')
    out, i, stack = [], 0, []   # stack: 지금 if 안에서 참 쪽인지
    for m in re.finditer(r'<If\([^>]*\)>|<Else/>|</If>|<[^>]+>', t):
        if all(stack): out.append(t[i:m.start()])
        g = m.group(0)
        if g.startswith('<If('): stack.append(True)
        elif g == '<Else/>' and stack: stack[-1] = False
        elif g == '</If>' and stack: stack.pop()
        i = m.end()
    if all(stack): out.append(t[i:])
    t = ''.join(out).replace('\r', '')
    return re.sub(r'\n{3,}', '\n\n', t).strip()
hT, RT = rows('ActionTransient'); DESC = {r[0]: clean(r[hT['Description']]) for r in RT}
h, R = rows('Action')
# Action.csv 머리줄은 15번째 칸부터 한 칸씩 밀려 있어 번호로 읽음 (스톤·신성한 축복·신속한 마법으로 맞춤)
I_ICON, I_CAT, I_CJ, I_LV, I_ROLE, I_CAST, I_RECAST, I_CH, I_PVP = 3, 4, 11, 13, 14, 39, 41, 44, 57
CAT = {'2': 'g', '3': 'g', '4': 'o'}  # 마법·무기 기술 = GCD, 능력 = oGCD
out = {}
for ab, (jid, pid) in JOBS.items():
    L = []
    for r in R:
        try:
            if r[I_PVP] == 'True' or r[I_ROLE] == 'True': continue
            cj = int(r[I_CJ]); lv = int(r[I_LV] or 0)
        except Exception: continue
        if cj not in (jid, pid or -9) or lv <= 0 or not r[1] or r[I_CAT] not in CAT: continue
        L.append({'i': int(r[0]), 'n': r[1], 'ic': int(r[I_ICON] or 0), 'lv': lv, 'k': CAT[r[I_CAT]],
                  'c': int(r[I_CAST] or 0) / 10, 'r': int(r[I_RECAST] or 0) / 10, 'ch': int(r[I_CH] or 0), 'd': DESC.get(r[0], '')})
    # 같은 이름 중복(업그레이드 전용 숨은 기술) 정리: 레벨 낮은 것 하나만
    seen = {}; 
    for a in sorted(L, key=lambda a: (a['lv'], a['i'])):
        if a['n'] not in seen: seen[a['n']] = a
    out[ab] = sorted(seen.values(), key=lambda a: (a['lv'], a['i']))
hT2, RT2 = rows('TraitTransient'); TD = {r[0]: clean(r[hT2['Description']]) for r in RT2}
h2, R2 = rows('Trait'); TR = {}
# Trait.csv 도 머리줄이 밀려 있어 번호로 읽음: 아이콘 2 · 직업 4 · 레벨 6
for ab, (jid, pid) in JOBS.items():
    TR[ab] = sorted([{'i': int(r[0]), 'n': r[1], 'ic': int(r[2] or 0), 'lv': int(r[6] or 0), 'd': TD.get(r[0], '')}
                     for r in R2 if r[1] and r[4].isdigit() and int(r[4]) in (jid, pid or -9) and r[6].isdigit() and int(r[6]) > 0],
                    key=lambda a: (a['lv'], a['i']))
json.dump({'v': 1, 'a': out, 't': TR}, open('/home/user/FFXIV_JAMKEON/data/job/skills.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
for ab in out: print(ab, len(out[ab]), len(TR[ab]), [a['n'] for a in out[ab][:5]])
