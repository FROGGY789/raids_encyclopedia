# 에우레카 화면 글의 비공식 이름 → 한섭 공식 이름 (근거: Addon · BaseParam 36 · EventItem 2002482 · Item 4570/21801 · BNpcName 7473 · OnlineStatus)
#   python3 -I tools/eureka-deck/names.py        → 바꿈
#   python3 -I tools/eureka-deck/names.py check  → 남은 것만 셈 (0 이어야 함)
import re, sys, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
FILES = ['data/field/eureka.json', 'data/quest/relic.json', 'field.js', 'field-eudeck.js']
R = [(r'원소 레벨', '엘리멘탈레벨'), (r'원소 Lv', '엘리멘탈레벨'), (r'원소 경험치', '엘리멘탈 경험치'), (r'(원소|속성) 보너스', '속성치'), (r'\(원소 분쟁\)', ''),
     (r'원소를', '속성을'), (r'원소가', '속성이'), (r'원소는', '속성은'), (r'원소로', '속성으로'), (r'원소와', '속성과'), (r'(?<![가-힣])((?:[6육]|여섯 )?)원소(?=[^가-힣]|에|의|만|도|까지)', r'\1속성'),
     (r'마석판', '마정반'), (r'마석', '마정석'), (r'로고스 액션으로', '로고스 기술로'), (r'로고스 액션', '로고스 기술'), (r'임무 액션으로', '임무용 기술로'), (r'임무 액션', '임무용 기술'),
     (r'파티 모집 중', '파티 가입 희망'), (r'행운의 당근', '행운당근'), (r'마물\(NM\)', '악명 높은 마물'), (r'(?<![A-Za-z])NM(?=[ 가-힣])', '악명 높은 마물'),
     (r'불사조의 깃털', '피닉스의 꼬리'), (r'프로테안 크리스탈', '난속성 크리스탈'), (r'잠든 공허 비룡', '잠든 보이드 얼음드래곤'), (r'잠든 비룡', '잠든 보이드 얼음드래곤')]
# 영어 명령어 → 한섭 명령어 (TextCommand · 공식 놀이 안내)
R += [(r'/magiaright', '/마정오'), (r'/magialeft', '/마정왼'), (r'/magiaattack', '/마정반공격'), (r'/magiadefense', '/마정반방어'), (r'/magiaauto atk\|def\|off', '/마정반자동 공격|방어|끄기')]
chk = 'check' in sys.argv[1:]; left = 0
for f in FILES:
    p = os.path.join(ROOT, f)
    if not os.path.exists(p): continue
    s = o = open(p, encoding='utf-8').read()
    for a, b in R:
        n = len(re.findall(a, s)); left += n if chk else 0
        if n: print(f, a, n)
        s = re.sub(a, b, s)
    if not chk and s != o: open(p, 'w', encoding='utf-8').write(s)
print('남은 것', left) if chk else None
