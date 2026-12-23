#!/usr/bin/env python3
"""근딜 측후방 기술의 위력(한섭 게임 데이터 ActionTransient.csv) → 로그의 추가 위력 % 로 성공 · 놓침을 가르는 표
   쓰기: python3 -I tools/positional-build.py <게임 데이터 폴더>  → review-pos.js 의 /*T*/ … /*T*/ 사이를 갈아 끼움
   로그 값 = floor(추가분 / 전체 위력 × 100) · 같은 기술이라도 레벨마다 위력이 달라서 구간별로 둠"""
import csv, re, sys, json, os
JOB = {20: 'MNK', 22: 'DRG', 30: 'NIN', 34: 'SAM', 39: 'RPR', 41: 'VPR'}
IDS = {56: 20, 66: 20, 36947: 20, 88: 22, 25772: 22, 3554: 22, 3556: 22, 2255: 30, 3563: 30, 7481: 34, 7482: 34,
       24382: 39, 24383: 39, 36970: 39, 36971: 39, 34610: 41, 34611: 41, 34612: 41, 34613: 41, 34621: 41, 34622: 41}
R = {x[0]: x for x in csv.reader(open(sys.argv[1] + '/ActionTransient.csv', encoding='utf8')) if x}
N = {x[0]: x for x in csv.reader(open(sys.argv[1] + '/Action.csv', encoding='utf8')) if x}

def ev(s, job, lv):
    s = re.sub(r'<(UIForeground|UIGlow)>[^<]*</\1>', '', s)
    pos = 0
    def parse(stop):
        nonlocal pos
        out = ''
        while pos < len(s):
            if s.startswith('<If(', pos):
                d, i = 0, pos + 3
                while True:
                    if s[i] == '(': d += 1
                    elif s[i] == ')':
                        d -= 1
                        if not d: break
                    i += 1
                cond = s[pos + 4:i]; pos = i + 2
                a = parse(('<Else/>', '</If>')); b = ''
                if s.startswith('<Else/>', pos): pos += 7; b = parse(('</If>',))
                pos += 5
                m = re.match(r'(Equal|GreaterThanOrEqualTo)\(PlayerParameter\((\d+)\),(\d+)\)$', cond)
                assert m, cond
                v = {68: job, 72: lv}[int(m[2])]; t = v == int(m[3]) if m[1] == 'Equal' else v >= int(m[3])
                out += a if t else b
            elif any(s.startswith(e, pos) for e in stop): return out
            else: out += s[pos]; pos += 1
        return out
    return parse(())

T = {}
for i, job in IDS.items():
    rows = []
    for lv in range(1, 101):
        t = ev(R[str(i)][1], job, lv); ln = [x.strip() for x in t.split('\n')]
        pot = {}
        for x in ln:
            m = re.match(r'(.*?)위력: (\d+)$', x)
            if not m or '지속' in m[1]: continue
            k = m[1]; pos = bool(re.search('측면공격|후방공격', k)); rest = re.sub(r'(및 )?(측면공격|후방공격)( 시)?', '', k).replace(' 시', '').replace('및', '').strip()
            pot[(pos, rest)] = int(m[2])
        m = re.search(r'모든 위력이 (\d+) 증가', t)
        if m:
            for (p, r), v in list(pot.items()): pot[(p, r + '+')] = v + int(m[1])
        b = pot[(False, '')]
        f = lambda v, z: (v - z) * 100 // v
        miss = sorted({f(v, b) for (p, r), v in pot.items() if not p})
        hit = sorted({f(v, b) for (p, r), v in pot.items() if p} | {f(v, pot[(False, r)]) for (p, r), v in pot.items() if p and (False, r) in pot})
        np = max(v for (p, r), v in pot.items() if not p); yp = max(v for (p, r), v in pot.items() if p)
        row = [miss, hit, round((yp - np) / np * 100)]  # 셋째 = 콤보까지 됐을 때 방향을 맞추면 몇 % 더 세나
        if not rows or rows[-1][1:] != row: rows.append([lv] + row)
    side = 's' if '측면공격' in R[str(i)][1] else 'r'
    T[i] = [side, JOB[job], rows]
    print(i, N[str(i)][1], side, rows, '겹침', [sorted(set(m) & set(h)) for _, m, h, _ in rows], '레벨끼리', sorted(set(sum([m for _, m, h, _ in rows], [])) & set(sum([h for _, m, h, _ in rows], []))))
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(sys.argv[0]))), 'review-pos.js')
if os.path.exists(out):
    s = open(out, encoding='utf8').read(); a = s.index('/*T*/') + 5; b = s.index('/*T*/', a)
    open(out, 'w', encoding='utf8').write(s[:a] + json.dumps(T, separators=(',', ':')) + s[b:])
