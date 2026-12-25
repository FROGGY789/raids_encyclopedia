#!/usr/bin/env python3
"""수첩 → 매크로 → 직업별 자료(data/macro/jobs.json) 검사 + 그림 채우기
  python3 -I tools/macro/check.py <CSV 폴더> [기술 아이콘 PNG 폴더]
  CSV: Action CraftAction GeneralAction PetAction Status TextCommand ClassJob (첫 줄 key · 둘째 줄 이름 · 셋째 줄 형식)
  보는 것: 명령어 · 기술 이름이 한섭 게임 데이터에 있는지 · 그 기술을 그 대상에게 쓸 수 있는지(바닥 · 파티원 · 나 · 적) · 배우는 직업 · 15줄 · 한 줄 180자 · 저장 모양(워커) · 그림 파일
  아이콘 폴더를 주면 없는 그림만 assets/macro/<번호>.webp(64px) 로 · 직업 그림은 assets/macro/j/<직업>.webp(64px)
  jobs.json: common { 역할: [매크로] } · jobs [[코드, 이름, 역할, [매크로]]]
    매크로 = { id, s 짧은 이름, t 제목, why 까닭, ic 그림, who 고를 대상, b 줄({T} 대상 · {0} {1} 바꿔 쓸 값), warn 주의, ed 바꿔 쓸 값의 처음 값 }
"""
import csv, json, os, re, sys
SRC = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); IMG = os.path.join(ROOT, 'assets/macro')
rd = lambda s: list(csv.reader(open(os.path.join(SRC, s + '.csv'), encoding='utf-8-sig')))
D = json.load(open(os.path.join(ROOT, 'data/macro/jobs.json'), encoding='utf8')); BAD = []
AH = rd('Action')[1]; c = {n: AH.index(n) for n in ('ClassJob', 'IsPvP', 'CanTargetSelf', 'CanTargetParty', 'CanTargetHostile', 'TargetArea', 'Range')}
AR = rd('Action')[3:]; SH = next(r for r in AR if r[0] == '7561')[c['Range']] in ('True', 'False')  # 이름 줄이 한 칸 모자란 CSV: 사거리 칸부터 하나씩 밀림
c = {n: i + (1 if SH and i >= c['Range'] else 0) for n, i in c.items()}
ACT = {}
for r in AR:
    if r[1] and r[3] != '784' and r[c['IsPvP']] != 'True': ACT.setdefault(r[1], []).append(r)
names = lambda s: {r[1] for r in rd(s)[3:] if len(r) > 1 and r[1]}
CRAFT, GEN, PET, STA = names('CraftAction'), names('GeneralAction'), names('PetAction'), names('Status')
CMD = {x for r in rd('TextCommand')[3:] for x in (r[6], r[7], r[9], r[10]) if x}
JN = {r[2]: r[1] for r in rd('ClassJob')[3:] if len(r) > 2}
CAT = {'일반기술': GEN, '소환수': PET, '청마법': ACT}
TURN = {'천상의 흐름', '카드 풀이 1', '카드 풀이 2', '카드 풀이 3'}  # 때에 따라 다른 기술로 바뀌는 단추 (그 기술이 파티원에게 쓰는 것)
WHO = set(D['who'])
TOK = re.compile(r'<(?:t|tt|f|mo|me|[2-8]|wait\.\d+|se\.(?:[1-9]|1[0-6]))>')
def line(o, l):
    e = lambda t: BAD.append(f'{o}: {t} — {l}')
    w = l.split(' ')[0]
    if w not in CMD: e('없는 명령어')
    if len(l) > 180: e('줄이 너무 김')
    if l != l.strip() or '  ' in l: e('빈칸')
    if re.search(r'[{}]', l): e('안 바뀐 자리')
    for t in re.findall(r'<[^>]*>', l):
        if not TOK.fullmatch(t): e('모르는 표시 ' + t)
    q = re.search(r'"([^"]+)"', l); q = q and q.group(1); tail = l.split('"')[-1].strip()
    if w == '/아이콘':
        if q: (q in CAT.get(tail, ACT) or (not tail and q in CRAFT)) or e('그림 이름')
        elif not re.fullmatch(r'/아이콘 \d+ 장비세트', l): e('아이콘 모양')
    if w == '/소환수시전' and q not in PET: e('소환수 기술')
    if w == '/일반기술시전' and q not in GEN: e('일반 기술')
    if w == '/버프해제' and q not in STA: e('강화 효과 이름')
    if w in ('/시전', '/청마법'):
        if q in CRAFT: return
        R = ACT.get(q)
        if not R: return e('없는 기술')
        if q in TURN: return
        t = re.search(r'<(t|tt|f|mo|me|[2-8])>|지면조준끄기', l); f = lambda n: any(r[c[n]] == 'True' for r in R)
        if t and '지면' in t.group(0) and not f('TargetArea'): e('바닥 기술이 아님')
        if t and t.group(1) == 'me' and not (f('CanTargetSelf') or f('TargetArea')): e('나에게 못 씀')
        if t and t.group(1) in [*'2345678', 'mo'] and not (f('CanTargetParty') or f('TargetArea')): e('파티원에게 못 씀')
