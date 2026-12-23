#!/usr/bin/env python3
"""채집 · 제작 직업 퀘스트 납품물 자료 만들기 → jobquest.json + 검산 check.json
사용: python3 -I build.py <한글 표 폴더> <추가 한글 표 폴더> <영문 표 폴더(Quest·Item)> <퀘스트 글 폴더(ko)> <대조용 표 폴더(html)> <사이트 data 폴더> <출력 폴더>
원본(모두 공개 게임 표): Quest(영문 시트에서 스크립트 칸 — 한글 Quest 시트는 뒤쪽 칸 이름이 밀려 있음) · 퀘스트 글(한글 quest/*) · Level · Map · PlaceName · ENpcResident
  Recipe · RecipeLevelTable · SecretRecipeBook · GilShopItem · ENpcBase · TopicSelect · PreHandler · HugeCraftworksNpc · SharlayanCraftWorksSupply · BankaCraftWorksSupply · CollectablesRefine
요구 물건 = QuestParams 의 RITEM0~3 (스크립트가 실제로 검사하는 물건). 개수 · HQ · 마테리아 = 한글 퀘스트 글에서 읽고, 공개 위키 표와 대조.
"""
import csv,json,re,sys,os,glob,html
KO,KO2,EN,TX,WK,SITE,OUT=sys.argv[1:8]
def rows(p): return list(csv.reader(open(p,encoding='utf-8-sig')))
def ko(n):
    p=os.path.join(KO,n+'.csv')
    if not os.path.exists(p): p=os.path.join(KO2,n+'.csv')
    return {x[0]:x for x in rows(p)[3:] if x}
def en(n,d=EN):
    r=rows(os.path.join(d,n+'.csv')); return {x[0]:dict(zip(r[0],x)) for x in r[1:] if x and x[0].isdigit()}
Q=en('Quest'); EI=en('Item'); kQ=ko('Quest'); kI=ko('Item'); kL=ko('Level'); kM=ko('Map'); kP=ko('PlaceName'); kN=ko('ENpcResident'); kG=ko('JournalGenre')
RL=ko('RecipeLevelTable'); BK=ko('SecretRecipeBook')
rj=lambda p:json.load(open(os.path.join(SITE,p),encoding='utf-8'))
CI=rj('craft/items.json'); LG=rj('gather/log.json'); FI=rj('gather/fish.json'); BQ=rj('bq/bq.json')
mi=rj('../market-icons.json'); MK=set(); a=0
for d in mi[0]: a+=d; MK.add(a)
iname=lambda i:kI[str(i)][10]
CR=set(int(k) for k,r in kI.items() if r[16]=='59')
# 자리
ZL=[];ZI={}
def zone(m):
    if m in ZI: return ZI[m]
    r=kM[m]; ZL.append([kP[r[12]][1],kP[r[11]][1],r[7],int(r[8]) or 100]); ZI[m]=len(ZL)-1; return ZI[m]
def crd(v,sf,o): s=sf/100; return round((41/s*((v+o)*s+1024)/2048+1)*10)/10
def loc(l):
    L=kL.get(str(l)); 
    if not L or L[8] not in kM: return None
    m=kM[L[8]]; sf=int(m[8]) or 100
    return dict(npc=L[7] if L[6]=='8' else None,p=[zone(L[8]),crd(float(L[1]),sf,int(m[9])),crd(float(L[3]),sf,int(m[10]))])
nname=lambda i:kN[str(i)][1] if str(i) in kN else ''
# 글
def clr(t):
    t=re.sub(r'<Sheet(?:[A-Za-z]*)\((Item|ItemHQ|ItemMP),[\s　]*(\d+)[^)]*\)/>',lambda m:'{%s%s}'%({'Item':'','ItemHQ':'H','ItemMP':'M'}[m[1]],m[2]),t)
    t=re.sub(r'<(\d\d)>[0-9A-F]*</\1>','',t); return re.sub(r'\s+',' ',re.sub(r'<[^>]*>',' ',t)).strip()
def text(q):
    o={}
    for r in rows(os.path.join(TX,Q[q]['Id']+'.csv')):
        if len(r)>2 and r[1].startswith('TEXT_') and r[1].count('_')>2 and r[2]: o[r[1].split('_',3)[3]]=(clr(r[2]),r[2])
    return o
