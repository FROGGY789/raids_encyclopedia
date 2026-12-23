#!/usr/bin/env python3
# 채집 도우미 「날씨」 탭 자료 만들기 → data/gather/weather.json  (그다음 node tools/weather/up.js 로 「열려 있는 비율」을 채움)
#   python3 -I tools/weather/build.py <한국어 시트 A(날씨 · 지역) 폴더 .../ko> <한국어 시트 B(이름) 폴더> <사이트 data 폴더> <우주 임무 시트 폴더(en · ko)> <출력 json>
#   A = WeatherRate · Weather · TerritoryType · Map · PlaceName (옆에 같은 이름의 en 폴더) · B = BNpcName · ClassJobCategory
#   우주 임무 시트 = WKSMissionUnit · WKSMissionLotterySpecialCond (en/ · ko/)
# 물고기 · 탐험수첩 · S급 · 에우레카 조건은 사이트가 이미 쓰는 data/ 파일에서 그대로 가져옴 → fish.json 을 새로 만들면 이것도 다시 돌릴 것
# 한 줄 뜻: U[] = { z 지역, k 종류(fish · ss · s · nm · mob · isle · cos), nm 이름, id, w 날씨, pw 바로 전 날씨, tm [시작,끝] 에오르제아 시,
#   hold 「그 날씨가 이만큼(현실 분) 이어진 뒤」, x · y · at 자리, up 열려 있는 시간 비율(%), chk 조건 확인 안 됨, mo 달 }
import csv,json,sys,os,collections
A,B,SITE,DL,OUT=sys.argv[1:6]
def rd(p): return list(csv.reader(open(p,encoding='utf-8-sig')))
ko=lambda d,n:rd(f'{d}/{n}.csv')[3:]
T={r[0]:r for r in ko(A,'TerritoryType')};P={r[0]:r[1].strip() for r in ko(A,'PlaceName')}
W={r[0]:(r[2].strip(),int(r[1])) for r in ko(A,'Weather')}
RT={r[0]:[(int(r[i]),int(r[i+1])) for i in range(1,17,2) if int(r[i+1])] for r in ko(A,'WeatherRate')}
M={r[0]:r for r in ko(A,'Map')}
SITEJ=lambda f:json.load(open(f'{SITE}/{f}',encoding='utf-8'))
# ── 1. 지역 고르기: 용도 0 도시 · 1 필드 · 13 주택가 · 21 창천 거리 · 23 골드 소서 · 41 에우레카 · 48 보즈야 · 49 무인도 · 60 우주 · 61 초승달
KIND={'0':'city','1':'field','13':'house','21':'city','23':'city','41':'eureka','48':'bozja','49':'isle','60':'cosmic','61':'crescent'}
SKIP={'136':'시험용 지역','388':'골드 소서 안쪽(늘 맑음)','1197':'골드 소서 안쪽(늘 맑음)','1360':'골드 소서 안쪽(늘 맑음)'}
FIRSTMAP={'920':'606','975':'665','1055':'773','1237':'1004','1291':'1066','1310':'1139','1319':'1246','1252':'967','1346':'1135'}
Z=[];skipped=[]
for t,r in T.items():
    if r[10] not in KIND or r[6]=='0' or not r[1] or not P.get(r[6]): continue
    if t in SKIP: skipped.append([int(t),P[r[6]],SKIP[t]]);continue
    if r[13]=='0' and t not in('144','1186'): continue
    m=M[FIRSTMAP.get(t,r[7])]
    k=KIND[r[10]]
    if t=='250': k='city'
    ex=int(r[30])
    if t in('641',):ex=2
    if t in('979','886'):ex=1
    if t=='1055':ex=4
    z=dict(t=int(t),p=int(r[6]),ko=P[r[6]],ex=ex,k=k,map=m[7],sf=int(m[8]),wr=int(r[13]))
    if len(RT[r[13]])==1: z['fix']=1
    Z.append(z)
kr=['field','city','house','eureka','bozja','crescent','isle','cosmic']
Z.sort(key=lambda z:(kr.index(z['k']),z['ex'],z['t']))
R={};
for z in Z:
    a=0;L=[]
    for w,p in RT[str(z['wr'])]: a+=p;L.append([w,a])
    assert 80<=a<=100,(z,a)
    if a<100: z['short']=100-a
    R[str(z['wr'])]=L