n = 0; ICS = set()
def macro(o, m, ed=None):
    global n; n += 1; ICS.add(m['ic'])
    for k in ('id', 's', 't', 'why', 'ic', 'b'):
        if k not in m: BAD.append(f'{o}/{m.get("id")}: {k} 없음')
    if len(m['b']) > 15: BAD.append(f'{o}/{m["id"]}: 15줄 넘음')
    if not re.fullmatch(r'[a-z0-9]{2,12}', m['id']) or len(m['s']) > 18: BAD.append(f'{o}/{m["id"]}: 저장 모양')
    if set(m.get('who', [])) - WHO: BAD.append(f'{o}/{m["id"]}: 모르는 대상')
    if ('{T}' in ''.join(m['b'])) != bool(m.get('who')): BAD.append(f'{o}/{m["id"]}: 대상 자리와 고를 대상이 안 맞음')
    for w in m.get('who') or ['']:
        for l in m['b']:
            l = l.replace('{T}', w)
            for i, x in enumerate(m.get('ed', [])): l = l.replace('{%d}' % i, x)
            line(f'{o}/{m["id"]}', l)
for r, v in D['common'].items(): [macro(r, m) for m in v]
for j, nm, r, v in D['jobs']:
    if JN.get(j) != nm: BAD.append(f'{j}: 직업 이름 {nm} ≠ {JN.get(j)}')
    ids = [m['id'] for m in v]; len(ids) == len(set(ids)) or BAD.append(j + ': 열쇠 겹침'); [macro(j, m) for m in v]
txt = json.dumps(D, ensure_ascii=False)
for q in set(re.findall(r'「([^」/]+)」', ''.join(m['why'] + m.get('warn', '') for m in [m for v in D['common'].values() for m in v] + [m for j in D['jobs'] for m in j[3]]))):
    if q not in ACT and q not in CRAFT and q not in ('제작', '인'): BAD.append('글 속 이름: ' + q)
if re.search(r'http|탱커[이을은과] ', txt): BAD.append('주소나 틀린 토씨')
if len(sys.argv) > 2:
    from PIL import Image, ImageDraw
    P, os_j = sys.argv[2], os.path.join(IMG, 'j'); os.makedirs(os_j, exist_ok=True)
    for i in sorted(ICS):
        o = os.path.join(IMG, f'{i}.webp')
        if not os.path.exists(o): Image.open(os.path.join(P, f'{i}.png')).convert('RGBA').resize((64, 64), Image.LANCZOS).save(o, 'WEBP', quality=84); print('그림', i, os.path.getsize(o))
    DOL = dict(CRP=8, BSM=9, ARM=10, GSM=11, LTW=12, WVR=13, ALC=14, CUL=15, MIN=16, BTN=17, FSH=18)
    def disc(a, b, g, s=70):
        m = Image.new('RGBA', (384, 384)); d = ImageDraw.Draw(m); d.ellipse((3, 3, 380, 380), fill=a); d.ellipse((14, 14, 369, 369), fill=b); m = m.resize((96, 96), Image.LANCZOS)
        m.alpha_composite(g.convert('RGBA').resize((s, s), Image.LANCZOS), ((96 - s) // 2,) * 2); return m
    for j, *_ in D['jobs']:
        if j in DOL: a, b = ('#4c4664', '#5e5779') if DOL[j] < 16 else ('#46552f', '#5b6e3c'); m = disc(a, b, Image.open(os.path.join(ROOT, f'assets/jobs/dol/{DOL[j]}.webp')))
        elif j == 'BLU': m = disc('#4a2424', '#3a1c1c', Image.open(os.path.join(P, 'blu2.png')))
        else: m = Image.open(os.path.join(ROOT, f'assets/jobs/r/{j}.png')).convert('RGBA')
        m.resize((64, 64), Image.LANCZOS).save(os.path.join(os_j, j + '.webp'), 'WEBP', quality=86)
    print('직업 그림', sum(os.path.getsize(os.path.join(os_j, f)) for f in os.listdir(os_j)) // 1024, 'KB')
for i in ICS:
    if not os.path.exists(os.path.join(IMG, f'{i}.webp')): BAD.append(f'그림 없음 {i}')
for j, *_ in D['jobs']:
    if not os.path.exists(os.path.join(IMG, 'j', j + '.webp')): BAD.append(f'직업 그림 없음 {j}')
print('\n'.join(BAD)); print(f'매크로 {n}개 · 그림 {len(ICS)}장 · 어긋남 {len(BAD)}'); sys.exit(1 if BAD else 0)
