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
// First-try mastery from observed checkout answers; trained inference lives in mlEngine.
export function mastery(data: Log[]) {
 const attempts = data.filter(row => !row.retry)
 return attempts.length ? attempts.filter(row => row.ok).length / attempts.length : 0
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