KN={'하나':1,'한':1,'두':2,'세':3}
def par(q):
    d=Q[q]; return [(d['QuestParams[%d].ScriptInstruction'%k],int(d['QuestParams[%d].ScriptArg'%k])) for k in range(60) if d.get('QuestParams[%d].ScriptInstruction'%k)]
# 위키 표
def wiki():
    q={};hand={};cl=lambda x:re.sub(r'[ \t]+',' ',html.unescape(re.sub(r'<[^>]+>','',re.sub(r'<br[^>]*>|</p>|</li>|</div>','\n',x)))).strip()
    for f in sorted(glob.glob(WK+'/*_Quests.html')+glob.glob(WK+'/*_Deliveries.html')):
        t=open(f,encoding='utf-8').read(); t=re.sub(r'<span title="High Quality">.*?</span></span>',' [HQ]',t,flags=re.S)
        for tb in re.findall(r'<table[\s\S]*?</table>',t):
            rr=re.findall(r'<tr[^>]*>([\s\S]*?)</tr>',tb)
            if not rr: continue
            hd=[cl(c) for c in re.findall(r'<th[^>]*>([\s\S]*?)</th>',rr[0]+'</th>')]
            for r in rr[1:]:
                c=[cl(x) for x in re.findall(r'<t[dh][^>]*>([\s\S]*?)(?=</t[dh]>|<td|$)',r)]
                if hd and hd[0]=='Quest' and len(c)>=4: q[c[0]]=c[3]
                elif len(hd)>1 and 'Hand-in' in hd[1] and len(c)>1: hand.setdefault(os.path.basename(f).split('_')[0],{})[c[0]]=c[1]
    return q,hand
WQ,WH=wiki()
# 직업 줄
CJ={8:'목수',9:'대장장이',10:'갑주제작사',11:'보석공예가',12:'가죽공예가',13:'재봉사',14:'연금술사',15:'요리사',16:'광부',17:'원예가',18:'어부'}
GJ={165+i:[8+i] for i in range(11)}
for b in (199,205,211): GJ.update({b:[9,10,11],b+1:[8,12,13],b+2:[14,15],b+3:[16,17],b+4:[18]})
for g in (204,210,216): GJ[g]=list(range(8,19))
GENAME={165+i:n for i,n in enumerate('Carpenter Blacksmith Armorer Goldsmith Leatherworker Weaver Alchemist Culinarian Miner Botanist Fisher'.split())}
CRY=set()
chk=dict(quests=0,needs=0,qty_text=0,qty_wiki=0,qty_mismatch=[],hq_wiki_same=0,hq_mismatch=[],wiki_missing=[],bq_same=0,bq_diff=[],not_in_bq=[],npc_mismatch=[],no_to=[])
OQ=[];bqm={x[0]:x for x in BQ['Q']}
quests=[q for q in Q if int(Q[q]['JournalGenre']) in GJ]
WANT=set();GIVEN=set()
RC={}
for r in rows(os.path.join(KO,'Recipe.csv'))[3:]:
    if int(r[5])>0 and 0<=int(r[2])<8: RC.setdefault(int(r[5]),[]).append(r)
COL={}
cr=en('CollectablesRefine',os.path.join(KO2,'../en'))
sh=ko('SharlayanCraftWorksSupply'); bk=ko('BankaCraftWorksSupply')
for r in sh.values():
    for k in range(4):
        if int(r[5+k]): COL[int(r[5+k])]=[int(r[9+k]),int(r[13+k])]
for r in bk.values():
    for k in range(4):
        if int(r[5+k]): c=cr[r[9+k]]; COL[int(r[5+k])]=[int(c['CollectabilityLow']),int(c['CollectabilityMid'])]
def wq(name,item):
    t=WQ.get(name); 
    if t is None: return None
    for ln in t.split('\n'):
        m=re.match(r'\s*(\d+)\s+(.+?)\s*(\[HQ\])?\s*$',ln)
        if m and m[2].strip().lower()==EI[str(item)]['Name'].lower(): return int(m[1])
    return None
