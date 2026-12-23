/* lessons.js — 연습판의 규칙 문제를 진짜 카드로 짜고, 답이 「딱 한 곳」인지 판정기로 확인 → lessons.json   (node tools/card/lessons.js <폴더>) */
const D0=process.argv[2];const fs=require('fs'),T=require('../../book-card-learn.js'),J=JSON.parse(fs.readFileSync(D0+'/triad.json'));
let sd=424242;const rnd=()=>(sd=(sd*48271)%2147483647)/2147483647,ri=k=>Math.floor(rnd()*k);
const all=J.cards.filter(c=>c[6][0]==='N'&&c[2]<=3).map(c=>({id:c[0],n:c[3],t:c[4],s:c[2]})),typed=all.filter(c=>c.t),C={};J.cards.forEach(c=>C[c[0]]={id:c[0],n:c[3],t:c[4],s:c[2]});
const ace=J.cards.filter(c=>c[3].includes(10)).map(c=>C[c[0]]),one=J.cards.filter(c=>c[3].includes(1)&&c[2]<=3).map(c=>C[c[0]]);
const D=(p,i,h)=>({p,i,h});
// 모든 수를 두어 보고 조건을 이루는 수만 모음
function sols(L,ok){const o=[];L.hand.forEach((id,i)=>{if(L.force!=null&&i!==L.force)return;for(let p=0;p<9;p++){if(L.b.some(x=>x[0]===p))continue;const s=T.fresh(L.r);L.b.forEach(([q,c,w])=>s.b[q]={c:C[c],o:w});if(L.tm)s.tm=L.tm.slice();const f=T.place(s,p,C[id],1);if(ok(f,s,p,C[id],L))o.push({i,p,f})}});return o}
const cnt=(f,k)=>f.filter(x=>x.k===k).length;
const P=[
 ['base',0,[],'한 장으로 두 장을 뒤집어 보세요','맞닿은 숫자가 상대보다 크면 그 카드를 뒤집어요.',3,2,3,all,all,f=>cnt(f,'basic')>=2],
 ['same',4,[4],'같은 숫자 두 곳을 찾아 두 장을 뒤집어 보세요','맞닿은 숫자가 두 곳 이상 똑같으면, 더 크지 않아도 모두 뒤집어요.',3,3,3,all,all,f=>cnt(f,'same')===2&&f.length===2,f=>f.length>=2],
 ['chain',4,[4],'뒤집은 카드로 한 장을 더 뒤집어 보세요','동수나 합산으로 뒤집힌 카드는 자기 옆 카드까지 이어서 뒤집어요.',4,4,3,all,all,f=>cnt(f,'same')>=2&&cnt(f,'combo')>=1,f=>f.length>=2],
 ['plus',6,[6],'합이 같은 두 곳을 찾아 두 장을 뒤집어 보세요','맞닿은 두 숫자를 더한 값이 두 곳 이상 같으면 모두 뒤집어요.',3,3,3,all,all,f=>cnt(f,'plus')===2&&f.length===2,f=>f.length>=2],
 ['rev',10,[10],'작은 숫자로 두 장을 뒤집어 보세요','숫자가 더 작은 쪽이 이겨요. 약한 카드가 강해지는 규칙이에요.',3,2,3,all,all,f=>cnt(f,'basic')>=2],
 ['ace',11,[11],'1로 A를 뒤집어 보세요','가장 센 A도 1에게는 져요. A 옆에 1을 붙여 보세요.',3,2,3,ace,one,(f,s,p,c)=>f.some(x=>{const d=T.NB[p].indexOf(x.p);return c.n[d]===1&&s.b[x.p].c.n[T.OP[d]]===10}),f=>f.length>=1],
 ['up',12,[12],'강해진 유형 카드로 두 장을 뒤집어 보세요','판에 같은 유형이 놓일 때마다 그 유형의 숫자가 모두 1씩 올라요.',4,2,3,all.filter(c=>!c.t),all,(f,s,p,c,L)=>{if(cnt(f,'basic')<2||!c.t||L.tm[c.t]<2)return false;const u=T.fresh([]);L.b.forEach(([q,i,w])=>u.b[q]={c:C[i],o:w});return T.place(u,p,c,1).length===0},f=>f.length>=2],
 ['down',13,[13],'약해진 유형 카드 두 장을 뒤집어 보세요','판에 같은 유형이 놓일 때마다 그 유형의 숫자가 모두 1씩 내려가요.',4,3,3,typed,all.filter(c=>!c.t),(f,s,p,c,L)=>{if(cnt(f,'basic')<2)return false;const u=T.fresh([]);L.b.forEach(([q,i,w])=>u.b[q]={c:C[i],o:w});return T.place(u,p,c,1).length===0},f=>f.length>=2],
 ['order',8,[8],'맨 앞 카드로 두 장을 뒤집어 보세요','덱에 넣은 차례대로만 낼 수 있어요. 덱을 짤 때 순서까지 정해 두세요.',3,2,3,all,all,f=>cnt(f,'basic')>=2],
 ['chaos',9,[9],'정해진 카드로 두 장을 뒤집어 보세요','낼 카드가 차례마다 무작위로 정해져요. 고른 카드로 가장 좋은 자리를 찾아요.',3,2,3,all,all,f=>cnt(f,'basic')>=2]];
const out=[];
for(const [k,rule,r,ask,why,nb,nf,nh,bp,hp,ok,near] of P){let g=null,tr=0;
 while(!g&&tr++<400000){const pos=[0,1,2,3,4,5,6,7,8].sort(()=>rnd()-.5).slice(0,nb),used=new Set(),dr=a=>{let c;do c=a[ri(a.length)];while(used.has(c.id));used.add(c.id);return c.id};
  const L={k,rule,r,ask,why,b:pos.map((p,i)=>[p,dr(k==='ace'&&i>1?all:bp),i<nf?2:1]),hand:Array.from({length:nh},(_,i)=>dr(k==='ace'&&i?all:hp))};
  if(k==='up'){const h=typed[ri(typed.length)],q=typed.filter(c=>c.t===h.t&&c.id!==h.id);L.hand[0]=h.id;L.b[2]=[L.b[2][0],q[ri(q.length)].id,1];L.b[3]=[L.b[3][0],q[ri(q.length)].id,1];if(L.b[2][1]===L.b[3][1]||L.hand.slice(1).some(i=>C[i].t===h.t))continue;L.tm=[0,0,0,0,0];L.tm[h.t]=2}
  if(k==='down'){const t=C[L.b[0][1]].t;if(!L.b.every(x=>C[x[1]].t===t))continue;L.tm=[0,0,0,0,0];L.tm[t]=-L.b.length}
  if(k==='order')L.force=0;if(k==='chaos')L.force=1;
  const S=sols(L,ok);if(S.length!==1)continue;if(sols(L,near||(f=>f.length>=2)).length!==1)continue;
  L.ans=[S[0].i,S[0].p];L.flip=S[0].f;g=L}
 if(!g)throw new Error('문제를 못 만듦 '+k);out.push(g);console.log(k,'시도',tr,'답',g.ans,g.flip.map(x=>x.p+x.k).join(' '))}
fs.writeFileSync(D0+'/lessons.json',JSON.stringify(out));