used=sorted({w for L in R.values() for w,_ in L})
byP=collections.defaultdict(list)
for z in Z: byP[z['p']].append(z)
byT={z['t']:z for z in Z};wid={}
for w in used: wid.setdefault(W[str(w)][0],w)
for a,b in (('폭풍',6),('맑음',2),('비',7),('번개',9)): wid[a]=b
# ── 2. 쓸모 자료
U=[];miss=collections.Counter()
def add(z,k,nm,**o):
    o={a:b for a,b in o.items() if b not in(None,[],'')}
    U.append(dict(z=z,k=k,nm=nm,**o))
F=SITEJ('gather/fish.json')
CHK={24888,8757}  # 바로 전 날씨가 자료마다 다름
hr=lambda v:(lambda a:int(a[0])+int(a[1])/60)(v.split(':')) if isinstance(v,str) else v
for f in F['fish']:
    seen=set()
    for s in f['s']:
        if not(s.get('w') or s.get('pw')):continue
        sp=F['spots'].get(str(s['s']));zz=byP.get(sp['z']) if sp else None
        if not zz: miss['fish:'+str(sp and F['zones'].get(str(sp['z']),{}).get('ko'))]+=1;continue
        key=(zz[0]['t'],str(s.get('w')),str(s.get('pw')),str(s.get('t')))
        if key in seen: continue
        seen.add(key)
        add(zz[0]['t'],'fish',f['ko'],id=f['id'],ic=f['ic'],lv=f['lv'],big=f.get('big'),w=s.get('w'),pw=s.get('pw'),tm=[round(hr(v),4) for v in s['t']] if s.get('t') else None,x=sp['x'],y=sp['y'],at=sp['ko'],chk=1 if f['id'] in CHK else None)
G=SITEJ('gather/sslog.json')
for e in G['E']:
    if not e[9]: continue
    if e[4] not in byT: miss['ss:'+str(e[4])]+=1;continue
    add(e[4],'ss',e[3],id=e[0],no=e[1],w=e[9],tm=[e[7]/60,e[8]/60] if not(e[7]==0 and e[8] in(0,1440)) else None,x=e[5],y=e[6])
S=SITEJ('mob/srank.json')
WN=lambda L:[wid[x] for x in L]
for s in S['S']:
    if s['i']==2964: add(byP[s['z']][0]['t'],'s',s['n'],id=s['i'],w=[w for w,_ in R[str(byP[s['z']][0]['wr'])] if w not in(7,8)],hold=200);continue
    if s['i']==2953: add(byP[s['z']][0]['t'],'s',s['n'],id=s['i'],w=[7],hold=30);continue
    if s.get('w'): add(byP[s['z']][0]['t'],'s',s['n'],id=s['i'],w=WN(s['w']),tm=s.get('et'),mo=s.get('mo'),chk=1 if s.get('vn') else None)
E=SITEJ('field/eureka.json')
for z in E['zones']:
    t=z['territory']
    for n in z['nms']:
        c=n.get('cond') or {};g=n.get('trig') or {}
        w=c.get('weather') or [];tw=g.get('weather') or []
        lv=n['lv'][1] if isinstance(n['lv'],list) else n['lv']
        if w==['난령류']: continue
        if w: add(t,'nm',n['ko'],id=n['fate'],w=WN(w),tm=[19,6] if g.get('night') or c.get('time') else None,x=n.get('x'),y=n.get('y'),lv=lv,by=g.get('ko'))
        elif tw: add(t,'nm',n['ko'],id=n['fate'],w=WN(tw),x=n.get('x'),y=n.get('y'),lv=lv,by=g.get('ko'),pre=1)
