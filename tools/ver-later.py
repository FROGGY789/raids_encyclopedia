#!/usr/bin/env python3
"""tools/ver-later.py — 뒤에 받는 스크립트(type="text/later")의 ?v= 를 파일 내용으로 만든 값으로 바꿈.
내용이 그대로인 파일은 주소도 그대로라서, 사이트를 새로 올려도 바뀐 파일만 다시 받음. 배포할 때마다 돌림."""
import hashlib, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; P = R + 'index.html'
s = open(P, encoding='utf8').read(); n = 0
def f(m):
    global n; h = hashlib.sha1(open(R + m.group(1), 'rb').read()).hexdigest()[:8]; n += m.group(2) != '?v=' + h
    return '<script src="./%s?v=%s" type="text/later">' % (m.group(1), h)
t = re.sub(r'<script src="\./([\w-]+\.js)(\?v=\w+)?" type="text/later">', f, s)
if t != s: open(P, 'w', encoding='utf8').write(t)
print('주소가 바뀐 파일', n)
