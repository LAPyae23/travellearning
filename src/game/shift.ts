import type {Log} from "../ml/engine"
export const goods=['おにぎり','ラーメン','抹茶','お弁当']
export const prices=[150,240,180,520]
export const money=[1000,500,100,50,10,1]
type Task={question:string,answers:string[],en?:string,my?:string}
type Card = [string,string,string,string]
export type WorkplaceDialogue={kind?:'checkout'|'career'|'interview'|'office';level?:number;title?:string;question:string;answer:string;distractor:string;alternatives?:string[];en?:string;my?:string}
const burmeseHints: Record<string,string> = {
 Checkout:'အော်ဒါတင်ခြင်း', Price:'စျေးနှုန်း', Bag:'အိတ်', Count:'အရေအတွက်', Receipt:'ပြေစာ',
 Payment:'ငွေပေးချေခြင်း', Heat:'အပူပေးခြင်း', Change:'အမ်းငွေ', Points:'အမှတ်', Directions:'တည်နေရာ',
 Parcel:'ပစ္စည်းပို့ခြင်း', 'Bill pay':'ဘေလ်ပေးဆောင်ခြင်း', 'Lunch rush':'အမြန်ဝန်ဆောင်မှု', Queue:'တန်းစီခြင်း',
 Exchange:'လဲလှယ်ခြင်း', 'Junior guidance':'အလုပ်ညွှန်ကြားခြင်း', Apology:'တောင်းပန်ခြင်း',
 'クレーム対応':'တိုင်ကြားမှုကို ဖြေရှင်းခြင်း', '面接':'အလုပ်အင်တာဗျူး',
}
const cards:Record<number,Card[]>={
 5:[
  ['Checkout','{item}もお願いします。','はい、{item}ですね。','取り消しますね。'],
  ['Price','全部でいくらですか？','{total}円です。','{wrong}円です。'],
  ['Bag','{item}は袋に入れてください。','袋にお入れします。','袋なしですね。'],
  ['Count','これで何点ですか？','二点です。','三点です。'],
  ['Receipt','レシートをください。','どうぞ。','捨てますね。'],
  ['Bag','袋は要りません。','袋なしですね。','袋をお付けします。'],
  ['Price','{total}円で合っていますか？','はい、{total}円です。','いいえ、{wrong}円です。'],
  ['Checkout','{item}も一緒に払えますか？','はい、まとめてお会計します。','別の日に来てください。'],
  ['Payment','現金でいいですか？','はい、現金で大丈夫です。','現金は使えません。'],
  ['Bag','袋を二枚ください。','二枚ですね。','一枚ですね。']
 ],
 4:[
  ['Heat','お弁当を温めてください。','すぐ温めます。','冷たいままですね。'],
  ['Change','{paid}円出すと、お釣りはいくら？','{change}円です。','{wrong}円です。'],
  ['Points','{item}にポイントは付きますか？','カードをお願いします。','お箸ですね。'],
  ['Directions','{item}はどこですか？','売り場までご案内します。','出口はこちらです。'],
  ['Points','ポイントを使いたいです。','何ポイントお使いですか。','現金だけですね。'],
  ['Heat','お弁当はそのままで結構です。','温めずにお渡しします。','今から温めます。'],
  ['Change','お釣りはトレーに置いてください。','こちらに{change}円置きますね。','お釣りは不要ですね。'],
  ['Points','ポイントカードを忘れました。','後付けできるか確認します。','カードをお返しします。'],
  ['Directions','{item}の棚まで案内してくれますか？','はい、こちらです。','お会計ですね。'],
  ['Receipt','ポイント残高はどこで見られますか？','レシートの下をご覧ください。','入口にあります。']
 ],
 3:[
  ['Parcel · 宅急便','{time}に集荷できますか？','集荷の締切を確認します。','お湯はこちらです。'],
  ['Bill pay','公共料金を払いたいです。','払込票をお預かりします。','配送先をお願いします。'],
  ['Lunch rush','急いでいます。{item}だけ先に！','順番にご案内します。','列に割り込んでください。'],
  ['Parcel · 宅急便','荷物を着払いでお願いします。','着払い用の伝票です。','送料を今お支払いください。'],
  ['Bill pay','支払いの控えはありますか？','受領印を押してお渡しします。','控えは捨てました。'],
  ['Parcel · 宅急便','{time}以降の配達を指定できますか？','指定できる時間帯を調べます。','送り主を変更します。'],
  ['Bill pay','期限を過ぎた払込票でも大丈夫ですか？','お取り扱い可能か確認します。','日付を書き換えます。'],
  ['Queue','レジが混んでいますね。','応援を呼びますので少々お待ちください。','そのままお帰りください。'],
  ['Parcel · 宅急便','割れ物を送りたいです。','割れ物シールを貼ります。','伝票は不要です。'],
  ['Bill pay','電気代と買い物の会計は別で。','別々に精算します。','まとめて精算します。']
 ],
 2:[
  ['Exchange','{item}を交換できますか？{reason}。','申し訳ございません。代品を確認します。','そのままお使いください。'],
  ['Junior guidance','新人です。返品の手順は？','まずレシートと商品を確認しましょう。','全部断ってください。'],
  ['Apology','{time}から待っています。','大変お待たせして申し訳ございません。','もう少し我慢してください。'],
  ['Junior guidance','{item}の期限が切れました。','売り場から下げて記録しましょう。','値引きして売ってください。'],
  ['Exchange','交換品がない場合は？','返金の手続きをご案内します。','諦めてください。'],
  ['Exchange','{reason}。{item}の返金をお願いします。','ご迷惑をおかけしました。購入履歴を確認いたします。','ご自分で直してください。'],
  ['Junior guidance','後輩です。混雑時はどうしますか？','応援を呼び、二台目のレジを開けましょう。','休憩に行きましょう。'],
  ['Apology','{time}の予約品が届いていません。','申し訳ございません。配送状況を確認いたします。','明日また来てください。'],
  ['Junior guidance','新しい{item}は手前に置きますか？','期限の早い商品を手前に並べます。','順番は気にしなくていいです。'],
  ['Apology','値札より高く請求されました。','申し訳ございません。差額を確認いたします。','値札は関係ありません。']
 ],
 1:[
  ['クレーム対応','{item}、{reason}！責任者を呼べ！','ご不快な思いをおかけしました。店長の私が承ります。','担当者は帰りました。'],
  ['面接','未経験ですが応募できますか？','はい。志望動機をお聞かせください。','経験がないと話になりません。'],
  ['クレーム対応','{time}に連絡すると言っただろう！','ご連絡が遅れた経緯を確認し、すぐご報告します。','忘れていました。'],
  ['面接','{time}から勤務可能です。','繁忙期のご都合も伺えますか。','明日から毎日来てください。'],
  ['面接','接客経験を生かしたいです。','難しいご要望に対応した例を伺えますか。','質問はありません。'],
  ['クレーム対応','{reason}。本部にも報告してくれ！','責任を持って本部に報告し、対応をご連絡いたします。','本部には言わないでください。'],
  ['面接','夜勤を希望しています。','夜間の緊急対応について経験をお聞かせください。','朝だけお願いします。'],
  ['クレーム対応','{time}までに代品を届けられるのか！','配送の可否を確認し、代替案と併せてご連絡します。','確認せずに確約します。'],
  ['面接','研修制度について教えてください。','先輩が段階的に業務を指導します。','独学でお願いします。'],
  ['クレーム対応','{item}がまた欠品だ。どうなっている！','ご不便をおかけしました。発注数を見直します。','仕入先に直接言ってください。']
 ]
}
export function deck(level:number){
 const batch=()=>cards[level].slice(0,5).map((_,i)=>i)
 const order=batch()
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 // Place the lunch request near noon and space follow-up variants apart.
 if(level===3){
  const i=order.indexOf(2)
  ;[order[i],order[3]]=[order[3],order[i]]
 }
 return [...order,...order.map(i=>i+5)]
}
export function swap(text:string,slots:Record<string,string>){
 return text.replace(/\{(\w+)\}/g,(_,key)=>slots[key])
}
export function localCheckoutDialogues(level:number):WorkplaceDialogue[]{
 return (cards[level]??[]).map(([title,question,answer,distractor])=>({kind:'checkout',level,title,question,answer,distractor,en:title,my:burmeseHints[title.split(' · ')[0]]??'ဖောက်သည်နှင့် စကားပြောပါ'}))
}
export function duty(level:number,index:number,item:string,total:number,paid:number,source:WorkplaceDialogue[]=[]){
 const rows=source.filter(row=>row.kind==='checkout')
 const row=rows.length?rows[index%rows.length]:undefined
 const [title,q,a,b]=row?[row.title??'Checkout',row.question,row.answer,row.distractor]:cards[level][index]
 const slots={item,total:String(total),paid:String(paid),change:String(paid-total),wrong:String(level===5?total+100:paid-total+100),
 reason:index<5?'包装が破れています':'中身が違います',time:index<5?'10時':'14時'}
 return {en:row?.en??title,my:row?.my??burmeseHints[title.split(' · ')[0]] ?? 'ဖောက်သည်နှင့် စကားပြောပါ',question:swap(q,slots),
 answers:row?.alternatives ? [a,...row.alternatives].map(text=>swap(text,slots)) : [swap(a,slots),swap(b,slots),'こちらは駐車場です。']}
}
export const shiftMinutes=(seconds:number,start=540)=>Math.min(17*60,start+seconds*480/210)

