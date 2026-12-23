#!/usr/bin/env python3
"""트리플 트라이어드 자료 만들기 → triad.json · check.json
실행: python3 -I tools/card/build.py <받은 원본 폴더> <만들 폴더>   (원본 = 한섭 ko/ · 글로벌 en/ 표와 공개 카드 목록 · 상점 목록 shops.json)
이어서: node lessons.js <폴더> · node sim.js <폴더> … · python3 -I pack.py <폴더> → data/card/*.json
이름 · 숫자 · 규칙 · 참가비 · 보상 · 가격 · 위치는 한섭 게임 데이터. 얻는 곳 목록은 공개 목록을 번호로 옮긴 뒤 게임 데이터와 맞춰 봄."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import html
SITE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','')
C=ko('TripleTriadCard');R=ko('TripleTriadCardResident');TT=ko('TripleTriad');NR=ko('TripleTriadResident');TY=ko('TripleTriadCardType');RU=ko('TripleTriadRule')
CO=ko('TripleTriadCompetition');I=ko('Item');IA=ko('ItemAction');EB=ko('ENpcBase');ER=ko('ENpcResident');L=ko('Level');TE=ko('TerritoryType');MP=ko('Map');PN=ko('PlaceName')
Q=ko('Quest');CF=ko('ContentFinderCondition');CT=ko('ContentType');FA=ko('Fate');AC=ko('Achievement')
eCF=en('ContentFinderCondition');eFA=en('Fate');ePN=en('PlaceName')
api={x['id']:x for x in js(DL+'fftt/cards.json')['results']};apn={x['id']:x for x in js(DL+'fftt/npcs.json')['results']};app=js(DL+'fftt/packs.json')['results']
CHK=collections.OrderedDict();bad=lambda k,v:CHK.setdefault(k,[]).append(v)
clean=lambda s:re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',s)).strip()
nrm=lambda s:re.sub(r'[^a-z0-9]','',s.lower().replace('*','')).removeprefix('the')
# ---- 아이템 ↔ 카드
i2c={}
for k,r in I.R.items():
  if r[I.ix['Name']].startswith('카드: ') and IA.g(r[I.ix['ItemAction']],'Type')=='3357': i2c[k]=int(IA.g(r[I.ix['ItemAction']],'Data[0]'))
c2i={v:int(k) for k,v in i2c.items()}
# ---- 자리
lo=collections.defaultdict(list)
for k,r in L.R.items(): lo[r[L.ix['Object']]].append(r)
def pos(e):
  for r in lo[str(e)]:
    t=r[L.ix['Territory']];m=r[L.ix['Map']];sf=float(MP.g(m,'SizeFactor') or 0)
    if not sf or not TE.g(t,'PlaceName'): continue
    c=lambda v,o:round(41/(sf/100)*(((v+o)*sf/100+1024)/2048)+1,1)
    return [PN.g(TE.g(t,'PlaceName'),'Name'),c(float(r[L.ix['X']]),float(MP.g(m,'Offset{X}'))),c(float(r[L.ix['Z']]),float(MP.g(m,'Offset{Y}'))),MP.g(m,'Id'),PN.g(TE.g(t,'PlaceName{Region}'),'Name')]
# ---- 임무
def duty(i):
  i=str(i);return [clean(CF.g(i,'Name')),CT.g(CF.g(i,'ContentType'),'Name') if CF.g(i,'ContentType') in CT.R else '',int(CF.g(i,'ClassJobLevel{Required}') or 0)]
ef=collections.defaultdict(list)
for k,r in eFA.R.items():
  n=r[eFA.ix['Name']]
  if n: ef[nrm(clean(n))].append(k)
PK={'Bronze Triad Card':10128,'Silver Triad Card':10129,'Gold Triad Card':10130,'Mythril Triad Card':13380,'Platinum Triad Card':10077,'Imperial Triad Card':17702,'Dream Triad Card':28652}
SH=collections.defaultdict(list);KSP=ko('SpecialShop')
for s in js(DL+'shops.json'):
  if s['type']!='SpecialShop': continue
  for t in s['trades']:
    for it in t['items']:
      if str(it['id']) in i2c or it['id'] in PK.values(): SH[it['id']].append((s['id'],s['npcs'],[(x['id'],x['amount']) for x in t['currencies']]))
# 한섭 상점 표에 그 카드가 정말 있는지
KS={}
recv=[i for h,i in KSP.ix.items() if h.startswith('Item{Receive}')]
cc=collections.defaultdict(list)
for h,i in KSP.ix.items():
  m=re.match(r'Item\{Cost\}\[(\d+)\]\[(\d+)\]',h)
for k,r in KSP.R.items():
  for h,i in KSP.ix.items():
    m=re.match(r'Item\{Receive\}\[(\d+)\]\[(\d+)\]',h)
    if m and r[i] not in('0','') and (r[i] in i2c or (r[i].isdigit() and int(r[i]) in PK.values())):
      cost=[int(r[KSP.ix[f'Count{{Cost}}[{m[1]}][{z}]']]) for z in range(3) if f'Count{{Cost}}[{m[1]}][{z}]' in KSP.ix] 
      KS[(int(k),int(r[i]))]=[x for x in cost if x]
used={'d':{},'q':{},'f':{},'a':{},'i':{},'s':{}}
def item(i): used['i'][str(i)]=[I.g(i,'Name'),int(I.g(i,'Icon'))];return int(i)
def quest(i):
  i=str(i);used['q'][i]=[clean(Q.g(i,'Name')),int(Q.g(i,'ClassJobLevel[0]') or 0),int(Q.g(i,'Expansion') or 0)];return int(i)
def dut(i):
  used['d'][str(i)]=duty(i);return int(i)
MOG={51751,51750,49122,33329}
FIX={}
def shopsrc(iid,cid):
  o=[]
  for sid,npcs,cur in SH.get(iid,[]):
    if (sid,iid) not in KS: bad('상점_한섭표에_없음',[sid,iid]);continue
    if KS[(sid,iid)] and sorted(KS[(sid,iid)])!=sorted(a for _,a in cur): bad('상점_값_다름',[sid,I.g(iid,'Name'),KS[(sid,iid)],cur])
    if cur[0][0]==29:
      nn=ER.g(npcs[0],'Singular') if npcs else ''
      if sid==1769545: o.append(['m',cur[0][1]])
      else:
        e=['me',cur[0][1],nn]
        if e not in o:o.append(e)
    else:
      cl=[[item(a),b] for a,b in cur]
      if cur[0][0] in MOG: 
        if not any(x[0]=='mog' for x in o): o.append(['mog',cl])
        continue
      p=None;nn=''
      for n in npcs:
        p=p or pos(n);nn=nn or ER.g(n,'Singular')
      e=['x',cl,nn]+(p[:3] if p else [])
      if any(z[0]=='x' and z[1]==cl for z in o): continue
      o.append(e)
  return o
cards=[];stat=collections.Counter()
SPECIAL=[]
for k in sorted((int(x) for x in R.R if x!='0')):
  r=R.R[str(k)];a=api[k];g=lambda c:r[R.ix[c]]
  num=[int(g(x)) for x in('Top','Right','Bottom','Left')]
  n=a['stats']['numeric']
  if num!=[n['top'],n['right'],n['bottom'],n['left']] or int(g('TripleTriadCardRarity'))!=a['stars'] or int(g('SaleValue'))!=a['sell_price']: bad('카드숫자_다름',k)
  desc=I.g(c2i[k],'Description');m=re.search(r'카드 No\. (Ex\. ?)?(\d+)',desc);no=(('Ex. ' if m[1] else 'No. ')+m[2]) if m else ''
  if no!=a['number']: bad('카드번호_다름',[k,no,a['number']])
  src=[]
  for s in a['sources']:
    t,x,rid=s['type'],s['text'],s['related_id']
    if t=='NPC': src.append(['n',rid])
    elif s['related_type']=='Instance':
      if nrm(clean(eCF.g(rid,'Name')))!=nrm(x): bad('임무이름_다름',[k,rid,x,eCF.g(rid,'Name')])
      if rid==69: rid=944   # 한섭 표에서 이름이 있는 번호 (아수라 토벌전)
      src.append(['d',dut(rid)])
    elif s['related_type']=='Quest': src.append(['q',quest(rid)])
    elif s['related_type']=='Achievement': used['a'][str(rid)]=[AC.g(rid,'Name'),AC.g(rid,'Description')];src.append(['a',rid]); 
    elif x in PK: src.append(['p',PK[x]])
    elif x=='Triple Triad Tournament': src.append(['t',int(g('Acquisition'))])
    elif re.fullmatch(r'[\d,]+ MGP',x): SPECIAL.append((k,'m',int(re.sub(r'\D','',x))))
    elif 'FATE' in x:
      ids=[]
      for nm in re.findall(r'"([^"]+)"',x):
        c=ef.get(nrm(nm),[]);ids+=c[:1] if len(c)==1 else [y for y in c if FA.g(y,'Name')][:1]
        if len(c)!=1: bad('돌발_이름_여럿',[k,nm,c])
      if g('AcquisitionType')=='5' and g('Acquisition') not in ids: bad('돌발_자료_둘이_다름',[k,C.g(k,'Name'),'게임 안내',FA.g(g('Acquisition'),'Name'),'공개 목록',[FA.g(i,'Name') for i in ids]]);ids=[g('Acquisition')]+ids
      for i in ids: used['f'][i]=[clean(FA.g(i,'Name')),int(FA.g(i,'ClassJobLevel') or 0)]
      z=nrm(x.split(' - ')[-1]);zz=[k2 for k2,r2 in ePN.R.items() if nrm(r2[ePN.ix['Name']])==z];src.append(['f',[int(i) for i in ids],PN.g(zz[0],'Name') if zz else ''])
      if not zz: bad('돌발_지역_모름',x)
    elif ' - ' in x and re.search(r'\d',x) and 'Sack' not in x or re.match(r'[\d,]+ ',x): SPECIAL.append((k,'x',x))
    elif 'Heaven-on-High' in x: src.append(['o','딥 던전 「천궁탑」 · '+I.g(g('Acquisition'),'Name')+(' (은빛 · 금빛 자루)' if 'Silver/Gold' in x else ' (금빛 자루)')])
    elif 'Eureka Orthos' in x: src.append(['o','딥 던전 「에우레카 오르토스」 · '+I.g(g('Acquisition'),'Name')+' (은빛 자루)'])
    elif "Pilgrim" in x: src.append(['o','딥 던전 「노르브란트 순례길」 · '+I.g(g('Acquisition'),'Name')+' (은빛 자루)'])
    elif 'Bunny' in x: src.append(['o','에우레카 파고스 · 피로스 · 히다토스 「행운토끼의 선물」'])
    elif 'Forked Tower' in x: src.append(['d',dut(1018)])
    elif t=='Event': src.append(['ev','기간 한정 이벤트 (골드 소서 · 2025년)'])
    else: bad('못_옮긴_자리',[k,t,x])
  ss=shopsrc(c2i[k],k)
  want=[y for y in SPECIAL if y[0]==k]
  if len([1 for y in ss if y[0] in('m','x')])!=len([y for y in want]): bad('교환_개수_다름',[k,C.g(k,'Name'),ss,want])
  for y in want:
    if y[1]=='m' and ['m',y[2]] not in ss: bad('MGP값_다름',[k,y,ss])
  src=ss+src
  cards.append([k,C.g(k,'Name').strip(),int(g('TripleTriadCardRarity')),num,int(g('TripleTriadCardType')),int(g('SaleValue')),no,c2i[k],a['patch'],src,int(g('AcquisitionType')),int(g('Acquisition')),int(g('Location'))])

# ---- 게임이 직접 알려 주는 「대표 얻는 곳」이 목록에 들어 있는지
n2e={}
for k,r in EB.R.items():
  for v in r[3:36]:
    if v in TT.R: n2e.setdefault(v,[]).append(k)
e2n={e:n for n,es in n2e.items() for e in es}
for c in cards:
  t,q,l,src=c[10],c[11],c[12],c[9]
  ks=[s[0] for s in src]
  ok={1:['q',65973] in src,2:['d',q] in src,3:['d',q] in src or ['d',l] in src,4:any(s[0]=='f' and q in s[1] for s in src),5:any(s[0]=='f' and q in s[1] for s in src),
      6:['n',int(e2n.get(str(q),0))] in src,7:['t',q] in src,8:['p',q] in src,9:'o' in ks,10:'m' in ks or 'x' in ks,11:['a',q] in src,12:'o' in ks,14:'d' in ks or 'x' in ks}.get(t)
  if not ok: bad('게임_대표얻는곳_없음',[c[0],c[1],t,q,l,src])
  if t in(2,3) and l and l!=q and ['d',l] not in src: bad('게임_둘째임무_없음',[c[0],c[1],l])
# ---- 셋째 자료(공개 위키 카드 표)와 얻는 곳 맞춰 보기
wc={}
w=open(DL+'wiki/Triple_Triad_Cards.html').read()
cl=lambda s:re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',html.unescape(s))).strip()
for tr in re.findall(r'<tr.*?</tr>',w,re.S):
  td=[cl(x) for x in re.findall(r'<td.*?</td>',tr,re.S)]
  if len(td)>12: wc[nrm(re.sub(r' Card$','',td[2]))]=td
third=collections.Counter()
for c in cards:
  t=wc.get(nrm(api[c[0]]['name']))
  if not t: bad('카드_셋째자료_없음',[c[0],c[1],api[c[0]]['name']]);continue
  if [t[6],t[9],t[8],t[7]]!=[('A' if x==10 else str(x)) for x in c[3]]and[t[6],t[7],t[8],t[9]]!=[('A' if x==10 else str(x)) for x in c[3]]: bad('카드숫자_셋째자료_다름',[c[1],c[3],t[6:10]])
  blob=nrm(t[12])
  for s in api[c[0]]['sources']:
    if s['related_type']=='Instance' or s['type']=='NPC':
      third['임무' if s['type']!='NPC' else 'NPC']+=1
      if nrm(s['text']) in blob: third[('임무' if s['type']!='NPC' else 'NPC')+' 같음']+=1
      else: bad('얻는곳_셋째자료에_없음',[c[1],s['text'],t[12][:120]])
# ---- 상대 NPC
wk={}
w=open(DL+'wiki/Triple_Triad_NPCs.html').read()
for tr in re.findall(r'<tr.*?</tr>',w,re.S):
  td=[clean(html.unescape(x)) for x in re.findall(r'<td.*?</td>',tr,re.S)]
  if len(td)>=7: wk[(nrm(td[0]))]=td
eER=en('ENpcResident')
XY=lambda s:[float(x) for x in re.findall(r'[XY]: ?([\d.]+)',s)]
npcs=[];tour=[]
eRU={int(k):v['en'] for k,v in js(DL+'tc/triple-triad-rules.json').items()}
rate=collections.Counter()
for k in sorted(TT.R,key=int):
  r=TT.R[k];g=lambda c:r[TT.ix[c]]
  if k not in n2e: continue
  es=n2e[k];e=es[0]
  p=None
  for x in es: p=p or pos(x)
  if k=='2293833': p=[y for y in (pos(x) for x in es) if y and abs(y[1]-7)<.2][0]   # 도마 도읍지가 다 지어진 뒤의 자리
  fx=[int(g(f'TripleTriadCard{{Fixed}}[{z}]')) for z in range(5)];va=[int(g(f'TripleTriadCard{{Variable}}[{z}]')) for z in range(5)]
  ru=[int(g(f'TripleTriadRule[{z}]')) for z in range(2)]
  rw=[i2c.get(g(f'Item{{PossibleReward}}[{z}]')) for z in range(4) if g(f'Item{{PossibleReward}}[{z}]')!='0']
  qs=[quest(g(f'PreviousQuest[{z}]')) for z in range(3) if g(f'PreviousQuest[{z}]')!='0']
  rec=[int(k),ER.g(e,'Singular'),*(p[:4] if p else ['',0,0,'']),p[4] if p else '',[x for x in ru if x],1 if g('UsesRegionalRules')=='True' else 0,int(g('Fee')),0,qs,int(g('PreviousQuestJoin')),[x for x in fx if x],[x for x in va if x],rw,'']
  a=apn.get(int(k))
  if not a: tour.append(rec);continue
  rec[-1]=a['patch']
  if sorted(a['rule_ids'])!=sorted(rec[7]): bad('NPC규칙_다름',[k,rec[1],rec[7],a['rule_ids']])
  if sorted(x['id'] for x in a['rewards'])!=sorted(rw): bad('NPC보상_다름',[k,rec[1],rw,[x['id'] for x in a['rewards']]])
  if (a['quest'] or {}).get('id') not in (qs or [None]): bad('NPC선행_다름',[k,rec[1],qs,a['quest']])
  if abs(float(a['location']['x'])-rec[3])>.11 or abs(float(a['location']['y'])-rec[4])>.11: bad('NPC자리_다름',[k,rec[1:5],a['location']])
  have={c[0] for c in cards if ['n',int(k)] in c[9]}
  if have!=set(rw): bad('카드쪽_NPC_다름',[k,rec[1],have,rw])
  t=[v for n,v in wk.items() if n==nrm(eER.g(e,'Singular'))or n==nrm(a['name'])]
  if not t: bad('NPC_셋째자료_없음',[k,rec[1],a['name']])
  else:
    t=t[0];rate['셋째자료 있음']+=1
    rec[10]=int(re.sub(r'\D','',t[4]) or 0)
    ru3={x.strip() for x in t[2].split(',') if x.strip() and x.strip()!='None'}
    if ru3!={eRU[x] for x in rec[7]}: bad('NPC규칙_셋째자료_다름',[k,rec[1],sorted(ru3),[eRU[x] for x in rec[7]]])
    if re.sub(r'\D','',t[3]) and int(re.sub(r'\D','',t[3]))!=rec[9]: bad('참가비_셋째자료_다름',[k,rec[1],t[3],rec[9]])
    xy=XY(t[1])
    if xy and (abs(xy[0]-rec[3])>.35 or abs(xy[1]-rec[4])>.35): bad('자리_셋째자료_다름',[k,rec[1:5],t[1]])
  npcs.append(rec)
# 돌아다니기: 지도마다 에테라이트 자리
MM=ko('MapMarker');AY=ko('Aetheryte');mid={r[MP.ix['Id']]:k for k,r in reversed(list(MP.R.items())) if r[MP.ix['Id']]}
mk=collections.defaultdict(list)
for k,r in MM.R.items(): mk[k.split('.')[0]].append(r)
ae={}
for m in sorted({n[5] for n in npcs if n[5]}):
  k=mid[m];sf=float(MP.g(k,'SizeFactor'));o=[]
  for r in mk[MP.g(k,'MapMarkerRange')]:
    ty=r[MM.ix['Data{Type}']];key=r[MM.ix['Data{Key}']]
    if ty not in('3','4'): continue
    nm=PN.g(AY.g(key,'PlaceName'),'Name') if ty=='3' else PN.g(key,'Name')
    f=lambda v:round(float(v)/2048*41/(sf/100)+1,1)
    if nm: o.append([nm,f(r[MM.ix['X']]),f(r[MM.ix['Y']]),1 if ty=='3' else 0])
  ae[m]=o
npcs.sort(key=lambda r:int(NR.g(r[0],'Order')))
# ---- 카드팩
packs=[]
for a in app:
  pid=PK[a['name']];pr=[x[2][0][1] for x in SH.get(pid,[]) if x[0]==1769545];ids=[x['id'] for x in a['cards']]
  n=int(re.search(r'총 (\d+)장',I.g(pid,'Description'))[1])
  if n!=len(ids): bad('팩_장수_다름',[a['name'],n,len(ids)])
  if set(ids)!={c[0] for c in cards if ['p',pid] in c[9]}: bad('팩_카드쪽_다름',a['name'])
  if pr and pr[0]!=a['cost']: bad('팩값_다름',[a['name'],pr,a['cost']])
  packs.append([pid,I.g(pid,'Name'),pr[0] if pr else 0,ids])
packs.sort(key=lambda p:(p[2] or 1e9,p[0]))
NM={api[k]['name'].lower():k for k in api}
tp=[]
for z,(comp,ec) in enumerate([('맨더빌','Lightning'),('니메이아','Cecil Harvey'),('오란','Firion'),('로웨나','Tidus')]):
  ids=[NM[x.lower()] for x in {'Lightning':['Lahabrea','Lightning','Nanamo Ul Namo','Ramuh','Ultima Weapon'],'Cecil Harvey':['Cecil Harvey','Lahabrea','Nanamo Ul Namo','Shiva','Ultima Weapon'],'Firion':['Firion','Lahabrea','Nanamo Ul Namo','Odin','Ultima Weapon'],'Tidus':['Lahabrea','Leviathan','Nanamo Ul Namo','Tidus','Ultima Weapon']}[ec]]
  tp.append([CO.g(z+1,'Name'),[17690+z*3+j for j in range(3)],[I.g(17690+z*3+j,'Name') for j in range(3)],ids])
# ---- 사이트 드랍 자료와 맞춰 보기
mp={m['id']:m for m in js(SITE+'tools/data/drops/map.json')};seen=0;agree=0;miss=[];extra=[]
c2=collections.defaultdict(set)
for c in cards:
  for s in c[9]:
    if s[0]=='d': c2[s[1]].add(c[0])
nofile=[]
for d in list(c2):
  f=[m for m in mp.values() if m.get('cfc')==d and os.path.exists(SITE+'data/drops/%s.json'%m['id'])]
  if not f: nofile.append(d);continue
  j=js(SITE+'data/drops/%s.json'%f[0]['id']);have=set()
  for i in j['it']:
    if i in i2c: have.add(i2c[i])
  seen+=1
  if have==c2[d]: agree+=1
  else: bad('드랍자료와_다름',[used['d'][str(d)][0],'우리만',[C.g(x,'Name') for x in c2[d]-have],'사이트만',[C.g(x,'Name') for x in have-c2[d]]])
allf=0
for m in mp.values():
  p=SITE+'data/drops/%s.json'%m['id']
  if os.path.exists(p):
    j=js(p);h={i2c[i] for i in j['it'] if i in i2c};allf+=1
    if h and m['cfc'] not in c2: bad('사이트에만_있는_임무',[m['name'],m['cfc'],[C.g(x,'Name') for x in h]])
# ---- 업적 보상
ach=[]
for k,r in AC.R.items():
  d=r[AC.ix['Description']]
  if ('트리플 트라이어드' in d or '공식 토너먼트' in d) and r[AC.ix['AchievementCategory']]=='18' and k!='1088':
    it=r[AC.ix['Item']];ti=r[AC.ix['Title']]
    ach.append([int(k),r[AC.ix['Name']],d,int(r[AC.ix['Points']]),i2c.get(it,0) if it!='0' else 0,int(ti)])
TI=None
try: TI=ko('Title')
except Exception: pass
for a in ach: a[5]=TI.g(a[5],'Masculine') if TI and a[5] else ''
Q2=quest(69617)
out={'v':1,'cards':[c[:10] for c in cards],'types':[TY.g(i,'Name') for i in range(5)],'ae':ae,'sf':{m:float(MP.g(mid[m],'SizeFactor'))/100 for m in ae},'rules':[[i,RU.g(i,'Name').strip(),RU.g(i,'Description')] for i in range(1,16)],
 'npcs':npcs,'tourNpcs':tour,'packs':packs,'tourPacks':tp,'ach':ach,'mount':{'id':254,'name':'마법 카드','icon':4213,'quest':69617,'need':'카드 No. 1 ~ No. 312'},'ref':used,'comp':[CO.g(i,'Name') for i in range(1,5)]}
S1=collections.Counter(s[0] for c in cards for s in c[9])
chk={'카드 수(한섭 표)':len(cards),'숫자 · 별 · 판매가가 두 자료에서 같은 카드':len(cards)-len(CHK.get('카드숫자_다름',[])),'상대 NPC(업적에 세는)':len(npcs),'공식 토너먼트 전용 상대':len(tour),'얻는 길 종류별 개수':S1,'얻는 곳이 하나도 없는 카드':[c[1] for c in cards if not c[9]],
 '드랍 자료와 맞춰 본 임무':seen,'그중 카드가 똑같은 임무':agree,'사이트에 드랍 자료가 없는 임무':[used['d'][str(d)][0] for d in nofile],'셋째 자료와 맞춰 본 얻는 곳':third,'셋째 자료와 맞춰 본 NPC':rate['셋째자료 있음'],'어긋남':CHK}
here=sys.argv[2]
json.dump(out,open(here+'/triad.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(chk,open(here+'/check.json','w'),ensure_ascii=False,indent=1)
if __name__=='__main__':
  for k,v in chk.items():
    if k!='어긋남': print(k,v)
  for k,v in CHK.items(): print('##',k,len(v),*v[:14],sep='\n   ')
  print(tour,tp,ach[-8:],used['q'][str(Q2)],sep='\n')
