#!/usr/bin/env python3
# tools/fc-week.py — 이번 주 패션체크(테마 · 부위별 키워드)를 data/hw/fc-hist.json 맨 앞에 넣기
#
#   python3 -I tools/fc-week.py <게임 데이터 폴더> <테마 번호> <심사 시작일 YYYY-MM-DD> 부위=키워드 ...
#   예) python3 -I tools/fc-week.py /tmp/gd 474 2026-12-25 body=源氏 hands=シック legs=フローラル feet=クリスタリウム
#
# 게임 데이터 폴더: ja_/en_/ko_ FashionCheckWeeklyTheme.csv · FashionCheckThemeCategory.csv (새 폴더에 받아 둔 것 · 믿지 않는 자료로 읽음)
# 테마 번호 = 글로벌 주 번호 + 9 (hw.js FC0 참고). 키워드는 일본어 · 영어 · 한국어 이름 아무거나 — 게임 데이터 번호 하나로 딱 맞을 때만 넣는다.
# 템은 넣지 않는다: 그 키워드·부위의 지난 정답(kw)이 화면에 자동으로 뜬다. 지어내지 않는다.
import sys, json, csv, os, re
GD, ROW, DATE = sys.argv[1], int(sys.argv[2]), sys.argv[3]
assert re.fullmatch(r'\d{4}-\d\d-\d\d', DATE), DATE
HW = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'hw')
SL = ('head', 'body', 'hands', 'legs', 'feet', 'ears', 'neck', 'wrist', 'ring')
def namecol(p):
    with open(p, encoding='utf-8-sig', newline='') as f:
        r = csv.reader(f); h = next(r)
        if h[0] == 'key': h = next(r); next(r)
        i = h.index('Name'); return {int(x[0]): x[i].strip() for x in r if x and x[0].isdigit()}
KW = {l: namecol(f'{GD}/{l}_FashionCheckThemeCategory.csv') for l in ('ja', 'en', 'ko')}
thK = namecol(f'{GD}/ko_FashionCheckWeeklyTheme.csv')
q = lambda s: re.sub(r'[\s\'"’‘“”]', '', s).lower()
p = os.path.join(HW, 'fc-hist.json'); h = json.load(open(p, encoding='utf8'))
rows = lambda w: [w[0]] if isinstance(w[0], int) else (w[0] or [])
if any(ROW in rows(w) for w in h['wk']): sys.exit(f'{ROW} 은(는) 이미 있음')
assert thK.get(ROW), f'한섭 데이터에 테마 {ROW} 없음'
slots = []
for a in sys.argv[4:]:
    sl, nm = a.split('=', 1); assert sl in SL, sl
    ids = sorted({i for l in KW for i, n in KW[l].items() if n and q(n) == q(nm)})
    assert len(ids) == 1, f'키워드 「{nm}」 이(가) 번호 하나로 안 맞음: {ids}'
    k = ids[0]; slots.append([sl, k])
    print(sl, k, KW['ko'].get(k), '· 지난 정답', len(h['kw'].get(str(k), {}).get(sl, [])), '개')
assert 1 <= len(slots) <= 6
h['wk'].insert(0, [ROW, thK[ROW], DATE, slots]); h['upd'] = DATE
json.dump(h, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('넣음:', json.dumps(h['wk'][0], ensure_ascii=False))