export class Theft{
 phase:'grab'|'run'|'slow'|'caught'|'gone'='grab'
 age=0
 x=1.24
 z=1
 tick(dt:number){
  this.age+=dt
  if(this.phase==='caught'||this.phase==='grab'){
   if(this.age>2){this.phase=this.phase==='caught'?'gone':'run';this.age=0}
  }else if(this.phase!=='gone'){
   this.z-=dt*(this.phase==='slow'?.38:2.1)
   this.x=Math.max(0,(this.z+1)*.62)
   if(this.z<=-4.8)this.phase='gone'
  }
 }
 stop(){
  if(this.phase==='run'||this.phase==='grab')this.phase='slow'
 }
 catch(x:number,z:number){
  if(this.phase!=='slow'||Math.hypot(x-this.x,z-this.z)>1.55)return false
  this.phase='caught';this.age=0
  return true
 }
}

// Brackets mark ruby readings. The first answer is correct before shuffling.
export function lesson(level:number,n:number,items:number[],total:number):Task{
 const pair=items.map(i=>["おにぎり","ラーメン","抹茶[まっちゃ]","お弁当[べんとう]"][i]).join('と')
 const alt=n%2
 if(level===5)return alt?
 {question:pair+'、これください。',answers:['はい、二点[にてん]ですね。','一点[いってん]だけですね。','三点[さんてん]ですね。'],en:'These two, please. Confirm the quantity.',my:'ဒီနှစ်မျိုး ယူမယ်။ အရေအတွက်ကို အတည်ပြုပေးပါ။'}:
 {question:pair+'、いくらですか？',answers:[total+'円[えん]です。',(total+200)+'円[えん]です。',(total-100)+'円[えん]です。'],en:'How much are these together?',my:'ဒီနှစ်မျိုး စုစုပေါင်း ဘယ်လောက်ကျလဲ။'}
 if(level===4)return alt?
 {question:'袋[ふくろ]はいりません。',answers:['袋[ふくろ]なしですね。','袋[ふくろ]は二枚[にまい]ですね。','大[おお]きい袋[ふくろ]をお付[つ]けします。'],en:'I don’t need a bag.',my:'အိတ် မလိုပါဘူး။'}:
 {question:'お弁当[べんとう]を温[あたた]めてください。',answers:['はい、すぐ温[あたた]めます。','冷[つめ]たいままでいいですね。','お弁当[べんとう]はありません。'],en:'Please heat up my lunch box.',my:'ထမင်းဘူးကို အပူပေးပါ။'}
 if(level===3)return alt?
 {question:'このクーポンで少し安くなりますか？',answers:['はい、対象商品を確認しますね。','お箸は何膳ですか。','こちらは出口です。']}:
 {question:'お茶を探してるんですが、どこですか？',answers:['飲み物の棚までご案内します。','お弁当を温めますね。','お会計は現金ですね。']}
 if(level===2)return alt?
 {question:'領収書を発行していただけますか。',answers:['かしこまりました。お宛名を伺えますか。','袋をお付けいたしましょうか。','ポイントはお使いですか。']}:
 {question:'棚の値札と金額が違うようですが。',answers:['申し訳ございません。すぐに確認いたします。','値札は気にしないでください。','そのままお支払いください。']}
 return alt?
 {question:'差し支えなければ、明細を付けずに領収書だけ頂けますか。',answers:['明細なしで発行できるか確認いたします。','明細だけお渡しいたします。','領収書はご不要とのことですね。']}:
 {question:'返品とまでは申しませんが、包装の破れが気になりまして。',answers:['恐れ入ります。交換をご希望でしょうか。','直ちに返金処理をいたします。','開封後は一切お断りしております。']}
}
type Point=[number,number]
export const slots:Point[]=[[-3.36,-1.57],[-3.36,-.22],[-3.36,1.13]]
export function shopper(id:number){
 const items=[[3,2],[0,1],[3,0],[2,1]][id%4]
 return {id,card:0,waiting:0,items,x:.63,z:-6.7,angle:0,step:0,wait:0,walking:true,holding:false,ready:false,exit:false,
 route:[[.63,-3.7],[.32,-1.25],[.93,.38],[1.24,.38]] as Point[]}
}
export type Person=ReturnType<typeof shopper>
function daily(){return {served:0,sales:0,replies:0,right:0,approvals:0,exact:0,xp:0,coins:0}}
export const rate=(a:number,b:number)=>b?Math.round(100*a/b)+'%':'—'
export function morningReady(count:number){return count>=3}
export function eveningReady(read:boolean,lab:boolean){return read&&lab}

