#!/usr/bin/env python3
"""tools/slots-split.py — 사진 칸 묶음(.image-slots.state.json)에 글자로 들어 있는 사진을 assets/slots/ 낱장 파일로 꺼냄.
관리자가 사이트에서 새 사진을 넣으면 다시 글자로 들어가니, 배포 전에 gh-pages 의 묶음을 가져와 한 번씩 돌리면 됨."""
import base64, hashlib, json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; P = R + '.image-slots.state.json'
d = json.load(open(P, encoding='utf8')); n = 0
for k, v in d.items():
    if isinstance(v, str): v = d[k] = {'u': v, 's': 1, 'x': 0, 'y': 0}
    m = re.match(r'data:image/(\w+);base64,(.*)$', v.get('u') or '', re.S)
    if not m: continue
    b = base64.b64decode(m.group(2)); f = 'assets/slots/%s-%s.%s' % (re.sub(r'[^\w-]', '', k), hashlib.sha1(b).hexdigest()[:8], m.group(1).replace('jpeg', 'jpg'))
    os.makedirs(R + 'assets/slots', exist_ok=True); open(R + f, 'wb').write(b); v['u'] = './' + f; n += 1
json.dump(d, open(P, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('꺼낸 사진', n, '· 묶음', os.path.getsize(P), '바이트')
