#!/usr/bin/env python3
"""통합검색 목차 만들기 — 저장소에 있는 공개 게시판 자료만 읽어서 data/find/*.json 을 만듭니다.

  python3 -I tools/find-build.py            다시 만들기 (게시판 자료가 바뀔 때마다)
  python3 -I tools/find-build.py --check    지금 파일과 같은지만 봄 (다르면 끝 값 1)

  a.json  검색을 처음 부를 때 받는 것: 이름 · 번호 · 아이콘 · 한 줄 답에 쓰는 짧은 값
  b.json  바로 뒤이어 받는 것: 업적 · 돌발 · 탐험수첩 · 옷 이름, 상점 · 낚시터 · 드랍 · 납품처럼 거꾸로 찾는 표
  자세한 내용(재료 · 지도 · 퀘스트 순서 …)은 여기 넣지 않고, 결과를 골랐을 때 find.js 가 게시판 자료를 그대로 읽습니다.

  넣지 않는 것: 연말 앨범 · 공격대 기록 · 부대원 이름. 아래 OPEN 에 적은 폴더 · 파일만 열 수 있습니다.
"""
import json, os, re, sys, gzip, collections
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OPEN = ('raids.json', 'data/ach.json', 'data/sub.json', 'data/bq/', 'data/card/', 'data/coll/', 'data/craft/', 'data/craftall/', 'data/drops/', 'data/field/', 'data/gather/',
        'data/gear/food.json', 'data/gear/materia.json', 'data/hw/', 'data/job/', 'data/macro/jobs.json', 'data/mob/', 'data/quest/', 'data/tmap/', 'data/tribe/', 'data/unlock/', 'tools/data/quest-kind.json')

def L(p):
    if not p.startswith(OPEN) or '..' in p: raise SystemExit('열 수 없는 파일: ' + p)
    with open(os.path.join(R, p), encoding='utf-8') as f: return json.load(f)
def ls(p): return sorted(x for x in os.listdir(os.path.join(R, p)))
def has(p): return os.path.exists(os.path.join(R, p))
def dumps(o): return json.dumps(o, ensure_ascii=False, separators=(',', ':'))
def delta(l):
    o = []; p = 0
    for v in l: o.append(v - p); p = v
    return o
def clean(s): return re.sub(r'\s+', ' ', str(s or '')).replace('|', '/').strip()

# ---------- 지역 (이름 → [지도, 배율, 에테라이트]) ----------
Z = {}
def zone(n, m=None, sf=100, ae=None):
    n = clean(n)
    if not n: return -1
    z = Z.setdefault(n, [None, 100, []])
    if m and not z[0]: z[0], z[1] = m, sf
    if ae and not z[2]: z[2] = [[a[0], a[1], a[2]] for a in ae if a[0]]
    return n
wh = L('data/craft/where.json'); zid = {}
for k, v in wh['Z'].items(): zid[int(k)] = zone(v[0], v[1], v[2], v[3])
gl = L('data/gather/log.json'); nodes = L('data/gather/nodes.json'); fish = L('data/gather/fish.json')
for src in (gl, nodes, fish):
    for k, v in src['zones'].items():
        zid.setdefault(int(k), zone(v['ko'], v.get('map'), v.get('sf', 100), [[a['ko'], a['x'], a['y']] for a in v.get('ae') or [] if isinstance(a, dict)]))
mz = L('data/mob/zones.json')['Z']; ae = L('data/mob/ae.json')
for z in mz: zid.setdefault(z['id'], zone(z['ko'], z['map'], z['sf'], ae.get(z['map'])))
bq = L('data/bq/bq.json')
for v in bq['Z']: zone(v[0], v[2], v[3])
eur = L('data/field/eureka.json'); boz = L('data/field/bozja.json'); cre = L('data/field/cres.json')
for z in eur['zones']: zone(z['ko'], z['img'], z['sf'])
for z in cre['zones']: zone(z['name'], z['map'], z['sf'], [[c[0], c[1], c[2]] for c in z['camps']])
for z in boz['zones']: zone(z['name'], z['map'], z['sf'], [[c[0], c[1], c[2]] for c in z['camps']])
cards = L('data/card/card.json')
for n in cards['npcs']: zone(n[2], n[5], round(cards['sf'].get(n[5], 1) * 100))

