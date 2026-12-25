#!/usr/bin/env python3
"""우호부족 단계별 상점템 · 룩템 사진 자료 → data/tribe/steps.json · data/tribe/look.json (부족을 열 때만 받음)

  python3 -I tools/tribe-steps-build.py      (data/tribe/tribe.json 을 새로 만든 뒤에 돌림)

  steps.json
    R {단계: 이름} (신생 부족)  ·  RA {단계: 이름} (창천부터 · 8 = 맹약, 9 = 맹우: 외전 퀘스트를 끝낸 뒤)
    C {화폐 번호: [이름, 아이콘]} (1 = 길)   ·  I {템 번호: [이름, 아이콘, 종류, 분류]} (종류 글자는 tribe.js 머리말과 같음)
    T {부족 id: {st 첫 퀘스트를 끝냈을 때의 단계, all [이 부족이 거치는 단계 …], s [[단계, [템 줄 …]] …], x [단계를 확인 못 한 템 줄 …]?}}
      템 줄 = [템 번호, 근거, [[개수, [[화폐 번호, 값] …]] …](사는 방법이 여럿이면 여러 줄), 따로 끝내야 하는 퀘스트 이름?]
      근거: 1 게임 데이터에 단계 퀘스트가 적힘 · 2 게임 데이터 칸은 비었고 공개 자료의 상인 문서에 단계가 적힘(tools/data/tribe/rank-ref.json · {부족: {템: [길 단계, 화폐 단계]}} · 0 = 조건 없음 · -1 = 안 봄)
            3 게임 데이터 · 공개 자료 모두 조건이 없음 = 상인이 열리는 첫 퀘스트 단계부터
    A [{need [[부족 id, 필요한 단계] …], msq 먼저 끝낼 메인 퀘스트?}] 외전(맹우) 퀘스트를 받는 조건 (순서는 tribe.json 의 A 와 같음)
      홍련 · 효월 · 황금 = 게임 데이터의 선행 퀘스트 칸 · 신생 · 창천 = 그 칸이 비어 있어 공개 자료의 안내(모든 부족의 우호도 퀘스트를 끝냄)대로
  look.json {템 번호: 사진 번호} → assets/tribe/look/<사진 번호>.webp  (겉모습이 같은 템은 한 장을 같이 씀)
  look.json 의 c {템 번호: 도감 작은 아이콘} (맹우 퀘스트 줄) · a [템 번호] = 바탕 없는 도감 그림 a<번호>.webp 가 있는 것 (목록 칸에는 이것, 크게 볼 때는 사진)
      0 = 룩템(장비 · 탈것 · 꼬마 친구 · 패션 소품)인데 외형 그림을 못 구한 것
"""
import collections, json, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
jl = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf8'))
D, REF, PICS = jl('data/tribe/tribe.json'), jl('tools/data/tribe/rank-ref.json'), jl('tools/data/tribe/pics.json'); PIC = PICS['it']
I, Q, U = D['I'], D['Q'], D['U']
cur = {1: [D['G']['n'], D['G']['ic']]}; items, look, T, stat = {}, {}, {}, collections.Counter()
for t in D['T']:
    st = min(q['to'] for q in t['st']); ref = REF.get(str(t['id']), {}); by, no = {}, {}
    if t.get('cur'): cur[t['cur']['id']] = [t['cur']['n'], t['cur']['ic']]
    # 신생 부족은 8 = 맹우 하나 · 창천부터 외전이 있는 부족은 8 = 맹약, 9 = 맹우
    end = [9] if t['x'] > 0 and t.get('al') is not None else []
    steps = [r for r in range(st, t['mr'] + 1)] + ([8] if t['mr'] < 8 else []) + end
    for r in t['rw']:
        i = str(r['i']); need = None; rk = r.get('rk'); al = r.get('al') is not None
        if al: rk, b = (8 if t['x'] == 0 else 9), 1
        elif rk: b = 1
        else:
            w = ref.get(i, [-1, -1])[0 if r.get('g') else 1]
            if w > 0: rk, b = w, 2
            elif w == 0: rk, b = st, 3
            else: rk, b = None, 0
            if r.get('gq'): need = Q[str(r['gq'])]
        c = [[1 if r.get('g') else t['cur']['id'], r['c']]] if r.get('c') else []
        for o, n in r.get('oc', []): cur[o] = I[str(o)][:2]; c.append([o, n])
        a = I[i]; items[i] = [a[0], a[1], a[2], U[a[3]] if a[3] >= 0 else '']
        g = by.setdefault(rk, {}) if rk else no
        if i in g: g[i][2].append([r.get('q', 1), c]); g[i][1] = min(g[i][1], b)
        else: g[i] = [int(i), b, [[r.get('q', 1), c]]] + ([need] if need else [])
        stat[b] += 1
        if a[2] in ('e', 'm', 'p', 'fa'):
            look[i] = PIC.get(i, 0)
    assert set(by) <= set(steps), (t['s'], set(by) - set(steps))
    T[t['id']] = {'st': st, 'all': steps, 's': [[k, list(by[k].values())] for k in sorted(by)]}
    if no: T[t['id']]['x'] = list(no.values())
# 창천 · 홍련 외전에 필요한 메인 퀘스트: 한섭 게임 데이터 퀘스트 번호로 맞춘 이름
MSQ = {67918: '창천의 이슈가르드', 68697: '홍련의 해방자'}  # 67205 · 68089
mr = {t['id']: t['mr'] for t in D['T']}
A = [{'need': [[i, next((n['rk'] for n in a.get('need', []) if n['t'] == i), mr[i])] for i in a['tr']], **({'msq': MSQ[a['q'][0]['id']]} if a['q'][0]['id'] in MSQ else {})} for a in D['A']]
R = {r['id']: r['n'] for r in D['R']}; RA = {**{r['id']: r['a'] for r in D['R']}, 9: D['R'][7]['n']}
pet = {str(x[4][0]): x[2] for g in ('minion', 'mount') for x in jl(f'data/coll/{g}.json')['E'] if x[4]}
for i, p in look.items(): assert not p or os.path.exists(os.path.join(ROOT, f'assets/tribe/look/{p}.webp')), (i, p)
for f, o in (('steps', {'v': 1, 'R': R, 'RA': RA, 'C': cur, 'I': items, 'T': T, 'A': A}), ('look', {'v': 1, 'it': look, 'a': PICS['art'], 'c': {i: pet[i] for i in look if i in pet}})):
    p = os.path.join(ROOT, f'data/tribe/{f}.json'); open(p, 'w', encoding='utf8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':'))); print(f, os.path.getsize(p), 'B')
print('교환 줄', sum(stat.values()), '근거', dict(sorted(stat.items())), '· 룩템', len(look), '사진 있음', sum(1 for v in look.values() if v))
for t in D['T']: print(t['s'], 'x' if 'x' in T[t['id']] else '', [(k, len(v)) for k, v in T[t['id']]['s']], [items[str(z[0])][0] for z in T[t['id']].get('x', [])])