BK={r[0]:r[1] for r in ko(B,'BNpcName')}
def mob(t,i,w,**o): add(t,'mob',BK[str(i)],id=i,w=w,**o)
# 에우레카 정령 (NM 을 부르는 것은 위에서 이미 넣음 · 나머지)
mob(732,6982,[8]);mob(763,7472,[14]);mob(763,7469,[15,16]);mob(763,7470,[9])
mob(795,7773,[14]);mob(795,7774,[15,16]);mob(827,7772,[10],chk=1);mob(827,7774,[15]);mob(827,7176,[17])
# 보즈야 (번개·물·바람·땅·얼음 정령 = 번개·비·바람·모래먼지·눈)
for i,w in((9536,9),(9533,7),(9537,5),(9538,11)): mob(920,i,[w])
for i,w in((10126,9),(10127,7),(10129,5),(10128,15)): mob(975,i,[w],chk=1 if i==10128 else None)
# 초승달 섬
for i,w in((13939,1),(13940,3),(13941,7),(13942,190),(13943,191)): mob(1252,i,[w],**{13939:dict(x=30.8,y=6.7,lv=28),13940:dict(x=38.6,y=12.6,lv=28),13941:dict(x=33.4,y=12.5,lv=28),13942:dict(x=27.6,y=12.0,lv=28),13943:dict(lv=28)}[i]);mob(1346,i,[w],lv=48)
# 무인도 희귀 동물 21마리 (날씨가 필요한 것)
ISL=[(13637,1,None,13.1,11.6,'중'),(12459,8,None,17,16,'대'),(2769,7,None,31.2,28.5,'대'),(11455,3,None,12.3,17.4,'대'),(795,2,None,20.5,23.2,'소'),(11450,4,None,26.8,19.4,'소'),(12628,4,[12,15],32.2,12.6,'대'),(12462,1,[21,24],23,30.5,'중'),(11460,8,[6,9],17.7,24.1,'대'),(11459,7,[0,3],17.9,12.7,'소'),(12461,7,[15,18],19.6,27.4,'소'),(14436,3,[9,12],32.6,15.9,'대'),(12630,2,[3,6],24.5,20.5,'대'),(12313,1,[15,18],14.8,22.6,'대'),(12627,8,[21,24],29.3,23.8,'대'),(12315,3,[3,6],19.5,19.1,'소'),(3499,2,[12,15],24.9,28.3,'중'),(12629,1,[9,12],24.9,16.2,'대'),(12314,2,[18,21],14.9,13.8,'중'),(11458,4,[18,21],22.1,20.8,'소'),(12460,4,[0,3],24,18,'대')]
for i,w,tm,x,y,sz in ISL: add(1055,'isle',BK[str(i)],id=i,w=[w],tm=tm,x=x,y=y,sz=sz)
# 우주 탐사 날씨 임무 (게임 데이터: WKSMissionUnit × WKSMissionLotterySpecialCond)
C={r[0]:r[1] for r in ko(B,'ClassJobCategory')}
ek=rd(f'{DL}/en/WKSMissionUnit.csv');h=ek[0];ix={n:i for i,n in enumerate(h)};km={r[0]:r for r in ko(f'{DL}/ko','WKSMissionUnit')}
sc={r[0]:r for r in ko(f'{DL}/ko','WKSMissionLotterySpecialCond')};sce={r[0]:r for r in rd(f'{DL}/en/WKSMissionLotterySpecialCond.csv')[1:]}
for r in ek[1:]:
    q=r[ix['WKSMissionLotterySpecialCond']];w=int(sc[q][3])
    assert int(sce[q][1])==w
    if not w: continue
    i=int(r[0]);t=1237 if i<=530 else 1291 if i<=1040 else 1310 if i<=1370 else 1319
    assert w in[x for x,_ in R[str(byT[t]['wr'])]],(i,w,t)
    add(t,'cos',km[r[0]][1].replace('','').strip(),id=i,w=[w],job=[C[x] for x in r[5:7] if x!='0'],at=P.get(r[ix['PlaceName']]) or None)
for u in U:
    z=byT[u['z']];ok={w for w,_ in R[str(z['wr'])]}
    for k in('w','pw'):
        bad=[w for w in u.get(k,[]) if w not in ok]
        if bad: miss[f"표에 없는 날씨 {u['k']} {z['ko']} {u['nm']} {bad}"]+=1
json.dump(dict(v=1,W={str(w):[W[str(w)][0],W[str(w)][1]] for w in used},R=R,Z=Z,U=U),open(OUT,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
c=collections.Counter(u['k'] for u in U)
print('지역',len(Z),collections.Counter(z['k'] for z in Z));print('확률 합 100 아님',[(z['ko'],z.get('short')) for z in Z if z.get('short')]);print('날씨 종류',len(used),[W[str(w)][0] for w in used])
print('쓸모',len(U),c,'물고기 종류',len({u['id'] for u in U if u['k']=='fish'}));print('빠짐',dict(miss));print('건너뜀',skipped)
