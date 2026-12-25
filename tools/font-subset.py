#!/usr/bin/env python3
"""tools/font-subset.py — 본문 글꼴(Pretendard 가변)에서 사이트에 나오는 글자만 뽑아 assets/fonts/jam-kr.woff2 로 저장.
빠진 글자(드문 한글)는 index.html 의 첫 번째 @font-face(원본 전체)가 알아서 받음 → 글자가 깨지지 않음.
사용법: python3 -I tools/font-subset.py <받은 PretendardVariable.woff2>   (끝에 index.html 의 unicode-range 도 고쳐 줌)"""
import glob, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
c = set()
for f in [*glob.glob(R + '*.js'), *glob.glob(R + '*.html'), *glob.glob(R + 'data/**/*.json', recursive=True)]:
    t = open(f, encoding='utf8', errors='ignore').read(); c |= set(t)
    if '\\u' in t: c |= {chr(int(x, 16)) for x in set(re.findall(r'\\u([0-9a-fA-F]{4})', t)) if not 0xd800 <= int(x, 16) < 0xe000}
for a in range(0xb0, 0xc9):  # 자주 쓰는 한글 2350자
    for b in range(0xa1, 0xff): c.add(bytes([a, b]).decode('euc-kr'))
c |= {chr(i) for i in [*range(0x20, 0x7f), *range(0xa0, 0x100), *range(0x3131, 0x3164), *range(0x2010, 0x2028)]}
from fontTools.ttLib import TTFont
from fontTools import subset
f = TTFont(sys.argv[1]); have = set(f.getBestCmap()); u = sorted({ord(x) for x in c if ord(x) >= 0x20} & have)
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.name_IDs = ['*']; o.notdef_outline = True
s = subset.Subsetter(o); s.populate(unicodes=u); s.subset(f)
for n in f['name'].names:  # 손댄 글꼴은 원래 이름을 쓰지 않음 (글꼴 사용 조건)
    if n.nameID in (1, 3, 4, 6, 16, 18, 25): n.string = 'JamKR' if n.nameID in (6, 25) else 'Jam KR'
f.flavor = 'woff2'; out = R + 'assets/fonts/jam-kr.woff2'; f.save(out)
rg, i = [], 0
while i < len(u):
    j = i
    while j + 1 < len(u) and u[j + 1] == u[j] + 1: j += 1
    rg.append('U+%X' % u[i] + ('-%X' % u[j] if j > i else '')); i = j + 1
p = R + 'index.html'; h = open(p, encoding='utf8').read()
h, n = re.subn(r'(/\*jam-kr\*/unicode-range:)[^}]*', lambda m: m.group(1) + ','.join(rg), h)
if n: open(p, 'w', encoding='utf8').write(h)
print('글자', len(u), '/', len(have), '· 크기', os.path.getsize(out), '· 범위 글', len(','.join(rg)), '· index.html', n)