MONS=re.compile(r"'?주요 퀘스트[:： ]*([^']+)' ?(?:중)? ?'([^']+)'")
for q in sorted(quests,key=lambda q:(int(Q[q]['JournalGenre']),int(Q[q]['ClassJobLevel[0]']),int(Q[q]['SortKey']),int(q))):
    d=Q[q]; g=int(d['JournalGenre']); T=text(q); P=par(q); en_n=re.sub(r'[\ue000-\uf8ff]','',d['Name']).strip()
    chk['quests']+=1
    if en_n not in WQ: chk['wiki_missing'].append([int(q),kQ[q][1]])
    st=loc(d['IssuerLocation']); giver=nname(d['IssuerStart'])
    it=[b for a_,b in P if a_.startswith('RITEM')]
    giv=[]
    for x in list(it):
        for y in it:
            if y!=x and any(str(x)==r[7+2*k] for r in RC.get(y,[]) for k in range(8)) and x not in MK and x not in RC: giv.append(x)
    giv=list(dict.fromkeys(giv))
    need=[x for x in it if x not in giv]
    # 소장품 납품 (효월 · 황금)
    for k,(c,_) in T.items():
        if k.startswith('TODO'):
            for m in re.finditer(r'\{M(\d+)\}',c):
                if int(m[1]) not in need: need.append(int(m[1]))
    todo=[]
    for k in range(24):
        if d.get('TodoParams[%d].ToDoCompleteSeq'%k,'0')!='0': todo.append([d.get('TodoParams[%d].ToDoLocation[%d]'%(k,j),'0') for j in range(8)])
    N=[]
    seqs=[c for k,(c,_) in T.items() if k.startswith(('SEQ','TODO'))]; allc=[c for c,_ in T.values()]
    mats=[]
    for c in seqs:
        if '장착' in c:
            for m in re.finditer(r'\{(\d+)\}',c):
                if kI[m[1]][16]=='58' and int(m[1]) not in mats: mats.append(int(m[1]))
    anymat=any(re.search(r"마테리아'?[를가]? ?'?(?:를 )?장착",c) and '{' in c for k,(c,_) in T.items() if k.startswith('TODO'))
    for x in need:
        chk['needs']+=1
        qt=set(); hq=0
        for c in allc:
            for m in re.finditer(r'\{([HM]?)%d\}'%x,c):
                if m[1]=='H': hq=1
                t=c[m.end():]
                # 바로 뒤가 다른 물건이면 마지막 물건 뒤의 「1개씩」을 같이 씀
                t2=re.sub(r"^(?:['’\s,와과]|그리고|\{H?\d+\})*",'',t)
                for z in (t,t2):
                    w=re.match(r"^['’\s]*(?:을|를|은|는|이|가|도)?\s*(?:각각 |딱 )?(\d+|하나|한|두|세)\s*(개|벌|장|자루|상자|마리|통|다발|병|권|봉지|인분|접시|만들)",z)
                    if w: qt.add(int(w[1]) if w[1].isdigit() else KN[w[1]])
        w=wq(en_n,x)
        # 자루/상자처럼 글에 「1개」가 따로 나오는 대사가 섞이면 SEQ 글을 우선
        n=max(qt) if qt else (w or 1)
        if qt: chk['qty_text']+=1
        if w is not None:
            chk['qty_wiki']+=1
            if w!=n: chk['qty_mismatch'].append([int(q),kQ[q][1],iname(x),n,w])
        # 누구에게
        to=None
        td=[(int(k[5:]),c) for k,(c,_) in T.items() if re.match(r'TODO_\d+$',k)]
        cand=[(k,c) for k,c in td if re.search(r'납품|전달|가져가|보이기|보여주',c) and (('%d}'%x) in c or '의뢰물' in c)]
        if cand:
            k,c=cand[-1]; 
            if k<len(todo):
                for l in todo[k]:
                    L=loc(l)
                    if L and L['npc'] and nname(L['npc']) and nname(L['npc']) in c: to=[nname(L['npc'])]+L['p']
        if not to:
            cand=cand or [(k,c) for k,c in td if '납품' in c]
            for k,c in reversed(cand):
                for l in (todo[k] if k<len(todo) else []):
                    L=loc(l)
                    if L and L['npc'] and nname(L['npc']) and not to: to=[nname(L['npc'])]+L['p']
            for k,c in ([] if to else reversed(cand)):
                m=re.search(r"([가-힣 ]+?)에게",c)
                nm=nname(d['TargetEnd'])
                if nm and nm in c:
                    if nm==giver and st: to=[giver]+st['p']
        if not to: chk['no_to'].append([int(q),kQ[q][1],[c for _,c in cand][-1:]])
        row={'i':x,'n':n}
        if hq: row['hq']=1
        if x in COL: row['c']=COL[x]
        if x in COL and w is None: pass
        if mats and len(need) and (x==need[-1]): row['m']=mats
        elif anymat: row['m']=[0]
        g0=[y for y in giv if any(str(y)==r[7+2*k] for r in RC.get(x,[]) for k in range(8))]
        if g0: row['g']=g0[0]; GIVEN.add(g0[0])
        if to: row['to']=to
        N.append(row); WANT.add(x)
        # HQ 대조 (대장장이~요리사 납품표)
        h=WH.get(GENAME.get(g,''),{}).get(d['ClassJobLevel[0]'])
        if h:
            for part in re.split(r',(?! *\d* ?\))|\n',h):
                if EI[str(x)]['Name'].lower() in part.lower():
                    if ('[HQ]' in part)==bool(hq): chk['hq_wiki_same']+=1
                    else: chk['hq_mismatch'].append([int(q),kQ[q][1],iname(x),'글 HQ' if hq else '글 NQ',part.strip()])
                    break
    msq=None
    for k,(c,_) in T.items():
        if k.startswith('SYSTEM') and '완료해야' in c and not c.startswith('다음'):
            m=re.search(r"'([^']+)'[을를]? ?완료해야",c)
            if m: msq=m[1]
    prev=[int(d['PreviousQuest[%d]'%k]) for k in range(3) if d.get('PreviousQuest[%d]'%k,'0')!='0']
    row={'id':int(q),'t':kQ[q][1],'g':g,'lv':int(d['ClassJobLevel[0]']),'x':int(d['Expansion']),'npc':giver,'p':st['p'] if st else None,'prev':prev}
    if msq: row['msq']=msq
    if N: row['need']=N
    if int(row['id'])==67971: row['need'][0]['ck']=1 # 게임 글 2벌 · 공개 위키 1벌 → 확인 필요
    OQ.append(row)
    b=bqm.get(int(q))
    if b:
        z=BQ['Z'][b[8]][0] if b[8]>=0 else ''
        if st and b[1]==row['t'] and b[7]==giver and z==ZL[st['p'][0]][0] and abs(b[9]-st['p'][1])<.11 and abs(b[10]-st['p'][2])<.11: chk['bq_same']+=1
        else: chk['bq_diff'].append([int(q),b[1],b[7],z,b[9],b[10],row])
    else: chk['not_in_bq'].append([int(q),row['t'],row['g'],d['EventIconType']])
