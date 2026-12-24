import type {Log} from "../ml/engine"
export const goods=['おにぎり','ラーメン','抹茶','お弁当']
export const prices=[150,240,180,520]
export const money=[1000,500,100,50,10,1]
type Task={question:string,answers:string[],en?:string,my?:string}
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
 return {id,items,x:.63,z:-6.7,angle:0,step:0,wait:0,walking:true,holding:false,ready:false,exit:false,
 route:[[.63,-3.7],[.32,-1.25],[.93,.38],[1.24,.38]] as Point[]}
}
export type Person=ReturnType<typeof shopper>
function daily(){return {served:0,sales:0,replies:0,right:0,approvals:0,exact:0,xp:0,coins:0}}
export const rate=(a:number,b:number)=>b?Math.round(100*a/b)+'%':'—'
export class Shift{
 workplace=5;interviewing=false;promotions:number[]=[];offered:number[]=[];careerSpeaker=-1
 speechResult:{accuracy:number,confidence:number|null}|null=null
 lastSpeech=''
 rain(){return Math.floor(this.minutes)%60<30}
 rush=false

 pc=false;zone=-1;drill=-1;owned:number[]=[];logs:Log[]=[];width=6;audioOnly=false;listening=false;elapsed=0;tries=0;storageError=false
 storageKey='komorebi3'
 onRecord=(_skill:number,_ok:boolean,_seconds:number,_retries:number,_spoken:boolean)=>{}
 onSave=()=>{}
 save(){
  if(typeof localStorage==='undefined')return
  const {owned,logs,width,level,xp,coins,balance,stamps,day,stats,serial,minutes}=this
  try{localStorage.setItem(this.storageKey,JSON.stringify({ruby:this.ruby,promotions:this.promotions,offered:this.offered,workplace:this.workplace,owned,logs,width,level,xp,coins,balance,stamps,day,stats,serial,minutes,ended:this.stage==='summary'}));this.onSave()}catch{this.storageError=true}
 }
 load(){
  try{
   const data=JSON.parse(localStorage.getItem(this.storageKey)||'null')
   if(data){const {ended,...rest}=data;Object.assign(this,rest);if(ended)this.stage='summary'}
  }catch{this.storageError=true}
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
 day=1;minutes=15*60;open=false;level=5;hints=1;ruby=true;voice=true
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
 toggle(){this.open=!this.open;this.spawn=0;this.tell(this.open?'OPEN • Customers arriving':'CLOSED • Finish serving the queue')}
 update(dt:number){
  if(dt>.05&&this.stage==='walk'){
   const steps=Math.ceil(dt/.05)
   for(let i=0;i<steps;i++)this.update(dt/steps)
   return
  }
  if(this.stage==='reply')this.elapsed+=dt
  if(this.stage==='summary')return
  const minute=Math.floor(this.minutes)
  this.minutes+=dt*1.5
  if(this.minutes>=22*60){this.minutes=22*60;this.end();return}
  if(minute!==Math.floor(this.minutes))this.render()
  if(this.stage==='reply'&&this.level===1){
   const tenth=Math.ceil(this.seconds*10)
   this.seconds-=dt
   if(this.seconds<=0)this.answer(-1)
   else if(tenth!==Math.ceil(this.seconds*10))this.render()
  }
  this.spawn-=dt
  if(this.open&&this.spawn<=0&&this.queue.length<3&&this.people.every(p=>Math.hypot(p.x-.63,p.z+6.7)>.8)){
   const arriving=shopper(this.serial++);if(this.rain()&&arriving.id%2===0)arriving.items=[2,3];this.people.push(arriving);this.spawn=this.rush?3:6;this.render()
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
  if(!p||this.stage!=='walk')return
  this.listening=this.audioOnly;this.elapsed=this.tries=0;this.stage='scan';this.note='';this.change=0;this.scanned=[]
  this.total=p.items.reduce((a,i)=>a+prices[i],0);this.paid=p.id%2?5000:1000
  this.task=lesson(this.level,p.id,p.items,this.total)
  if(this.level===5&&this.rain()&&p.id%2===0)this.task={question:'温[あたた]かいお茶[ちゃ]をください。',answers:['はい、温[あたた]かいお茶[ちゃ]ですね。','冷[つめ]たい水[みず]ですね。','袋[ふくろ]だけですね。'],en:'A hot tea, please.',my:'လက်ဖက်ရည်ပူ တစ်ခွက်ပေးပါ။'}
  this.correct=Math.floor(Math.random()*3);this.options=[...this.task.answers]
  this.options.splice(this.correct,0,this.options.shift()!)
  this.render();this.speak(this.question)
 }
 scan(i:number){
  if(this.stage!=='scan'||this.scanned.includes(i)||![0,1].includes(i))return
  this.scanned.push(i);this.beep(true)
  if(this.scanned.length===2){this.stage='reply';this.seconds=20}
  this.render()
 }
 answer(i:number){
  if(this.stage!=='reply')return
  this.stats.replies++;this.seconds=20
  this.record(this.listening?2:this.level<=2?3:this.level===4?0:this.level===3?((this.first!.id%2)?0:1):1,i===this.correct)
  if(i!==this.correct){this.beep(false);this.tell(i<0?'Time up • Try again':'Try another reply');return}
  this.stats.right++;this.stage='cash';this.beep(true);this.tell('ありがとうございます！')
 }
 add(v:number){
  if(this.stage!=='cash'||!money.includes(v))return
  this.change+=v;this.beep(true);this.render()
 }
 approve(){
  if(this.stage!=='cash')return
  this.stats.approvals++
  if(this.change!==this.paid-this.total){this.beep(false);this.tell(this.change>this.paid-this.total?'Too much • Reset or undo':'Not enough change');return}
  const p=this.customer!
  p.exit=true;p.ready=false;p.holding=true;p.route=[[-3.36,-1.94],[-.66,-1.94],[-.68,-6.9]]
  this.stats.served++;this.stats.exact++;this.balance+=this.total;this.stats.sales+=this.total
  this.xp+=25;this.coins+=10;this.stats.xp+=25;this.stats.coins+=10
  this.stage='walk';this.save();this.beep(true);this.tell('Sale complete   +25 XP   +10 coins')
 }
 end(){
  if(this.stage==='summary')return
  if(this.stats.served)this.stamps.push(this.day)
  this.stage='summary';this.open=false;this.note='';this.save();this.render()
 }
 next(){
  this.day++;this.people=[];this.minutes=9*60;this.stats=daily();this.stage='walk';this.spawn=0;this.save();this.render()
 }
}