export const stations={
 sign:['Door sign · Open store',0,2.5,-4.7],
 register:['Register · Checkout',-3.36,2.2,-2.54],
 heat:['電子レンジ · Heat bento',-4.48,1.94,-2.55],
 left:['品出し · Restock left shelf',-1.16,1.48,1.65],
 right:['品出し · Restock right shelf',1.16,1.48,1.65],
 parcel:['宅急便 · Parcel counter',-1.94,1.94,-2.55],
 catch:['万引き · Stop then catch [E]',1.24,2,1],
 order:['発注 · Stock order PC',3.53,2.15,4.18],
 exchange:['交換対応 · Exchange',-3.36,2.16,-1.57],
 complaint:['クレーム対応 · Complaint',-3.36,2.16,-1.57],
 hq:['本社交渉 · Manager PC',3.53,2.15,4.18],
 hire:['面接 · Interview',-3.55,2.1,3.64]
} as const
type Station=keyof typeof stations
const duties:Record<number,Station[]>={
 5:['sign','register','register','register'],
 4:['sign','heat','register','register'],
 3:['left','right','parcel','catch'],
 2:['order','exchange','register'],
 1:['complaint','hq','hire']
}
export class Shift{
 workplaceDialogues:WorkplaceDialogue[]=[]
 private dialogueRequest=0
 async reloadDialogues(load:()=>Promise<WorkplaceDialogue[]>){
  const request=++this.dialogueRequest
  this.workplaceDialogues=[]
  const rows=await load()
  if(request!==this.dialogueRequest)return
  this.workplaceDialogues=rows
  this.render()
 }
 applyLevel(n:number){
  this.level=this.workplace=n
  this.ruby=n>=4
  this.interviewing=false
  this.hints=1
  this.lastSpeech=''
  this.resetQuest()
 }
 examiner=false
 progress=0
 heating=0
 dialogue=false
 get tasks(){return duties[this.level]}
 get nextDuty():Station|undefined{return this.tasks[this.progress]}
 instruction(i:number){
  const id=this.tasks[i]
  if(id!=='register')return stations[id][0]
  const n=i-this.tasks.indexOf(id)+1
  const topic=this.level===4?(n===1?' · Directions':' · Change'):''
  return stations[id][0]+' '+n+'/'+this.tasks.filter(t=>t===id).length+topic
 }
 get canEnd(){return this.examiner||!this.nextDuty}
 resetQuest(){
  this.progress=this.heating=this.arrivals=this.spawn=0
  this.dialogue=this.pc=this.officeDone=false
  this.people=[];this.order=[];this.theft=undefined
  this.stage='walk';this.open=this.level<=3
  this.minutes=540;this.stats=daily();this.drawer.length=0
 }
 complete(id:Station){
  if(id!==this.nextDuty)return
  this.progress++
  if(this.nextDuty==='catch')this.theft=new Theft()
  this.save();this.render()
 }
 get nearby(){
  const id=this.nextDuty
  if(!id)return false
  const [,x,,z]=stations[id]
  return Math.hypot(x-this.player.x,z-this.player.z)<(id==='register'?1.55:1.7)
 }
 useStation(){
  const id=this.nextDuty
  if(!id||!this.nearby||this.stage!=='walk'||this.dialogue)return false
  if(id==='heat'){
   if(!this.customer)this.tell('Wait for the bento customer')
   else if(!this.heating){this.heating=2.5;this.render()}
  }else if(id==='left'||id==='right'){this.complete(id);this.beep(true)}
  else if(id==='parcel'||id==='complaint'||id==='exchange'||id==='hire'){
   this.task=duty(this.level,id==='hire'?1:0,goods[3],520,1000,this.workplaceDialogues)
   this.options=[...this.task.answers];this.correct=Math.floor(Math.random()*this.task.answers.length)
   this.options.splice(this.correct,0,this.options.shift()!)
   this.dialogue=true;this.elapsed=this.tries=0;this.render();this.speak(this.question)
  }else return false
  return true
 }
 respond(i:number){
  if(!this.dialogue)return
  const ok=i===this.correct
  this.record(this.level===3?1:3,ok);this.beep(ok)
  if(!ok){this.tell('Try again · '+this.task.answers[0]);return}
  this.dialogue=false;this.complete(this.nextDuty!)
 }

