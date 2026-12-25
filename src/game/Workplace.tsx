import {useEffect,useMemo,useRef,useState} from 'react'
import {useFrame} from '@react-three/fiber'
import * as T from 'three'
import type {Shift} from './shift'
import {interview} from './career'
import {mastery} from '../ml/engine'
import {Microphone} from '../components/Microphone'

export function Rain(){
 const ref=useRef<T.Points>(null!)
 const positions=useMemo(()=>Float32Array.from({length:540},(_,i)=>i%3===0?Math.random()*18-9:i%3===1?Math.random()*6:-5.4-Math.random()*4),[])
 useFrame((_,dt)=>{for(let i=1;i<positions.length;i+=3)positions[i]=(positions[i]+6-Math.min(dt,.2)*4)%6;ref.current.geometry.attributes.position.needsUpdate=true})
 return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial color="#c7e8ff" size={.025}/></points>
}

export const eligible=(s:Shift)=>mastery(s.logs.filter(l=>l.level===s.level))>=.8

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
   s.level=s.workplace=Math.max(1,level-1);s.resetQuest()
  }
  s.interviewing=false;s.save();s.render()
 }
 return <section className="career-panel">
 {done?<><p>{wins>=required?'内定 · Promoted!':'再挑戦 · Try again'}</p><button onClick={finish}>Continue</button></>:<>
 <small>面接　{round+1}/{prompts.length}</small>
 <progress aria-label="Patience" value={remaining} max={25}/>
 <p>{question}</p>
 <button onClick={()=>s.speak(question)}>▶ Replay</button>
 <Microphone key={round} target={correct} result={(accuracy,confidence)=>{s.speechResult={accuracy,confidence};answer(accuracy>=.72)}}/>
 {(round%2?[wrong,correct]:[correct,wrong]).map(o=><button key={o} onClick={()=>answer(o===correct)}>{o}</button>)}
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
 {hint&&<p>もう少しです。{s.level===2?'在庫を引いてみましょう。':'双方の条件を考えましょう。'}</p>}
 {(reverse?[wrong,correct]:[correct,wrong]).map(a=><button key={a} onClick={()=>{
  s.record(3,a===correct)
  if(a!==correct){setHint(true);return}
  s.officeDone=true;s.pc=false;s.complete(s.level===1?'hq':'order');s.save();s.render()
 }}>{a}</button>)}
 <button onClick={()=>{s.pc=false;s.render()}}>Exit</button>
 </section>
}

