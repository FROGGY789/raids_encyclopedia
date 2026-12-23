import csv,json,collections,re,os
csv.field_size_limit(10**9)
import sys
DL=os.path.join(sys.argv[1],'')   # 받은 원본 폴더 (ko/ en/ fftt/ wiki/ tc/ · 커밋하지 않음)
class T:
  def __init__(s,p):
    r=list(csv.reader(open(p,encoding='utf-8-sig',newline='')))
    # KO: 1줄 번호 · 2줄 열 이름 · 3줄 형식 / EN: 1줄 열 이름
    ko=r[0][0]=='key'
    s.h=r[1] if ko else r[0]; s.R={x[0]:x for x in (r[3:] if ko else r[1:])}
    s.ix={h:i for i,h in reversed(list(enumerate(s.h)))}
  def g(s,k,c):
    r=s.R.get(str(k)); return r[s.ix[c]] if r else ''
def ko(t): return T(DL+'ko/'+t+'.csv')
def en(t): return T(DL+'en/'+t+'.csv')
def js(p): return json.load(open(p,encoding='utf-8'))