 workplace=5;interviewing=false;promotions:number[]=[];offered:number[]=[];careerSpeaker=-1
 speechResult:{accuracy:number,confidence:number|null}|null=null
 lastSpeech=''
 rain(){return Math.floor(this.minutes)%60<30}
 rush=false
 order:number[]=[]
 arrivals=0
 theft?:Theft
 alarm=35+Math.random()*35
 vocab:string[]=[]
 player={...shopper(1),id:-3,x:.36,z:4.08,walking:false}
 third=true;subtitles=true
 replyCushion=0
 shoplifterBoost=false
 drawer:number[]=[]
 officeDone=false
 bonk(){
  if(!this.theft?.catch(this.player.x,this.player.z)){
   if(this.theft?.phase==='slow')this.tell('もう少し近くへ！ · Get closer')
   return
  }
  this.complete('catch');this.balance+=500
  if(!this.vocab.includes('万引き'))this.vocab.push('万引き')
  this.save();this.tell('すみません！許してください！ +500 Yen · 万引き')
 }


 pc=false;zone=-1;drill=-1;owned:number[]=[];logs:Log[]=[];width=6;audioOnly=false;listening=false;elapsed=0;tries=0;storageError=false
 storageKey='komorebi3'
 onRecord=(_skill:number,_ok:boolean,_seconds:number,_retries:number,_spoken:boolean)=>{}
 onSave=()=>{}
 save(){
  if(typeof localStorage==='undefined')return
  const {owned,logs,width,level,xp,coins,balance,stamps,day,stats,serial,minutes}=this
  try{localStorage.setItem(this.storageKey,JSON.stringify({shiftVersion:2,progress:this.progress,open:this.open,order:this.order,vocab:this.vocab,officeDone:this.officeDone,ruby:this.ruby,promotions:this.promotions,offered:this.offered,workplace:this.workplace,owned,logs,width,level,xp,coins,balance,stamps,day,stats,serial,minutes,ended:this.stage==='summary'}));this.onSave()}catch{this.storageError=true}
 }
 load(){
  try{
   const data=JSON.parse(localStorage.getItem(this.storageKey)||'null')
   if(data){const {ended,...rest}=data;Object.assign(this,rest);if(ended)this.stage='summary'
    else if(!data.shiftVersion)this.minutes=540
    this.arrivals=0
    if(!data.shiftVersion||data.shiftVersion<2)this.resetQuest()
    if(this.nextDuty==='catch')this.theft=new Theft()}
  }catch{this.storageError=true}
  this.ruby=this.level>=4 && this.ruby
 }
 record(skill:number,ok:boolean){
  const speech=this.speechResult
  this.onRecord(skill,ok,this.elapsed,this.tries,!!speech)
  if(speech)this.lastSpeech='Speaking '+Math.round(speech.accuracy*100)+'% · Confidence '+(speech.confidence===null?'unavailable':Math.round(speech.confidence*100)+'%')
  this.logs.push({level:this.level,seconds:this.elapsed,responseTimeSec:this.elapsed,retries:this.tries,retry:this.tries++,skill,ok,isCorrect:ok,score:speech?.accuracy??Number(ok),speakingAccuracy:speech?.accuracy??null,confidence:speech?.confidence??null,skillTags:[['Grammar','Vocabulary','Listening','Politeness'][skill],...(speech?['Speaking']:[])]})
  this.speechResult=null
  this.elapsed=0
  if(this.logs.length>600){this.logs.shift();while(this.logs[0]?.retry)this.logs.shift()}
  this.save()
 }
 day=1;minutes=9*60;open=false;level=5;hints=1;ruby=true;voice=true
 stage:'walk'|'scan'|'reply'|'cash'|'summary'='walk'
 people:Person[]=[];spawn=0;serial=0;stats=daily();balance=12500;xp=0;coins=0;stamps:number[]=[]
 scanned:number[]=[];change=0;paid=0;total=0;seconds=20;correct=0;options:string[]=[]
 task:Task={question:'',answers:[]};note='';noteUntil=0
 render=()=>{};speak=(_text:string)=>{};beep=(_ok:boolean)=>{}
 get queue(){return this.people.filter(p=>!p.exit)}
 get first(){return this.queue[0]}
 get customer(){return this.first?.ready?this.first:undefined}
 get checkout(){return this.stage!=='walk'&&this.stage!=='summary'}
 get question(){return this.task.question.replace(/\[.*?\]/g,'')}
 tell(s:string){this.note=s;this.noteUntil=performance.now()+2300;this.render()}
 toggle(){
  if(this.nextDuty!=='sign')return
  this.open=true;this.spawn=0;this.complete('sign')
  this.tell('OPEN • Customers arriving')
 }
 update(dt:number){
  if(dt>.05&&this.stage==='walk'){
   const steps=Math.ceil(dt/.05)
   for(let i=0;i<steps;i++)this.update(dt/steps)
   return
  }
  if(this.heating){
   this.heating=this.heating<=dt+1e-8?0:this.heating-dt
   if(!this.heating){this.complete('heat');this.beep(true)}
   this.render()
  }
  if(this.dialogue||this.stage==='reply')this.elapsed+=dt
  if(this.stage==='summary')return
  const minute=Math.floor(this.minutes)
  this.minutes=shiftMinutes(dt,this.minutes)
  this.rush=this.level<=3&&this.minutes>=690&&this.minutes<780
  if(this.theft){
   const phase=this.theft.phase
   this.theft.tick(dt)
   if(this.theft.phase==='gone')this.theft=this.nextDuty==='catch'?new Theft():undefined
   if(this.theft?.phase!==phase)this.render()
  }else if(this.examiner&&this.open&&this.stage==='walk'&&!this.pc&&!this.interviewing&&(this.alarm-=dt*(this.shoplifterBoost?1.5:1))<=0){
   this.theft=new Theft();this.alarm=42+Math.random()*38;this.render()
  }
  if(this.minutes>=17*60&&this.canEnd&&!this.checkout&&!this.dialogue){this.minutes=17*60;this.end();return}
  if(minute!==Math.floor(this.minutes))this.render()
  if(this.stage==='reply'&&this.level<=3){
   const tenth=Math.ceil(this.seconds*10)
   this.seconds-=dt
   if(this.seconds<=0)this.answer(-1)
   else if(tenth!==Math.ceil(this.seconds*10))this.render()
  }
  const front=this.customer
  if((this.examiner||!this.nextDuty)&&front&&this.stage==='walk'&&(front.waiting+=dt)>23&&this.queue.length>1){
   this.leave(front);this.render()
  }
  if(this.arrivals>=3&&this.queue.length<3)this.spawn=Math.min(this.spawn,this.rush?1:2)
  this.spawn-=dt
  const cashier=this.level>=4||this.level===2&&this.progress>=2
  if(cashier&&this.open&&this.arrivals<10&&this.spawn<=0&&this.queue.length<3&&this.people.every(p=>Math.hypot(p.x-.63,p.z+6.7)>.8)){
   if(!this.order.length)this.order=deck(this.level)
   const arriving=shopper(this.serial++)
   arriving.card=this.order[this.arrivals++]
   if(this.nextDuty==="heat"&&!this.queue.length)arriving.items=[3,2]
   this.people.push(arriving);this.spawn=this.arrivals<3?6:this.rush?8:18;this.render()
  }
  const q=this.queue
  for(const p of this.people){
   if(!p.route.length&&!p.exit&&!p.holding){
    p.angle=Math.PI/2;p.walking=false;p.wait+=dt
    if(p.wait<1.4)continue
    p.holding=true;p.route=[[.45,.38],[.1,-1.38],[-2.65,-1.38],[-2.65,slots[q.indexOf(p)][1]]];this.render()
   }
   if(!p.route.length&&p.exit)continue
   const [x,z]=p.route[0]||slots[q.indexOf(p)]
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
   if(d<.015){
    p.walking=false
    if(p.route.length){p.route.shift();continue}
    p.angle=Math.PI
    if(!p.ready){p.ready=true;this.render()}
   }else{
    p.ready=false;p.walking=true;p.angle=Math.atan2(dx,dz)
    const move=Math.min(d,dt*1.7)
    const nextX=p.x+move*dx/d,nextZ=p.z+move*dz/d
    const obstructed=this.people.some(other=>{
     if(other===p)return false
     const fraction=Math.max(0,Math.min(move,((other.x-p.x)*dx+(other.z-p.z)*dz)/d))
     return Math.hypot(other.x-p.x-fraction*dx/d,other.z-p.z-fraction*dz/d)<.54
    })
    if(obstructed){p.walking=false;continue}
    p.x=nextX;p.z=nextZ;p.step+=move*7
   }
  }
  const remain=this.people.filter(p=>!p.exit||p.route.length)
  if(remain.length!==this.people.length){this.people=remain;this.render()}
 }
 start(){
  const p=this.customer
  if(this.nextDuty!=='register'&&(this.nextDuty||this.level===1||this.level===3))return
  if(!p||this.stage!=='walk')return
  this.listening=this.audioOnly||!this.subtitles;this.subtitles=!this.listening;this.elapsed=this.tries=0;this.stage='scan';this.note='';this.change=0;this.scanned=[]
  this.total=p.items.reduce((a,i)=>a+prices[i],0);this.paid=p.id%2?5000:1000
  this.drawer.length=0
  this.task=duty(this.level===2?5:this.level,this.level===4?(this.progress===2?3:1):p.card,goods[p.items[0]],this.total,this.paid,this.workplaceDialogues)
  this.correct=Math.floor(Math.random()*this.task.answers.length);this.options=[...this.task.answers]
  this.options.splice(this.correct,0,this.options.shift()!)
  this.render();this.speak(this.question)
 }
 scan(i:number){
  if(this.stage!=='scan'||this.scanned.includes(i)||![0,1].includes(i))return
  this.scanned.push(i);this.beep(true)
  if(this.scanned.length===2){this.stage='reply';this.seconds=20+this.replyCushion}
  this.render()
 }
 answer(i:number){
  if(this.stage!=='reply')return
  this.stats.replies++;this.seconds=20+this.replyCushion
  this.record(this.listening?2:this.level<=2?3:this.level===4?0:this.level===3?((this.first!.id%2)?0:1):1,i===this.correct)
  if(i!==this.correct){this.beep(false);this.tell((i<0?'Time up · ':'惜しい！ ')+ 'こう言ってみよう「'+this.task.answers[0]+'」');return}
  this.stats.right++;this.stage='cash';this.beep(true);this.tell('ありがとうございます！')
 }
 add(v:number){
  if(this.stage!=='cash'||!money.includes(v))return
  this.drawer.push(v);this.change+=v;this.beep(true);this.render()
 }
 leave(p:Person){
  p.exit=true;p.ready=false;p.holding=true;p.route=[[-3.36,-1.94],[-.66,-1.94],[-.68,-6.9]]
 }
 approve(){
  if(this.stage!=='cash')return
  this.stats.approvals++
  if(this.change!==this.paid-this.total){this.beep(false);this.tell(this.change>this.paid-this.total?'Too much • Reset or undo':'Not enough change');return}
  const p=this.customer!
  this.leave(p)
  this.complete("register");this.stats.served++;this.stats.exact++;this.balance+=this.total;this.stats.sales+=this.total
  this.xp+=25;this.coins+=10;this.stats.xp+=25;this.stats.coins+=10
  this.stage='walk';this.save();this.beep(true);this.tell('Sale complete   +25 XP   +10 coins')
 }
 end(){
  if(!this.canEnd){this.tell('🔒 Next: Go to '+this.instruction(this.progress));return}
  this.dialogue=false
  if(this.stage==='summary')return
  if(this.stats.served)this.stamps.push(this.day)
  this.theft=undefined;this.pc=false;this.stage='summary';this.open=false;this.note='';this.save();this.render()
 }
 next(){
  this.resetQuest();this.day++;this.alarm=35+Math.random()*35;this.save();this.render()
 }
}