# 칠흑 납품 단계 (퀘스트 사이에 하는 6회 납품)
HC=en('HugeCraftworksNpc',os.path.join(KO2,'../en')); HR=ko('HugeCraftworksRank'); DV=[]
for k,h in sorted(HC.items()):
    g=199+int(k)
    qs=[r for r in OQ if r['g']==g]
    for j in range(6):
        x=int(h['HugeCraftworksTurnInParam[%d].RequestedItem'%j]); 
        if not x: continue
        lv=int(HR[str(j)][1]); b=int(h['HugeCraftworksTurnInParam[%d].RequestedQuantity'%j])
        DV.append({'g':g,'lv':lv,'i':x,'n':6*b,'b':b,'after':[r['id'] for r in qs if r['lv']<=(70 if lv<78 else 75)][-1],'npc':nname(h['EventNpc'])}); WANT.add(x)
        t=[l for f in ['Crystarium_Deliveries'] for l in [open(WK+'/'+f+'.html',encoding='utf-8').read()]][0]
        m=re.search(re.escape(EI[str(x)]['Name'])+r'</a>[\s\S]{0,400}?<td[^>]*>\s*(\d+)\s*</td>',t)
        DV[-1]['w']=int(m[1]) if m else None
chk['delivery_wiki']=[[iname(r['i']),r['n'],r.pop('w')] for r in DV]
# 물건 정보
GS={}
gshop=ko('GilShop')
for r in rows(os.path.join(KO,'GilShopItem.csv'))[3:]:
    if r and int(r[1] or 0): GS.setdefault(int(r[1]),[]).append((r[0].split('.')[0],any(int(v or 0) for v in r[5:8])))
# 상점 → NPC → 자리 (도시만 · 조건 없는 곳)
reach={k:{k} for k in gshop}
ph=ko('PreHandler');ts=ko('TopicSelect')
for _ in range(3):
    for k,r in ph.items():
        if r[3] in reach: reach.setdefault(k,set()).update(reach[r[3]])
    for k,r in ts.items():
        for s in r[5:15]:
            if s in reach: reach.setdefault(k,set()).update(reach[s])
