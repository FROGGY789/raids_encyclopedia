import sys, json, re, os
sys.path.insert(0, '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic/tools')
from res import S, clean

BASE = '/tmp/claude-0/-home-user/abeaf476-cb2d-5f10-9f23-b801aa58c799/scratchpad/relic'
src = json.load(open(BASE + '/relic.build.json'))

# series Korean names straight from game data rows
def jg(i): return clean(S('ko', 'JournalGenre').get(i, 'Name'))
def gilshop_quoted(i):
    v = clean(S('ko', 'GilShop').get(i, 'Name')) or ''
    m = re.search(r"'([^']+)'", v)
    return m.group(1) if m else None
SERIES_KO = {
    'zodiac': (jg(88), 'JournalGenre#88'),
    'anima': (jg(89), 'JournalGenre#89'),
    'eureka': (gilshop_quoted(262918), 'GilShop#262918'),
    'bozja': (gilshop_quoted(263031), 'GilShop#263031'),
    'manderville': (jg(86), 'JournalGenre#86'),
    'phantom': (jg(92), 'JournalGenre#92'),
}

SUM = {
 ('zodiac', 1): '게롤트의 직업별 퀘스트로 낡은 무기를 되살려 첫 고대무기를 만들어요.',
 ('zodiac', 2): '사베네어 영약 3개로 화로에서 바로 강화해요.',
 ('zodiac', 3): '라노시아·다날란·검은장막 숲의 돌발 임무에서 아트마 12종을 모아요.',
 ('zodiac', 4): '황도 12문서 9권의 과제를 차례로 끝내요.',
 ('zodiac', 5): '보주 두루마리에 알렉산드라이트와 마테리아를 75번 넣어요.',
 ('zodiac', 6): '무기를 장비하고 임무를 돌며 빛을 모아요.',
 ('zodiac', 7): '네 개의 퀘스트로 특별한 재료를 모아 조디악 웨폰으로 다시 만들어요.',
 ('zodiac', 8): '마하트마 12개를 깨워 마지막 단계로 강화해요.',
 ('anima', 1): '창천 여섯 지역의 발광성 크리스탈로 노듈 두 개를 만들어 무기를 받아요.',
 ('anima', 2): '정해진 던전 10곳을 순서대로 끝내 무기를 깨워요.',
 ('anima', 3): '감정 전 재료 40개와 제작품 16개를 모아 새 모습으로 바꿔요.',
 ('anima', 4): '알라그 절령유 5개로 강화해요.',
 ('anima', 5): '경화된 그림자 바위와 크리스탈 모래로 능력치를 다듬어요.',
 ('anima', 6): '활성화 클러스터 50개로 강화해요.',
 ('anima', 7): '던전 3곳과 에테르 밀도 모으기, 수수께끼의 결정 15개로 완성해요.',
 ('anima', 8): '토벌전 12곳을 끝내고 고대 마법 잉크로 마지막 단계를 마쳐요.',
 ('eureka', 1): '홍련 직업 퀘스트 70레벨 보상 무기가 출발점이에요.',
 ('eureka', 2): '아네모스에서 모은 난속성 크리스탈 100개로 강화해요.',
 ('eureka', 3): '난속성 크리스탈 400개로 강화해요.',
 ('eureka', 4): '난속성 크리스탈 800개로 강화해요.',
 ('eureka', 5): '파주주 깃털 3개로 아네모스 무기를 만들어요.',
 ('eureka', 6): '난속성 얼음 크리스탈 5개로 강화해요.',
 ('eureka', 7): '난속성 얼음 크리스탈 10개와 파고스 크리스탈 500개로 강화해요.',
 ('eureka', 8): '난속성 얼음 크리스탈 16개와 로우히의 얼음 조각 5개로 새 모습으로 바꿔요.',
 ('eureka', 9): '피로스 크리스탈 150개로 강화해요.',
 ('eureka', 10): '피로스 크리스탈 200개로 강화해요.',
 ('eureka', 11): '피로스 크리스탈 300개와 펜테실레이아의 불씨 5개로 강화해요.',
 ('eureka', 12): '히다토스 크리스탈 50개로 강화해요.',
 ('eureka', 13): '히다토스 크리스탈 100개로 강화해요.',
 ('eureka', 14): '히다토스 크리스탈 100개로 새 모습의 무기를 만들어요.',
 ('eureka', 15): '히다토스 크리스탈 100개와 수정룡의 비늘 5개로 겉모습을 완성해요.',
 ('eureka', 16): '에우레카의 파편 100개로 에우레카 안에서 강한 무기로 바꿔요.',
 ('bozja', 1): '보즈야 퀘스트를 마치면 첫 무기를 받고, 다음부터는 사베네어 비늘가루로 만들어요.',
 ('bozja', 2): '기억 덩어리 세 종류를 20개씩 모아요.',
 ('bozja', 3): '용맹한 기억 덩어리 6개로 강화해요.',
 ('bozja', 4): '씁쓸한 기억 덩어리 15개로 새 모습으로 바꿔요.',
 ('bozja', 5): '버려진 유물 15개로 강화하고 능력치를 골라요.',
 ('bozja', 6): '빛나는 격정 덩어리 15개로 마지막 단계를 마쳐요.',
 ('manderville', 1): '희소 메테오라이트 3개로 맨더빌 웨폰을 만들어요.',
 ('manderville', 2): '희소 콘드라이트 3개로 강화해요.',
 ('manderville', 3): '희소 아콘드라이트 3개로 강화하고 능력치를 골라요.',
 ('manderville', 4): '크리스탈라이트 3개로 마지막 단계를 마쳐요.',
 ('phantom', 1): '데미아트마 6종을 3개씩 모아 첫 무기를 만들고, 다음부터는 초승달 광석으로 만들어요.',
 ('phantom', 2): '재료 5종과 마구반 채우기를 한 번 마친 뒤, 상현달 광석 3개로 강화해요.',
 ('phantom', 3): '재료 4종과 크리스탈 점토 1200개를 한 번 모은 뒤, 하현달 광석 3개로 강화해요.',
 ('phantom', 4): '재료 4종과 환영 해제기 300개를 한 번 모은 뒤, 그믐달 광석 3개로 강화해요.',
 ('phantom', 5): '지식 크리스탈 과제를 한 번 마치면 마지막 단계를 받을 수 있어요.',
}

