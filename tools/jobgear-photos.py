#!/usr/bin/env python3
"""잡룩 착용 사진 받기 (내부 도구 · 화면에는 출처 이름을 쓰지 않음)

  python3 -I tools/jobgear-photos.py <영문 이름이 든 jobgear.json> <받을 빈 폴더> [로그.json] [--redo-body]

  고대무기 착용 사진(assets/relic)과 같은 곳(영문 위키)의 사진을 쓴다.
  카드(겉모습 하나)마다:
    1) 단계별 몸통 부위의 영문 이름(jobgear.json 의 en — 게임 데이터 영문 Item 이름)으로 그 아이템 문서를 연다
    2) 문서가 가리키는 세트 문서(… Armor / Attire / Gear 등, 이름 첫 낱말이 같은 것)에 착용 사진(_Female / _Male)이 있으면 그것
       (못 찾으면 이름 검색으로 세트 문서를 한 번 더 찾음)
    3) 없으면 몸통 아이템 문서의 착용 사진 (몸통만 입은 모습)
    4) 둘 다 없으면 사진 없음 → 화면은 부위 아이콘으로 보여 줌
  받은 파일은 <폴더>/<카드 key>.<확장자> · 로그에 카드 → 문서 · 파일 이름을 남김 (사진 고르기 검토용)
"""
import json, os, re, sys, time, urllib.parse, urllib.request

J, OUT = sys.argv[1], sys.argv[2]
LOG = sys.argv[3] if len(sys.argv) > 3 else os.path.join(OUT, '_log.json')
REDO = '--redo-body' in sys.argv  # 몸통 사진만 받은 카드는 세트 문서를 다시 찾아봄
API = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php'
os.makedirs(OUT, exist_ok=True)


def get(u, tries=3):
    for k in range(tries):
        try:
            q = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
            return urllib.request.urlopen(q, timeout=40).read()
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(1.5)


def api(**p):
    p['format'] = 'json'
    time.sleep(0.35)
    return json.loads(get(API + '?' + urllib.parse.urlencode(p)).decode('utf8'))


def parse(page):
    try:
        d = api(action='parse', page=page, prop='links|images', redirects=1)
    except Exception:
        return None
    if 'error' in d: return None
    p = d['parse']
    return dict(title=p['title'], links=[l['*'] for l in p.get('links', []) if l.get('ns') == 0 and 'exists' in l], images=p.get('images', []))


STRIP = {'augmented', 'antiquated', 'weathered', 'idealized', 'anemos', 'virtu', 'replica'}
NOT_SAME = ('virtu', 'replica')  # 레벨 1 겉모습 전용판 등 — 색(변형 번호)이 달라 같은 모습이 아님
SET_END = re.compile(r' (Armor|Attire|Gear|Garb|Regalia|Outfit|Uniform|Raiment|Vestments|Set)$')


def words(n):
    return [w for w in re.split(r"[\s']+", n.lower()) if w and w not in STRIP and not w.startswith('+')]


def worn(images):
    # 착용 사진: _Female / _Male (jpeg · png) — 아이콘 · 배너 · 앞모습(front) 그림 제외
    L = [i for i in images if re.search(r'_(female|male)\.(jpe?g|png)$', i, re.I) and not re.search(r'icon|banner|front', i, re.I)]
    L.sort(key=lambda i: (0 if re.search(r'_female', i, re.I) else 1))
    return L


def url_of(fn, w=600):
    d = api(action='query', titles='File:' + fn, prop='imageinfo', iiprop='url', iiurlwidth=w)
    for p in d['query']['pages'].values():
        ii = p.get('imageinfo')
        if ii: return ii[0].get('thumburl') or ii[0].get('url')
    return None


D = json.load(open(J, encoding='utf8'))
log = json.load(open(LOG, encoding='utf8')) if os.path.exists(LOG) else {}
for job in D['jobs']:
    for ek, sets in job['exp'].items():
        for s in sets:
            k = s['key']
            if k in log and log[k].get('file') and os.path.exists(os.path.join(OUT, log[k]['file'])) and not (REDO and not SET_END.search(log[k].get('page', ''))): continue
            bodies = []
            for t in s['tiers']:
                b = next((p for p in t['pcs'] if p['slot'] == 'body'), None)
                if b and b.get('en') and b['en'] not in bodies: bodies.append(b['en'])
            # 보통 이름(접두사 없는 것)부터
            bodies.sort(key=lambda n: 1 if n.split(' ')[0].lower() in STRIP else 0)
            pick, body_pick = None, None
            # 1) 몸통 문서가 가리키는 세트 문서
            for n in bodies:
                P = parse(n)
                if not P: continue
                if not body_pick and worn(P['images']): body_pick = (P['title'], worn(P['images'])[0])
                w0 = set(words(n)[:1])
                sets_ = [l for l in P['links'] if SET_END.search(l) and 'coffer' not in l.lower() and l.split(' ')[0].lower() not in NOT_SAME and set(words(l)[:1]) & w0]
                for sp in sets_:
                    Q = parse(sp)
                    if Q and worn(Q['images']): pick = (Q['title'], worn(Q['images'])[0]); break
                if pick: break
            # 2) 이름 검색으로 세트 문서 (몸통 이름에서 끝 낱말(부위)을 뺀 앞부분 — 낡은 · 보강된 같은 앞말은 빼고 찾음)
            if not pick:
                for n in bodies:
                    core = ' '.join(w for w in n.split(' ')[:-1] if w.lower() not in STRIP)
                    if not core: continue
                    try: d = api(action='query', list='search', srsearch=core, srwhat='title', srlimit=30)
                    except Exception: continue
                    cw = words(core)
                    ts = [x['title'] for x in d.get('query', {}).get('search', []) if SET_END.search(x['title']) and 'coffer' not in x['title'].lower() and x['title'].split(' ')[0].lower() not in NOT_SAME and words(x['title'])[:len(cw)] == cw]
                    ts.sort(key=lambda t: (t.split(' ')[0].lower() in STRIP, len(t)))
                    for sp in ts:
                        Q = parse(sp)
                        if Q and worn(Q['images']): pick = (Q['title'], worn(Q['images'])[0]); break
                    if pick: break
            # 3) 몸통 아이템 문서의 착용 사진
            if not pick: pick = body_pick
            if not pick:
                log[k] = dict(file=None, tried=bodies); print('none', k, bodies); continue
            u = url_of(pick[1])
            if not u: log[k] = dict(file=None, tried=bodies); continue
            ext = re.search(r'\.(jpe?g|png)$', u, re.I)
            fn = k + '.' + (ext.group(1).lower() if ext else 'jpg')
            try:
                open(os.path.join(OUT, fn), 'wb').write(get(u))
                log[k] = dict(file=fn, page=pick[0], image=pick[1]); print('ok', k, pick[0], pick[1])
            except Exception as e:
                log[k] = dict(file=None, err=str(e)); print('err', k, e)
            json.dump(log, open(LOG, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
json.dump(log, open(LOG, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print('ok', sum(1 for v in log.values() if v.get('file')), '/', len(log))