S2N={}
for k,r in ko('ENpcBase').items():
    for v in r[3:35]:
        for s in reach.get(v,()): S2N.setdefault(s,set()).add(k)
N2L={}
for k,r in kL.items():
    if r[6]=='8': N2L.setdefault(r[7],[]).append(k)
kT=ko('TerritoryType'); CITY={'128','129','130','131','132','133'}
USE={'0':1,'21':1,'13':2,'1':3}
tuse=rows(os.path.join(KO,'TerritoryType.csv')); ui=tuse[1].index('TerritoryIntendedUse')
def vend(i):
    o=[]
    for s,req in GS.get(i,[]):
        if req: continue
        for n in S2N.get(s,()):
            if kN.get(n) and '기간 한정' in kN[n][9]: continue
            for l in N2L.get(n,()):
                L=kL[l]; tier=0 if L[10] in CITY else USE.get(kT[L[10]][ui],9)
                if tier==9: continue
                if '족 만물상' in nname(n): tier=5  # 우호부족 상점(우호도 필요)은 다른 곳이 없을 때만
                q=loc(l)
                if q and nname(n): o.append((tier,ZL[q['p'][0]][0],nname(n),q['p'],L[10]))
    seen=set();res=[];res_t=0
    for t,z,n,p,_ in sorted(o,key=lambda v:(v[0],v[1],v[2])):
        if t and res and t!=res_t: break
        res_t=t
        if z in seen: continue
        seen.add(z);res.append([n]+p)
    return res[:3]
lgi={}
for r in LG['items']: lgi.setdefault(r[1],[]).append(r)
fi={f['id']:f for f in FI['fish']}
ITM={};EX={}
used=set()
def info(i,top):
    r=kI[str(i)]; o={'t':r[10],'ic':int(r[11])}
    if i in MK: o['mk']=1
    if i in GS:
        v=vend(i)
        if v:
            o['s']=int(r[26]); o['v']=v
            if '족 만물상' in v[0][0] and str(i) in CI['V']['I']: # 제작수첩 구매처에 도시 상인이 있으면 그것을 먼저
                VV=CI['V']; zn={z[0]:k for k,z in enumerate(ZL)}
                w=[[VV['N'][q[0]],zn[VV['Z'][q[1]]],q[2],q[3]] for q in (VV['P'][k] for k in VV['I'][str(i)][1:]) if len(q)>3 and '족 만물상' not in VV['N'][q[0]] and VV['Z'][q[1]] in zn]
                if w: o['v']=v=(w+v)[:3]
            if '족 만물상' in v[0][0]: o['tb']=1 # 우호부족 상점뿐: 우호도 필요
    if i in lgi: o['ga']=1
    if i in fi: o['fi']=1
    return o
KIND={'n':'','h':'숨은 품목','u':'미지','l':'전설','e':'환상'}
for i in sorted(WANT):
    o=info(i,1)
    rc=[]
    for r in RC.get(i,[]):
        lt=RL[r[3]]; ing=[]
        for k in range(8):
            if int(r[7+2*k])>0 and int(r[8+2*k])>0: ing+=[int(r[7+2*k]),int(r[8+2*k])]
        x=[int(r[2])+8,int(r[0]),int(lt[1]),int(lt[2]),int(r[6])]
        if int(r[35]): x.append(BK[r[35]][2])
        rc.append((x,ing))
    if rc:
        o['r']=[x for x,_ in rc]; o['ing']=rc[0][1]
        assert all(sorted(zip(y[::2],y[1::2]))[2:] is not None for _,y in rc)
        same=all([v for v in zip(y[::2],y[1::2]) if v[0] not in CR]==[v for v in zip(rc[0][1][::2],rc[0][1][1::2]) if v[0] not in CR] for _,y in rc)
        if len(rc)>1: # 직업마다 크리스탈만 다름: 직업 → [크리스탈, 개수…]
            o['cx']={x[0]:[z for v in zip(y[::2],y[1::2]) if v[0] in CR for z in v] for x,y in rc}
        if not same: chk.setdefault('recipe_diff',[]).append([i,o['t'],[y for _,y in rc]])
    if i in lgi:
        L=[]
        for r in lgi[i]:
            for n in r[9][:3]:
                nd=LG['nodes'][str(n)]; L.append([16 if r[8]<=1 else 17,n,LG['zones'][str(nd[0])]['ko'],nd[1],nd[2],nd[6],KIND.get(nd[5],nd[5]),r[4]])
        o['at']=L
    if i in fi:
        L=[]
        for s in fi[i]['s'][:3]:
            sp=FI['spots'][str(s['s'])]; b=[FI['items'].get(str(x),['?'])[0] for x in (s['b'][0] if s.get('b') else [])]
            L.append([18,s['s'],FI['zones'][str(sp['z'])]['ko'],sp['x'],sp['y'],sp['ko'],b,s.get('t'),[FI['w'][str(w)][0] for w in s.get('w',[])] if s.get('w') else None])
        o['fa']=L
    ITM[i]=o
