# 고대무기 재료 중 장터(거래소)에서 사고팔 수 있는 것 — data/quest/relic.json 의 "mb" (재료 번호 목록)
#   게임 데이터 Item 시트에서 ItemSearchCategory 가 0 이 아니고 IsUntradable 이 False 인 재료만 넣음
#   한국어판 · 영어판 Item.csv 둘 다 같은 답일 때만 넣음 (번호가 Item 시트에 없는 것 = 이벤트 아이템 → 장터 없음)
# 사용: python3 -I tools/relic/market.py <ko Item.csv> <en Item.csv>
#   ko: https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Item.csv
#   en: https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Item.csv
import csv, json, os, sys

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
DST = os.path.join(R, 'data', 'quest', 'relic.json')


def load(p):
    hdr, rows = None, {}
    with open(p, encoding='utf-8-sig', newline='') as f:
        for row in csv.reader(f):
            if not row:
                continue
            if row[0].isdigit():
                rows[int(row[0])] = row
            elif hdr is None and 'Name' in row and 'IsUntradable' in row:
                hdr = row
    return hdr, rows


def market(p, ids):
    hdr, rows = load(p)
    isc, un = hdr.index('ItemSearchCategory'), hdr.index('IsUntradable')
    return {i for i in ids if i in rows and int(rows[i][isc] or 0) > 0 and rows[i][un] == 'False'}


def main():
    ko, en = sys.argv[1], sys.argv[2]
    D = json.load(open(DST, encoding='utf-8'))
    ids = {m['id'] for s in D['series'] for st in s['stages'] for m in st.get('mats') or []}
    a, b = market(ko, ids), market(en, ids)
    if a != b:
        print('한국어판 · 영어판이 다른 재료:', sorted(a ^ b))
    D['mb'] = sorted(a & b)
    with open(DST, 'w', encoding='utf-8') as f:
        f.write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))
    print(f'재료 {len(ids)}개 중 장터 {len(D["mb"])}개 →', DST)


if __name__ == '__main__':
    main()