def lcp(strs):
    p = os.path.commonprefix(strs)
    return p
def lcs(strs):
    r = [s[::-1] for s in strs]
    return os.path.commonprefix(r)[::-1]

def stage_name(weapons):
    names = [w['ko'] for k, w in weapons.items() if not k.endswith('방패') and w.get('ko')]
    if len(names) < 2: return None, None
    p = lcp(names); s = lcs(names)
    # cut to word boundaries
    p = p[:p.rfind(' ') + 1] if ' ' in p else ''
    s = s[s.find(' '):] if ' ' in s else ''
    s = s.lstrip()
    parts = [x.strip(' :') for x in (p, s) if x.strip(' :')]
    if parts:
        return ' … '.join(parts) if len(parts) == 2 else parts[0], 'affix'
    pld = weapons.get('나이트') or next(iter(weapons.values()))
    return pld['ko'], 'pld_name'

def strip_priv(o):
    if isinstance(o, dict):
        return {k: strip_priv(v) for k, v in o.items() if not k.startswith('_')}
    if isinstance(o, list):
        return [strip_priv(v) for v in o]
    return o

out = {'series': [], 'sources': [], 'notes': []}
notes = list(src['notes'])
for s in src['series']:
    ko, basis = SERIES_KO[s['key']]
    s['ko'] = ko
    notes.append(f'{s["key"]}: 시리즈 이름 「{ko}」은 {basis} 에서 가져옴')
    for st in s['stages']:
        n, b = stage_name(st['weapons'])
        st['ko'] = n
        if b == 'pld_name':
            notes.append(f'{s["key"]} {st["n"]}단계({st["_en_stage"]}): 단계 공통 접두/접미어가 없어 단계 이름에 나이트 무기 이름을 씀')
        st['sum'] = SUM[(s['key'], st['n'])]
    out['series'].append(s)

out['sources'] = [
 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ (Item, Quest, ENpcResident, ENpcBase, Level, Map, PlaceName, SpecialShop, GilShop, GilShopItem, GCScripShopItem, Recipe, Fate, ContentFinderCondition, EventItem, ClassJob, ClassJobCategory, JournalGenre, TomestonesItem)',
 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/ (같은 시트의 영어판, FateShop, TopicSelect, PreHandler, CustomTalk 포함)',
 'https://ffxiv.consolegameswiki.com/wiki/Zodiac_Weapons',
 'https://ffxiv.consolegameswiki.com/wiki/Anima_Weapons',
 'https://ffxiv.consolegameswiki.com/wiki/Eurekan_Weapons',
 'https://ffxiv.consolegameswiki.com/wiki/Resistance_Weapons',
 'https://ffxiv.consolegameswiki.com/wiki/Manderville_Weapons',
 'https://ffxiv.consolegameswiki.com/wiki/Phantom_Weapons',
]
extra = json.load(open(BASE + '/tools/extra_notes.json')) if os.path.exists(BASE + '/tools/extra_notes.json') else {}
out['sources'] += extra.get('sources', [])
notes += extra.get('notes', [])
out['notes'] = notes
final = strip_priv(out)
dst = sys.argv[1] if len(sys.argv) > 1 else BASE + '/relic.json'
json.dump(final, open(dst, 'w'), ensure_ascii=False, indent=1)
print('wrote', dst)
for s in final['series']:
    print(s['key'], s['ko'], [st['ko'] for st in s['stages']])