# 퀘스트 동안만 나오는 채집물 (GatheringItem → GatheringPointBase → 채집 도우미의 채집터)
gi={}
for k,r in ko('GatheringItem').items(): gi.setdefault(int(r[1] or 0),[]).append(k)
gp={}
for k,r in ko('GatheringPointBase').items():
    for v in r[3:11]: gp.setdefault(v,[]).append((k,int(r[1])))
for i,o in ITM.items():
    if o.get('r') or o.get('at') or o.get('fa'): continue
    L=[]
    for k in gi.get(i,[]):
        for n,t in gp.get(k,[]):
            nd=LG['nodes'].get(n)
            if nd: L.append([16 if t<=1 else 17,int(n),LG['zones'][str(nd[0])]['ko'],nd[1],nd[2],nd[6],KIND.get(nd[5],nd[5]),nd[3]])
    if L: o['at']=L; o['qo']=1
# 표에 없는 낚시 3종: 자리 = 공개 낚시 자료, 지명 · 미끼 이름 = 한글 표 번호
B=lambda e:next(iname(k) for k,v in EI.items() if v['Name']==e)
PN=lambda n:kP[str(n)][1]
ITM[17951].update(fa=[[18,481,PN(2410),11.8,37.4,PN(3629),['작살'],None,None]],qo=1,pre=[[20228,7]])
ITM[43915].update(fa=[[18,0,PN(4507),26.5,39.0,'쓴물 세노테',[B('Honeybee'),B('Popper Lure'),B('Versatile Lure')],None,None]],qo=1)
ITM[43916].update(fa=[[18,0,PN(4509),8.0,34.0,'수몰된 구시가지',[B('Popper Lure'),B('Versatile Lure')],None,None]],qo=1)
for i in (17949,17950,17952,26750,26751,35849,35850): ITM[i]['qo']=1
for i in GIVEN: ITM[i]=dict(info(i,0),gv=1)
for r in OQ:
    for n in r.get('need',[]):
        for m in n.get('m',[]):
            if m and m not in ITM: ITM[m]=dict(info(m,0),mt=1)
# 재료 — 사이트 제작수첩 자료(items.json)에 있으면 거기 것을 씀. 없는 것만 싣는다
def walk(i):
    if i in used or i in CR: return
    used.add(i)
    S=CI['S'].get(str(i))
    if S and i in CI and 0: pass
    if S:
        for k in range(4,len(S),2): walk(S[k])
for i,o in ITM.items():
    for k in range(0,len(o.get('ing',[])),2): walk(o['ing'][k])
miss=[i for i in used if str(i) not in CI['I'] and i not in ITM]
for i in miss:
    ITM[i]=dict(info(i,0)); 
    if i in RC: ITM[i]['sub']=1
chk['ingredients_total']=len(used); chk['ingredients_not_in_site']=[[i,iname(i),ITM[i]] for i in miss]
chk['no_source']=[[i,o['t']] for i,o in ITM.items() if i in WANT and not(o.get('r') or o.get('at') or o.get('fa'))]
chk['in_deliveries']=len(DV)
G=[[g,kG[str(g)][4],GJ[g]] for g in sorted(GJ)]
out={'v':1,'J':CJ,'G':G,'Z':ZL,'Q':OQ,'D':DV,'I':ITM}
os.makedirs(OUT,exist_ok=True)
json.dump(out,open(OUT+'/jobquest.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
json.dump(chk,open(OUT+'/check.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print({k:(v if not isinstance(v,list) else len(v)) for k,v in chk.items()}); print('items',len(ITM),'size',os.path.getsize(OUT+'/jobquest.json'))
