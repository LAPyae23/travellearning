export const skills=['Grammar','Vocabulary','Listening','Politeness']
export type Log={level:number,skill:number,seconds:number,retry:number,ok:boolean,score?:number,responseTimeSec?:number,retries?:number,skillTags?:string[],isCorrect?:boolean,speakingAccuracy?:number|null,confidence?:number|null}
export const licenses=['Airport','Train Station','Ramen Shop']
export const packs=['航空券','乗車券','替え玉','飲み物','お菓子','調味料','免税品','生鮮食品']
export const cost=[3000,2500,2000,500,800,1100,1400,1700]
export const coin=[30,20,10,0,0,5,10,15]
export const drills=[
 ['荷物を預けたいです。','こちらでお預かりします。','お釣りです。','お会計です。'],
 ['東京までの切符はどこで買えますか。','券売機で買えます。','空港から来ました。','水をどうぞ。'],
 ['麺をもう一玉お願いします。','替え玉ですね。','お帰りですか。','切符ですね。'],
 ['「水」はどれ？','Water','Tea','Milk'],
 ['「せんべい」はどれ？','Rice cracker','Chocolate','Candy'],
 ['「調味料」はどれ？','Seasoning','Soup','Utensil'],
 ['「免税品」はどれ？','Duty-free goods','Perishables','Discount tickets'],
 ['「生鮮食品」はどれ？','Fresh foods','Frozen meals','Preserved foods'],
 ['「牛乳」はどれ？','Milk','Coffee','Water'],
 ['「飴」はどれ？','Candy','Cake','Cookie'],
 ['「酢」はどれ？','Vinegar','Sugar','Salt'],
 ['「化粧品」はどれ？','Cosmetics','Jewelry','Medicine'],
 ['「有機栽培」はどれ？','Organic cultivation','Frozen storage','Seasonal harvest'],
 ['「お茶」はどれ？','Tea','Juice','Water'],
 ['「団子」はどれ？','Rice dumplings','Pudding','Cookie'],
 ['「塩」はどれ？','Salt','Miso','Pepper'],
 ['「香水」はどれ？','Perfume','Hand lotion','Makeup'],
 ['「産地直送」はどれ？','Direct from producer','Imported','Prepackaged']
]
// CART, trained on synthetic diagnostic profiles. First two items are foundational.
const sum=(v:number[])=>v.reduce((a,b)=>a+b,0)
const mean=(v:number[])=>sum(v)/Math.max(1,v.length)
const sigmoid=(x:number)=>1/(1+Math.exp(-x))
type Row={x:number[],y:number}
function train(rows:Row[],cols:number[]):(x:number[])=>number{
 const counts=(r:Row[])=>[5,4,3,2,1].map(k=>r.filter(a=>a.y===k).length)
 const impurity=(r:Row[])=>r.length-sum(counts(r).map(n=>n*n))/r.length
 const c=counts(rows),best=5-c.indexOf(Math.max(...c))
 if(!cols.length||!impurity(rows))return ()=>best
 const split=cols.map(j=>{
  const a=rows.filter(r=>!r.x[j]),b=rows.filter(r=>r.x[j])
  return {j,a,b,loss:impurity(a)+impurity(b)}
 }).sort((a,b)=>a.loss-b.loss)[0]
 const rest=cols.filter(j=>j!==split.j),left=train(split.a,rest),right=train(split.b,rest)
 return x=>x[split.j]?right(x):left(x)
}
const cols=[0,1,2,3,4,5]
export const place=train(Array.from({length:64},(_,i)=>{
 const x=cols.map(j=>(i>>j)&1)
 return {x,y:Math.max(1,Math.min(5,7-sum(x)),x[0]+x[1]===0?4:1)}
}),cols)
export function clusters(data:Log[]){
 const points=skills.map((name,i)=>{
  const a=data.filter(r=>r.skill===i),first=a.filter(r=>!r.retry)
  return {name,n:first.length,x:[mean(first.map(r=>+!r.ok)),mean(a.map(r=>Math.min(1,r.seconds/20))),mean(a.map(r=>+(r.retry>0)))]}
 }).filter(p=>p.n)
 points.sort((a,b)=>sum(a.x)-sum(b.x))
 if(points.length<2)return points.map(p=>({...p,weak:false}))
 let centers=[points[0].x,points.at(-1)!.x]
 const dist=(x:number[],y:number[])=>sum(x.map((v,j)=>(v-y[j])**2))
 const weak=(x:number[])=>dist(x,centers[1])<dist(x,centers[0])
 for(let i=0;i<16;i++)centers=centers.map((c,k)=>{
  const g=points.filter(p=>+weak(p.x)===k)
  return g.length?c.map((_,j)=>mean(g.map(p=>p.x[j]))):c
 })
 return points.map(p=>({...p,weak:weak(p.x)}))
}
export function recommend(data:Log[]){
 const groups=clusters(data)
 const x=skills.map(name=>{
  const p=groups.find(a=>a.name===name)
  return p?sum(p.x)/3:0
 })
 if(!sum(x))return null
 return [[.2,.2,.5,1],[.5,1,.4,.1],[1,.2,1,.1]].map((v,i)=>({i,score:sum(v.map((a,j)=>a*x[j]))/(Math.hypot(...v)*Math.hypot(...x))})).sort((a,b)=>b.score-a.score)[0]
}
export function transition(data:Log[],level:number){
 const a=data.filter(d=>!d.retry),out=a.slice(1).filter((_,i)=>a[i].level===level)
 return {n:out.length,p:mean(out.map(d=>+(d.level===level-1)))}
}
// Two-state Bayesian knowledge tracing with forgetting and per-attempt filtering.
export function mastery(data:Log[]){
 let p=.25
 for(const r of data.filter(a=>!a.retry)){
  const a=p*(r.ok?.9:.1),b=(1-p)*(r.ok?1/3:2/3)
  p=.08+.89*a/(a+b)
 }
 return p
}
// Predict first-try success at t+1 using completed mission t only.
export function predict(data:Log[],width:number){
 const rows:{v:number[],y:number}[]=[]
 for(const r of data){
  if(!r.retry)rows.push({v:[0,0,0,1],y:+r.ok})
  const row=rows.at(-1)
  if(row)row.v=[+r.ok/(1+r.retry),Math.min(1,row.v[1]+r.seconds/30),Math.min(1,r.retry/3),1]
 }
 if(rows.length<5||new Set(rows.slice(1).map(r=>r.y)).size<2)return null
 let seed=41
 const random=()=>((seed=seed*16807%2147483647)/2147483647-.5)
 const w=Array.from({length:width},()=>Array.from({length:4},random)),z=w.map(random)
 let bias=0
 const dot=(a:number[],b:number[])=>sum(a.map((v,i)=>v*b[i]))
 const hidden=(v:number[])=>w.map(a=>Math.tanh(dot(v,a)))
 for(let epoch=0;epoch<80;epoch++)for(let i=1;i<rows.length;i++){
  const x=rows[i-1].v,h=hidden(x),err=.035*(rows[i].y-sigmoid(dot(z,h)+bias))
  bias+=err
  h.forEach((u,j)=>{
   const delta=err*z[j]*(1-u*u)
   x.forEach((v,k)=>w[j][k]+=delta*v)
   z[j]+=err*u
  })
 }
 return sigmoid(dot(z,hidden(rows.at(-1)!.v))+bias)
}

export function similarity(spoken:string,target:string){
 const clean=(s:string)=>Array.from(s.replace(/\[[^\]]*\]/g,'').normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,''))
 const a=clean(spoken),b=clean(target)
 let row=Array.from({length:b.length+1},(_,i)=>i)
 for(const [i,c] of a.entries()){
  const next=[i+1]
  for(const [j,d] of b.entries())next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+Number(c!==d)))
  row=next
 }
 return Math.max(0,1-row[b.length]/Math.max(1,a.length,b.length))
}