# ---------- 아이템 이름 ----------
it = {}; note = {}
def add(i, n, ic=0, nt=''):
    i = int(i); n = clean(n)
    if not n or i <= 0: return
    if i not in it: it[i] = [n, int(ic or 0)]
    elif not it[i][1] and ic: it[i][1] = int(ic)
    if nt: note.setdefault(i, nt)
cr = L('data/craft/items.json')
for i, v in cr['I'].items(): add(i, v[0], v[1])
rec = {}
for j in range(8):
    for r in L('data/craft/r-%d.json' % j)['R']: rec.setdefault(r[2], [j, r[3], r[4], len(r[6:]) // 2])
drop = L('data/mob/drop.json')
for l in drop.values():
    for d in l: add(d[0], d[1], d[3])
for e in gl['items']: add(e[1], e[2], e[3])
timed = {}
for n in nodes['nodes']:
    for t in n['items']:
        add(t['id'], t['ko'], t['icon'])
        if t['id'] >= 20: timed.setdefault(t['id'], n)
for f in fish['fish']: add(f['id'], f['ko'], f['ic'])
for i, v in fish['items'].items(): add(i, v[0], v[2])
fl = L('data/gather/fishlog.json')
for x in fl['s']:
    if len(x) >= 2: add(*x[:3])
oc = L('data/gather/ocean.json')
for i, v in oc['F'].items(): add(i, v['ko'], v['ic'])
tr = L('data/tribe/tribe.json')
for i, v in tr['I'].items(): add(i, v[0], v[1], '우호부족')
ex = L('data/tmap/extra.json')
for i, v in ex['items'].items(): add(i, v[0], v[1])
dol = L('data/quest/dol.json')
for i, v in dol['I'].items(): add(i, v['t'], v['ic'])
for i, v in L('data/gather/crystal.json')['items'].items(): add(i, v['ko'], v['icon'])
coll = {k: L('data/coll/%s.json' % f) for k, f in (('m', 'mount'), ('c', 'minion'), ('o', 'orch'))}
for j in coll.values():
    for i, v in j['C'].items(): add(i, v[0], v[1])
    for e in j['E']:
        if e[4]: add(*e[4][:3])
core = set(it)                                              # 여기까지가 처음 받는 것 · 아래(공략 드랍 · 무기 · 옷)는 많아서 뒤이어 받는 쪽(b)으로
dropby = collections.defaultdict(list); dropn = {}; boss = {}
for f in ls('data/drops'):
    if f == 'index.json' or not f.endswith('.json'): continue
    j = L('data/drops/' + f); rid = f[:-5]
    for i, v in j.get('it', {}).items(): add(i, v[0], v[1]); dropby[int(i)].append(rid)
    dropn[rid] = len(j.get('it', {})); boss[rid] = list(dict.fromkeys(clean(b.get('n')) for b in j.get('box', []) if b.get('k') == 'b'))
def deep(o, nt):                                            # 고대무기 · 절 무기 · 특수필드: { id, ko, icon } 모양이면 다 아이템
    if isinstance(o, dict):
        if isinstance(o.get('id'), int) and isinstance(o.get('ko'), str) and o.get('icon'): add(o['id'], o['ko'], o['icon'], nt)
        for v in o.values(): deep(v, nt)
    elif isinstance(o, list):
        for v in o: deep(v, nt)
rel = L('data/quest/relic.json')['series']; ult = L('data/quest/ult.json')['ult']
for s in rel: deep(s['stages'], '고대무기 · ' + s['ko'])
for u in ult: deep([u['items'], u['token']], '절 무기')
dtool = L('data/quest/tool.json')                           # 채집 제작 전설도구: 도구는 고대무기와 같은 모양 · 재료는 jm 에 번호만 있고 이름은 M
for s in dtool['series']:
    nt_ = '채집 제작 전설도구 · ' + s['ko']; deep([st['weapons'] for st in s['stages']], nt_)
    for i in sorted({m[0] for st in s['stages'] for l in st.get('jm', {}).values() for m in l}): add(i, dtool['M'][str(i)]['ko'], dtool['M'][str(i)]['icon'], nt_)
for j in L('data/quest/jobgear.json')['jobs']:
    for l in j['exp'].values():
        for s in l:
            for t in s.get('tiers', []):
                for p in t['pcs']: add(p['id'], p['ko'], p['icon'], '잡룩 · ' + j['ko'])
for v in L('data/gear/food.json')['f']: add(v['i'], v['n'], v['ic'])
for v in L('data/gear/materia.json')['m']: add(v['i'], v['n'], v['ic'])
for z in eur['zones']:
    for n in z['nms']:
        for d in n.get('drops', []): add(d['id'], d['ko'], 0, '에우레카')
for d in eur['items']: add(d['itemId'], d['ko'], 0, '에우레카')
for f in boz['frags']: add(f['id'], '미감정 로스트 샤드: ' + f['n'], f['ic'], '보즈야')
for s in boz['shops']:
    for x in s['cur'] + [y[1] for y in s['l']]:
        if x.get('id') and x.get('n'): add(x['id'], x['n'], x.get('ic', 0), '보즈야')
for s in cre['shops']:
    add(s['cur']['id'], s['cur']['n'], s['cur']['ic'], '초승달 섬')
    for g in s['g']:
        for r in g[1]:
            if not r[0]['n'].startswith('하이'): add(r[0]['id'], r[0]['n'], r[0]['ic'], '초승달 섬')
for f in ls('data/hw'):
    if f.startswith('fc-items'):
        j = L('data/hw/' + f)
        for i, v in j['c'].items(): add(i, v[0], v[1])
        for v in j['i']: add(v[0], v[1], v[2])

# 제작 도우미 자료 (제작수첩에 없는 비전서 · 단골 거래 · 부대 제작 등): 이름 · 아이콘 · 직업 · 레벨만, 재료는 고를 때 그 조각에서
hrec = {}; cps = []
if has('data/craftall/index.json'):
    ca = L('data/craftall/index.json'); cps = ca['ps']; n_ = 0; ids_ = []
    for x in ca['i']: n_ += x; ids_.append(n_)
    pc = {}
    for f in ls('data/craftall'):
        if f.startswith('p-'): pc.update(L('data/craftall/' + f))
        elif f.startswith('m-'):
            for i, v in L('data/craftall/' + f).items(): add(i, v['n'], v['i'])
    for i, nm_, ic_, l_ in zip(ids_, ca['n'].split('|'), ca['c'], ca['l']):
        add(i, nm_, ic_)
        if i not in rec: r_ = pc[str(i)]['r']; hrec[i] = [l_ // 1000, l_ % 1000, r_.get('s', 0), len(r_['i']) // 2]

# ---------- 어디서 구해요 ----------
V = cr['V']; shop = {}
for i, v in V['I'].items():
    p = V['P'][v[1]]; shop[int(i)] = [v[0], V['N'][p[0]], V['Z'][p[1]], p[2], p[3]]
price = {int(i): v[2] for i, v in cr['I'].items() if len(v) > 2 and v[2]}
gat = {}
for e in gl['items']:
    nd = gl['nodes'].get(str(e[9][0])) if e[9] else None
    gat[e[1]] = zid.get(nd[0], '') if nd else ''
for i, n in timed.items(): gat[i] = zid[n['z']]
fi = {}
for i, l in wh['F'].items(): fi[int(i)] = [[x[4], zid.get(x[0], ''), x[1], x[2], x[5]] for x in l[:3]]
for f in fish['fish']:
    if f['id'] in fi: continue
    o = []
    for s in f['s'][:3]:
        q = fish['spots'].get(str(s['s']))
        if not q: continue
        b = s.get('b') or []; bn = fish['items'].get(str(b[0][0]), [''])[0] if b and b[0] else ''
        o.append([q['ko'], zid.get(q['z'], ''), q['x'], q['y'], bn])
    if o: fi[f['id']] = o
for s in oc['S'].values():
    for i in s['n'] + s['s']: fi.setdefault(i, [[s['ko'], '먼바다 낚시', 0, 0, '']])

# ---------- 퀘스트 [이름, 레벨, 갈래, 지역, 어느 자료(0 중요 · 1 채집제작 · 2 해금 · 3 우호부족), 찾는 말] ----------
CATN = ['']; q = {}
def cat(n):
    n = clean(n)
    if n not in CATN: CATN.append(n)
    return CATN.index(n)
def kind(e): return 1 if e == 4 else 2 if e == 8 else 3 if e == 1 else 0   # 1 직업 · 2 우호부족 · 3 해금
for e in bq['Q'] + bq['QX']:
    q[e[0]] = [clean(e[1]), e[3], cat(bq['C'].get(str(e[4]), '')), bq['Z'][e[8]][0] if e[8] is not None and e[8] >= 0 else '', 0, kind(e[6])]
GJ = {g[0]: g[1] for g in dol['G']}; need = collections.defaultdict(list)
for e in dol['Q']:
    for t in e.get('need', []): need[t['i']].append([e['id'], t['n']])
    p = e.get('p'); c = cat(GJ.get(e['g'], '').replace(' 퀘스트', ''))
    if e['id'] in q: q[e['id']][4] = 1; continue
    q[e['id']] = [clean(e['t']), e['lv'], c, dol['Z'][p[0]] if p else '', 1, 1]
un = L('data/unlock/unlock.json'); unq = {d[6] for d in un['D']}
for i, v in un['Q'].items():
    if int(i) >= 900000: continue                             # 퀘스트가 아니라 「말 걸기」 (여는 방법 줄에서 보여 줌)
    if int(i) not in q: q[int(i)] = [clean(v[0]), v[1], 0, un['P'][v[4]] if v[4] >= 0 else '', 2, 4 if v[9] == 1 and int(i) not in unq else 3]   # 4 = 메인 퀘스트 (해금 화면에 따로 한 칸이 없음)
trq = {}
for t in tr['T']:
    if t.get('first'): trq[t['first']['id']] = t['id']
for i, n in tr['Q'].items():
    if int(i) not in q: q[int(i)] = [clean(n), 0, 0, '', 3, 2]
for v in q.values(): zone(v[3])

# ---------- 공략 ----------
EXN = {'arr': '신생', 'hw': '창천', 'sb': '홍련', 'shb': '칠흑', 'ew': '효월', 'dt': '황금'}
sq = lambda s: re.sub(r'\s', '', s)
uq = {}
for d in un['D']: uq.setdefault(sq(d[1]), d)
# 공략 이름 → 게임 콘텐츠: 같은 이름 → 낱말이 다 들어 있는 가장 짧은 이름 (「극 스사노오」 = 「극 스사노오 토벌전」 · 「절 오메가」 + 「검증전」)
def udof(r):
    d = uq.get(sq(r['name']))
    if d or r['kind'] == 'other': return d
    n = re.sub(r'\(영웅\)', '', r['name']).replace('극 모그루 모그 12세', '극왕 모그루 모그 XII세'); hv = '(영웅)' in r['name']; w = [sq(x) for x in n.replace(':', ' ').split()]
    if r['id'].startswith('dun-'): w.append('변형')
    c = [d for d in un['D'] if (d[2] < 5 or d[3] == 30) and '번외' not in d[1] and '상급' not in d[1] and ('(영웅)' in d[1]) == hv and set(w) <= set(sq(x) for x in d[1].replace('(영웅)', '').replace(':', ' ').split())]
    return min(c, key=lambda d: len(d[1])) if c else None
raids = []
for r in L('raids.json'):
    d = udof(r)
    raids.append([r['id'], clean(r['name']), r['kind'], EXN.get(r['exp'], ''), clean(r.get('tag')), clean(r.get('en')), d[4] if d else 0, d[6] if d else 0, dropn.get(r['id'], 0), boss.get(r['id'], [])[:6], d[0] if d else 0])
rix = {r[0]: i for i, r in enumerate(raids)}
uds = {}                                                     # 여는 방법 줄: 던전 · 토벌전 · 레이드 · 연합 · 절 + 보물찾기 · 딥던전 · 특수 필드 · 파생 던전 (이름이 같으면 하나)
for d in un['D']:
    if (d[2] < 5 or d[3] in (9, 21, 26, 29, 30, 37, 38)) and (d[6] or str(d[0]) in un['H']) and not re.search('[\u3040-\u30ff]', d[1]): uds.setdefault(d[1], d)
uds = sorted(uds.values(), key=lambda d: d[0])
DN = {re.sub(r'^(진|극|절|멸) ', '', d[1]) for d in un['D'] if d[2] < 5}   # 업적 설명에 이 이름이 있으면 그 설명으로도 찾아짐

# ---------- 직업 · 기술 ----------
JB = [('PLD', '나이트'), ('WAR', '전사'), ('DRK', '암흑기사'), ('GNB', '건브레이커'), ('WHM', '백마도사'), ('SCH', '학자'), ('AST', '점성술사'), ('SGE', '현자'), ('MNK', '몽크'), ('DRG', '용기사'), ('NIN', '닌자'), ('SAM', '사무라이'),
      ('RPR', '리퍼'), ('VPR', '바이퍼'), ('BRD', '음유시인'), ('MCH', '기공사'), ('DNC', '무도가'), ('BLM', '흑마도사'), ('SMN', '소환사'), ('RDM', '적마도사'), ('PCT', '픽토맨서')]
sk = L('data/job/skills.json'); jix = {a: i for i, (a, n) in enumerate(JB)}; sks = {}
for tr_, src in ((0, sk['a']), (1, sk['t'])):
    for j, l in src.items():
        if j not in jix: continue
        for s in l:
            e = sks.setdefault((tr_, s['i']), [s['i'], clean(s['n']), s.get('ic', 0), s['lv'], '', tr_]); e[4] += chr(97 + jix[j])
gd = L('data/job/guide.json')['j']; jn = {n: a for a, n in JB}
jobs = [[clean(j[0]), jn.get(j[0], ''), clean((gd.get(jn.get(j[0], '')) or {}).get('one')), j[3] or j[2], [x for x in j[4] if x in q]] for j in bq['J']]

# ---------- 특수필드 · 그 밖 ----------
eu = [[n['fate'], clean(n['ko']), clean(n.get('fk')), zi, n['x'], n['y'], '~'.join(map(str, n['lv'])) if isinstance(n['lv'], list) else str(n['lv']), clean(n.get('el')), clean(n['trig']['ko']) if n.get('trig') else '', [[d['id'], d.get('n') or 0] for d in n.get('drops', [])], 1 if n.get('ph', 0) & 1 else 0]
      for zi, z in enumerate(eur['zones']) for n in z['nms']]
bz = []                                                      # [갈래 a 로스트 기술 · f 돌발 · c 비상 교전 · m 마물 · n 전과기록 · r 공성전, 열쇠, 이름, 지역(0/1/-1), 아이콘, 찾는 말]
for a in boz['acts']: bz.append(['a', a['i'], clean(a['n']), -1, a['ic'], clean(boz['cats'].get(str(a['c'])))])
for zi, z in enumerate(boz['zones']):
    for f in z['fates']: bz.append(['f', f['id'], clean(f['n']), zi, f.get('ic', 0), ''])
    for c in z['ces']: bz.append(['c', c['id'], clean(c['n']), zi, 0, clean(c.get('b'))])
    for i, m in enumerate(z['mobs']): bz.append(['m', i, clean(m['n']), zi, 0, ''])
for n in boz['notes']: bz.append(['n', n['i'], clean(n['n']), -1, n['ic'], ''])
for r in boz['raids']: bz.append(['r', r['k'], clean(r['n']), -1, 0, ' '.join(r.get('b', []))])
cr = []                                                      # 초승달 섬 [갈래 j 서포트 잡 · c 비상 조우 · f 돌발 임무 · m 마물 · n 탐사기록 · r 포크 타워, 열쇠, 이름, 지역(0/1/-1), 아이콘, 찾는 말]
for j in cre['jobs']: cr.append(['j', j['i'], '서포트 ' + clean(j['n']), -1, j['ic'], ' '.join(clean(x[1]) for x in j['a'])])
for zi, z in enumerate(cre['zones']):
    for c in z['ces']: cr.append(['c', c['id'], clean(c['n']), zi, 0, clean(c.get('b'))])
    for f in z['fates']: cr.append(['f', f['id'], clean(f['n']), zi, 0, clean(f.get('b'))])
    for m in z['mobs']: cr.append(['m', m['b'], clean(m['n']), zi, 0, ''])
for n in cre['lore']: cr.append(['n', n['i'], clean(n['n']), -1, n['ic'], ''])
for r in cre['raids']: cr.append(['r', r['k'], clean(r['n']), -1, 0, ' '.join(b['n'] for b in r['b'])])
dd = []; ddk = []                                            # 딥던전 [던전, 갈래 b 보스 · d 조심할 마물, 층, 이름, 사진]
for f in ls('data/field/dd'):
    if f == 'common.json': continue
    j = L('data/field/dd/' + f); di = len(ddk); uqk = j.get('unlock') if isinstance(j.get('unlock'), dict) else {}; uqk = uqk.get('quest') if isinstance(uqk.get('quest'), dict) else {}
    ddk.append([j['key'], clean(j['name']), j['floors'], uqk.get('id', 0)])
    if uqk.get('id') in q: q[uqk['id']][5] = 3
    pic = lambda x: next((p for p in x.get('ph', []) if has('assets/ddmob/%s.webp' % p)), '')
    for b in j['bosses']: dd.append([di, 'b', b['floor'], clean(b['name']), pic(b)])
    for b in j['dangers']: dd.append([di, 'd', clean(b['floors']), clean(b['name']), pic(b)])
spots = [[int(i), clean(s['ko']), zid.get(s['z'], ''), s['x'], s['y'], s['lv'], s['f'][:14]] for i, s in fish['spots'].items()]
npc = {n[0]: n for n in cards['npcs']}
sub = L('data/sub.json'); mp = {m['id']: m['ko'] for m in sub['maps']}
hw = L('data/hw/tasks.json'); hc = {c[0]: c[1] for c in hw['C']}
ss = [[e[0], e[1], e[2], clean(e[3]), e[4]] for e in L('data/gather/sslog.json')['E']]
ssz = {k: v['ko'] for k, v in L('data/gather/sslog.json')['Z'].items()}
A = L('data/ach.json')
fates = []
for f in ls('data/mob/fate'):
    if f == 'n.json': continue
    z = int(f[:-5]); L_ = L('data/mob/fate/' + f)['f']; fates.append([z, [[e[0], e[2]] for e in L_], '|'.join(clean(e[1]) for e in L_)])

# ---------- 수집 도감 얻는 법 (book-coll.js 의 이름표와 같은 말) ----------
def coll_how():
    src = open(os.path.join(R, 'book-coll.js'), encoding='utf-8').read(); m = re.search(r'const KD = \{(.*?)\};', src, re.S)
    kd = dict(re.findall(r"(\w+): \['([^']+)'", m.group(1)))
    out = {}; T = []; ti = {}
    def t(s):
        if s not in ti: ti[s] = len(T); T.append(s)
        return ti[s]
    for k, j in coll.items():
        l = []
        for e in j['E']:
            o = []
            for h in e[5]:
                if h[0] in kd: n = [clean(j['T'][i]) for i in h[1:]]; o.append(t(kd[h[0]] + (' · ' + n[0] + (' 외 %d' % (len(n) - 1) if len(n) > 1 else '') if n else '')))
                elif h[0] == 'g': o.append(t('길 상점 · {:,}길'.format(h[1])))
                elif h[0] == 'r': o.append(t('제작 · ' + j['J'][h[1]] + (' Lv%d' % h[2] if len(h) > 2 and h[2] else '')))
                else: o.append(t('교환 · ' + ' + '.join('%s %s개' % (clean((j['C'].get(str(h[x])) or [''])[0]), '{:,}'.format(h[x + 1])) for x in range(1, len(h) - 1, 2))))
            l.append(o[:3])
        out[k] = l
    return {'T': T, **out}

# ---------- 묶기 ----------
names = list(Z); zi = {n: i for i, n in enumerate(names)}
def zx(n): return zi.get(clean(n), -1)
def flag(i): return (1 if i in rec else 0) | (2 if i in gat else 0) | (4 if i in timed else 0) | (8 if i in shop else 0) | (16 if i in fi else 0) | (32 if i in hrec else 0)
def pack(ids):
    ids = sorted(ids); rc = {**hrec, **rec}; r = [i for i in ids if i in rc]
    return {'i': delta(ids), 'k': '|'.join(it[i][0] for i in ids), 'c': delta([it[i][1] for i in ids]), 'f': ''.join(chr(48 + flag(i)) for i in ids),
            'r': ''.join('%x%d%02x' % (rc[i][0], rc[i][2], rc[i][3]) for i in r), 'l': delta([rc[i][1] for i in r]),
            'z': [zx(gat[i]) if i in gat else zx(fi[i][0][1]) for i in ids if i in gat or i in fi]}
cn = set(e[4][0] for j in coll.values() for e in j['E'] if e[4])
NT = sorted(set(note[i] for i in note if not flag(i)))
qs = sorted(q)
qk = L('tools/data/quest-kind.json'); qkb = set(qk['blue'])   # 게임에서 파란 표시가 뜨는 퀘스트
def cpack(j): return {'i': delta([e[0] for e in j['E']]), 'k': '|'.join(clean(e[1]) for e in j['E']), 'c': delta([e[2] for e in j['E']]), 't': [e[4][0] if e[4] else 0 for e in j['E']]}
sl = sorted(sks.values(), key=lambda s: (s[5], s[0]))
mc = [[j[0], j[1], [clean(m['s']) for m in j[3]]] for j in L('data/macro/jobs.json')['jobs']] if has('data/macro/jobs.json') else []   # 직업별 매크로 [약자, 이름, [매크로 이름]]
a = {'v': 1, 'help': 1 if has('craft-helper.js') else 0, 'mc': mc,
     'Z': [[n] + Z[n] for n in names],
     'it': pack(core),
     'q': {'i': delta(qs), 'k': '|'.join(q[i][0] for i in qs), 'l': delta([q[i][1] for i in qs]), 'c': [q[i][2] for i in qs], 'z': [zx(q[i][3]) for i in qs], 's': ''.join(str(q[i][4]) for i in qs), 't': ''.join(str(q[i][5]) for i in qs), 'b': ''.join('1' if i in qkb else '0' for i in qs)}, 'C': CATN,
     'ud': {'i': delta([d[0] for d in uds]), 'k': '|'.join(clean(d[1]) for d in uds), 'l': [d[4] for d in uds], 'x': ''.join(str(d[8]) for d in uds)},
     'ra': raids, 'm': cpack(coll['m']), 'c': cpack(coll['c']),
     'cd': {'i': delta([c[0] for c in cards['cards']]), 'k': '|'.join(clean(c[1]) for c in cards['cards']), 's': ''.join(str(c[2]) for c in cards['cards'])},
     'J': JB, 'jb': jobs, 'sk': {'i': delta([s[0] for s in sl]), 'k': '|'.join(s[1] for s in sl), 'c': delta([s[2] for s in sl]), 'l': [s[3] for s in sl], 'j': [s[4] for s in sl], 't': sum(1 for s in sl if s[5] == 0)},
     'eu': eu, 'ez': [zx(z['ko']) for z in eur['zones']], 'bz': bz, 'bn': [zx(z['name']) for z in boz['zones']], 'cr': cr, 'cn': [zx(z['name']) for z in cre['zones']], 'dd': dd, 'dk': ddk,
     'tm': [[t['id'], t['ko'], t['ic'], t['lv']] for t in L('data/tmap/spots.json')['ranks']],
     'rl': [[s['key'], s['ko'], s['exp'], clean(s['about'])] for s in rel], 'tl': [[s['key'], s['ko'], s['exp'], clean(s['about'])] for s in dtool['series']], 'ul': [[u['key'], u['ko'], u['exp'], u['lv'], next((r[0] for r in raids if r[2] == 'ult' and sq(r[1]) == sq(u['ko'])), '')] for u in ult],
     'tr': [[t['id'], clean(t['n']), t['first']['n'], t['first']['lv'], t['ic'], t['first']['id']] for t in tr['T']],
     'su': [[p['id'], clean(p['ko']), p['rk'], p['m']] for p in sub['pts']], 'sm': mp,
     'hw': [[t['id'], clean(t['n']), hc.get(t['c'], ''), t.get('ic', 0), clean(t.get('g')), clean(t.get('menu'))] for t in hw['T']]}
rest = set(it) - core
b = {'v': 1, 'cp': cps, 'it': pack(rest), 'nt': [NT, delta([i for i in sorted(note) if not flag(i)]), [NT.index(note[i]) for i in sorted(note) if not flag(i)]], 'o': cpack(coll['o']), 'how': coll_how(),
     'ac': {'t': {str(i): clean(x[3]) for i, x in enumerate(A['A']) if any(n in x[3] for n in DN)}, 'i': delta([x[0] for x in A['A']]), 'k': '|'.join(clean(x[2]) for x in A['A']), 'p': [x[4] for x in A['A']]},
     'mz': [[z['id'] for z in mz], [zx(z['ko']) for z in mz]], # 마물사전 지역 번호 → Z 순서
     'ft': fates, 'sp': [[s[0], s[1], zx(s[2])] + s[3:] for s in spots],
     'ss': [[s[0], s[1], s[2], s[3], zx(ssz.get(str(s[4]), ''))] for s in ss],
     'sh': {str(i): [v[0], v[1], zx(v[2]), v[3], v[4]] for i, v in shop.items()}, 'pr': price,
     'fi': {str(i): [[x[0], zx(x[1]), x[2], x[3], x[4]] for x in l] for i, l in fi.items()},
     'db': {str(i): [rix[r] for r in l[:6] if r in rix] for i, l in dropby.items()}, 'nq': need,
     'ph': [delta(sorted(int(f[:-5]) for f in ls('assets/mob/h') if re.fullmatch(r'\d+\.webp', f))), delta(sorted(int(f[:-4]) for f in ls('assets/mob/s') if re.fullmatch(r'\d+\.jpg', f)))]}

if __name__ == '__main__':
    out = os.path.join(R, 'data/find'); os.makedirs(out, exist_ok=True); bad = 0
    for n, o in (('a', a), ('b', b)):
        s = dumps(o); p = os.path.join(out, n + '.json')
        if '--check' in sys.argv: same = os.path.exists(p) and open(p, encoding='utf-8').read() == s; bad |= not same; print(n, '같음' if same else '다시 만들어야 함')
        else: open(p, 'w', encoding='utf-8').write(s)
        print('%s.json %d · 압축 %d' % (n, len(s.encode()), len(gzip.compress(s.encode(), 6))))
        if '-v' in sys.argv:
            for k in o: print('   ', k, len(gzip.compress(dumps(o[k]).encode(), 6)))
    print('아이템 %d+%d · 퀘스트 %d · 공략 %d · 기술 %d · 지역 %d' % (len(core), len(rest), len(q), len(raids), len(sl), len(Z)))
    sys.exit(1 if bad else 0)
