import {useEffect,useRef,useState} from 'react'
import type {Shift} from './shift'
import {interview} from './career'
import {Microphone} from '../components/Microphone'

export function Interview({s}:{s:Shift}){
 const level=s.level
 const remoteInterview=s.workplaceDialogues.filter(row=>row.kind==='interview')
 const prompts=remoteInterview.length?remoteInterview.map(row=>[row.question,row.answer,row.distractor] as [string,string,string]):interview
 const required=Math.ceil(prompts.length*.75)
 const [round,advance]=useState(0),[wins,setWins]=useState(0)
 const [remaining,time]=useState(25)
 const start=useRef(performance.now()),answered=useRef(false)
 const done=round===prompts.length
 const [question,correct,wrong]=prompts[done?0:round]
 function answer(ok:boolean){
  if(done||answered.current)return
  answered.current=true
  s.elapsed=(performance.now()-start.current)/1000
  s.tries=0;s.record([2,1,0,3][round],ok);s.stats.replies++
  if(ok){s.stats.right++;setWins(wins+1)}
  advance(round+1)
 }
 useEffect(()=>{
  if(done)return
  answered.current=false;start.current=performance.now();time(25)
  s.careerSpeaker=3;s.speak(question)
  const timer=setInterval(()=>{
   const left=25-Math.floor((performance.now()-start.current)/1000)
   time(left)
   if(left<=0)answer(false)
  },250)
  return ()=>{clearInterval(timer);window.speechSynthesis?.cancel();s.careerSpeaker=-1}
 },[round])
 function finish(){
  if(wins>=required){
   if(!s.promotions.includes(level))s.promotions.push(level)
   s.applyLevel(Math.max(1,level-1))
  }
  s.interviewing=false;s.save();s.render()
 }
 return <section className="career-panel">
 {done?<><p>{wins>=required?'内定 · Promoted!':'再挑戦 · Try again'}</p><button onClick={finish}>Continue</button></>:<>
 <small>面接　{round+1}/{prompts.length}</small>
 <progress aria-label="Patience" value={remaining} max={25}/>
 <p>{question}</p>
 {s.hints===2&&remoteInterview[round]?.my&&<p>{remoteInterview[round].my}</p>}
 <button onClick={()=>s.speak(question)}>▶ Replay</button>
 <Microphone key={round} target={correct} result={(accuracy,confidence)=>{s.speechResult={accuracy,confidence};answer(accuracy>=.72)}}/>
 {(round%2?[...(remoteInterview[round]?.alternatives??[wrong]),correct]:[correct,...(remoteInterview[round]?.alternatives??[wrong])]).map(o=><button key={o} onClick={()=>answer(o===correct)}>{o}</button>)}
 </>}
 </section>
}

const officeCases=[
 ['本部・仕入先との交渉','本部は原価据え置きを希望していますが、仕入先は値上げを求めています。','発注量を保証する条件で単価の再交渉を提案します。','無断で契約を破棄します。'],
 ['在庫発注','弁当の在庫は8個、明日の販売予測は30個です。廃棄を抑えるには？','不足分の22個を発注します。','30個を追加します。']
]
export function OfficeDuty({s}:{s:Shift}){
 const remote=s.workplaceDialogues.find(row=>row.kind==='office')
 const [title,prompt,correct,wrong]=remote?[remote.title??'Office Duty',remote.question,remote.answer,remote.distractor]:officeCases[s.level-1]
 const [hint,setHint]=useState(false)
 const [reverse]=useState(()=>Math.random()<.5)
 return <section className="career-panel z-40">
 <b>{title}</b><p>{prompt}</p>
 {(hint||s.hints===2)&&remote?.my?<p>{remote.my}</p>:hint&&<p>もう少しです。{s.level===2?'在庫を引いてみましょう。':'双方の条件を考えましょう。'}</p>}
 {(reverse?[...(remote?.alternatives??[wrong]),correct]:[correct,...(remote?.alternatives??[wrong])]).map(a=><button key={a} onClick={()=>{
  s.record(3,a===correct)
  if(a!==correct){setHint(true);return}
  s.officeDone=true;s.pc=false;s.complete(s.level===1?'hq':'order');s.save();s.render()
 }}>{a}</button>)}
 <button onClick={()=>{s.pc=false;s.render()}}>Exit</button>
 </section>
}

