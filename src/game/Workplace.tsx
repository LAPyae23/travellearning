import {FirstPerson} from './FirstPerson'
import {workplaceWalls} from './world'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Html} from '@react-three/drei'
import {useFrame,useThree} from '@react-three/fiber'
import * as T from 'three'
import {Avatar,warmCustomerModels,roleFor} from './avatar'
import {shopper,Shift} from './shift'
import {interview,jobs,scenario,stationItems} from './career'
import {mastery,predict} from '../ml/engine'
import {Microphone} from '../components/Microphone'

type Vec=[number,number,number]
function Block({at,size,color}:{at:Vec,size:Vec,color:string}){
 return <mesh position={at} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color}/></mesh>
}
function Label({text,activate}:{text:string,activate?:()=>void}){
 return <Html zIndexRange={[7,1]} center style={{pointerEvents:activate?'auto':'none',whiteSpace:'nowrap',fontSize:13,background:'#172735ed',padding:'2px 7px',borderRadius:4,color:'white'}}>{activate?<button onClick={activate}>{text}</button>:text}</Html>
}
export function Rain(){
 const ref=useRef<T.Points>(null!)
 const positions=useMemo(()=>Float32Array.from({length:540},(_,i)=>i%3===0?Math.random()*18-9:i%3===1?Math.random()*6:-5.4-Math.random()*4),[])
 useFrame((_,dt)=>{for(let i=1;i<positions.length;i+=3)positions[i]=(positions[i]+6-Math.min(dt,.2)*4)%6;ref.current.geometry.attributes.position.needsUpdate=true})
 return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial color="#c7e8ff" size={.025}/></points>
}
const names=['','支店長室','営業部','ホテル受付','らーめん 木漏れ日']
export const eligible=(s:Shift)=>mastery(s.logs.filter(l=>l.level===s.workplace))>=.8
export function Workplace({s,setLocked}:{s:Shift,setLocked:(v:boolean)=>void}){
 const boss=s.interviewing,level=s.workplace
 const [round,advance]=useState(0),[step,stage]=useState('inspect'),[hint,toggle]=useState(level===4)
 const [message,feedback]=useState(''),[wins,setWins]=useState(0),[remaining,time]=useState(0)
 const start=useRef(performance.now()),retries=useRef(0),deadline=useRef(0),arrival=useRef(0),[waiting,wait]=useState(false)
 const tool=useRef<T.Group>(null!),phone=useRef<T.Group>(null!),stampAt=useRef(-5000)
 const walls=useMemo(()=>workplaceWalls(level),[level])
 const person=useMemo(()=>({...shopper(boss?3:level===1?3:(round+5-level)%4),walking:false,ready:true}),[round,boss,level])
 const role=roleFor(person.id),rain=s.rain(),data=scenario(boss?1:level,round,rain)
 const question=!boss&&role==='student'&&level===4?data.prompt.replace('お願いします。','お願い！').replace('ください。','ください！'):boss?interview[round%4][0]:data.prompt
 const correct=boss?interview[round%4][1]:data.reply,wrong=boss?interview[round%4][2]:data.wrong
 const skill=boss?[2,1,0,3][round%4]:level<=2?3:level===3?1:0
 const highSuccess=useMemo(()=>(predict(s.logs,s.width)??0)>=.7,[round,s])
 const rush=highSuccess&&!rain
 useEffect(()=>{warmCustomerModels();return ()=>{window.speechSynthesis?.cancel();s.careerSpeaker=-1}},[s])
 function log(ok:boolean,tag=skill){
  s.elapsed=Math.max(0,(performance.now()-start.current)/1000);s.tries=retries.current++
  s.record(tag,ok);start.current=performance.now()
 }
 function begin(){
  if(step!=='inspect'||waiting)return
  document.exitPointerLock?.();s.careerSpeaker=person.id;s.speak(question);stage('reply');start.current=performance.now();retries.current=0;feedback('')
  const budget=(boss||level<=3)&&((level===1||boss)||role!=='grandma')?(boss?25:level===1?18:32)*(role==='salaryman'?.8:1)*(rush?.72:1):0
  deadline.current=budget?performance.now()+budget*1000:0;time(budget)
 }
 function next(){
  s.stats.served++;s.balance+=500;s.stats.sales+=500;s.xp+=25;s.stats.xp+=25;s.coins+=10;s.stats.coins+=10;s.save()
  if(eligible(s)&&!s.offered.includes(level)&&!s.promotions.includes(level)){
   s.offered.push(level);s.interviewing=true;s.save();s.render();return
  }
  stage('inspect');advance(v=>v+1);wait(true);arrival.current=performance.now()+(rush?550:1600);feedback('ありがとうございました。');s.render()
 }
 function answer(ok:boolean){
  if(step!=='reply')return
  log(ok);s.stats.replies++;if(ok)s.stats.right++
  if(boss){
   const count=wins+Number(ok);setWins(count);deadline.current=0
   if(round===3){const pass=count>=3;if(pass&&!s.promotions.includes(level))s.promotions.push(level);stage('done');feedback(pass?'内定 · Promoted!':'再挑戦 · Try again');s.save()}
   else{advance(v=>v+1);stage('inspect');feedback(ok?'正解':'Review · '+correct)}
  }else if(ok){stage('pick');feedback('');start.current=performance.now();retries.current=0}
  else feedback('もう一度お願いします。')
 }
 useFrame((_,dt)=>{
  if(tool.current&&level===1){
   const phase=Math.min(1,(performance.now()-stampAt.current)/500)
   tool.current.position.y=1.22-Math.sin(Math.PI*phase)*.17
  }
  if(phone.current)phone.current.rotation.z=level===2&&step==='inspect'?.045*Math.sin(performance.now()*.034):0
  if(step==='done'||s.pc||document.hidden)return
  s.minutes+=Math.min(dt,.3)*.35
  if(s.minutes>=1320&&!boss){s.workplace=5;s.level=5;s.end();s.save();s.render();return}
  if(waiting&&performance.now()>=arrival.current)wait(false)
  if(deadline.current){
   const left=Math.ceil((deadline.current-performance.now())/1000)
   if(left<=0){deadline.current=0;if(step==='reply'&&boss)answer(false);else{log(false);stage('inspect');feedback('時間切れ · Start again')}}
   if(left!==remaining)time(Math.max(0,left))
  }
 })
 const items=stationItems[level]||[]
 function pick(i:number){
  if(step!=='pick')return
  const ok=i===data.item;log(ok,level===2?3:1)
  if(ok){stage('deliver');feedback(level===2?'メールを送信してください。':level===1?'判子を押してください。':'お客様に渡してください。');retries.current=0}
  else feedback('もう一度確認してください。')
 }
 function deliver(){if(step==='deliver'){stampAt.current=performance.now();deadline.current=0;log(true);next()}}
 const accent=['','#79424a','#285979','#306c65','#974624'][level]||'#653f47'
 const action=boss?'面接を始める':level===2?'☎ 着信 · Answer':level===1?'案件を読む':level===3?'予約票を見る':'注文を聞く'
 const hotel=level===3&&!boss,office=level===2&&!boss,executive=level===1||boss
 const handoff=step==='deliver'
 return <>
 <Block at={[-4.3,1.6,-1]} size={[.16,3.2,6]} color={level===4?'#b27e59':'#ced7d4'}/>
 <Block at={[4.3,1.6,-1]} size={[.16,3.2,6]} color="#d2c9b6"/>
 <Block at={[0,3.4,-1]} size={[9,.12,7]} color="#e8dfcc"/>
 {[-2,0,2].map(x=><Block key={x} at={[x,3.3,-1]} size={[office?1.6:.55,.1,.45]} color="#fff3c8"/>)}
 {hotel&&<group position={[1.45,1.67,-2.8]}>
 <Block at={[0,0,0]} size={[2.6,1.35,.21]} color="#664f42"/>
 {Array.from({length:12},(_,i)=><Block key={i} at={[(i%4-1.5)*.55,Math.floor(i/4)*.34-.32,.13]} size={[.38,.24,.09]} color="#ccb779"/>)}</group>}
 {executive&&<group position={[0,1.38,-3.4]}><Block at={[0,0,0]} size={[3.2,1.2,.2]} color="#825e41"/>
 {Array.from({length:19},(_,i)=><Block key={i} at={[(i-9)*.16,-.05,.17]} size={[.12,.7+(i%3)*.08,.2]} color={['#324636','#6d3740','#525777'][i%3]}/>)}</group>}
 {level===4&&!boss&&[-2,-1,0,1,2].map(x=><Block key={x} at={[x*.65,2.35,-2.8]} size={[.61,.65,.04]} color={x%2?'#9d3c35':'#eee0bb'}/>)}
 {office&&<group position={[1.18,1.44,-.58]}><Block at={[0,0,0]} size={[1.08,.68,.1]} color="#244659"/><Block at={[0,-.34,0]} size={[.18,.22,.14]} color="#404b53"/></group>}
 <FirstPerson s={s} walls={walls} setLocked={setLocked} career/>
 <color attach="background" args={['#c4dce6']}/><ambientLight intensity={1.4}/><directionalLight position={[2,5,3]} intensity={2} castShadow/>
 <Block at={[0,-.08,0]} size={[11,.16,11]} color={level===4?'#b68560':'#abadac'}/>
 <Block at={[0,.48,-4.4]} size={[10,.96,.16]} color="#d7c9ab"/>
 <Block at={[0,3,-4.4]} size={[10,.9,.16]} color="#e2d8bc"/>
 {[-3,0,3].map(x=><Block key={x} at={[x,1.8,-4.4]} size={[.09,2,.1]} color="#505c62"/>)}
 <mesh position={[0,1.8,-4.4]}><planeGeometry args={[10,2]}/><meshStandardMaterial transparent opacity={.12} color="#bde3ef"/></mesh>
 <group position={[0,2.65,-3.8]}><Label text={boss?'採用面接':names[level]}/></group>
 <Block at={[0,.48,-.4]} size={[4.5,.96,1]} color={accent}/><Block at={[0,1,-.4]} size={[4.65,.08,1.13]} color="#e4cba5"/>
 {[-3,3].map(x=><group key={x} position={[x,0,-2]}>
 <Block at={[0,.65,0]} size={level===3?[1.3,1.3,.5]:[.18,1.3,.18]} color={accent}/>
 <Block at={[0,1.35,0]} size={[1.65,.12,1]} color="#a9805e"/>
 {level===2||level===1?<Block at={[0,1.7,0]} size={[.9,.59,.08]} color="#35434c"/>:<Block at={[0,.4,1]} size={[.8,.8,.6]} color={accent}/>}
 </group>)}
 <group position={[2.2,1.8,-1.5]} userData={{station:()=>{document.exitPointerLock?.();s.pc=true;s.drill=-1;s.render()}}}>
 <Block at={[0,0,0]} size={[.65,.42,.08]} color="#1f3040"/><Label text="PC · OS"/></group>
 {rain&&<Rain/>}
 <group position={[0,0,-1.45]} userData={{station:deliver}} visible={!waiting}><Avatar person={person} shift={s}/></group>
 <group ref={phone} position={[-1.42,1.15,-.3]} userData={{station:begin}}>
 <Block at={[0,0,0]} size={[.7,.15,.45]} color={level===2?'#263139':'#d7bf91'}/>
 {level===2&&<Block at={[0,.12,0]} size={[.66,.13,.14]} color="#151e26"/>}<Label text={action} activate={begin}/></group>
 {!boss&&items.map((word,i)=><group key={word} position={handoff&&i===data.item?[.53,.96,1.62]:hotel?[(i-.8)*.83,1.77,-2.54]:[(i-1)*.82,1.19,-.12]} userData={{station:()=>pick(i)}}>
 {level===4?<mesh><cylinderGeometry args={[.24,.14,.25,24]}/><meshStandardMaterial color={['#99af79','#a7d0d2','#e3ae65'][i]}/></mesh>:
 <Block at={[0,0,0]} size={level===2?[.75,.4,.08]:[.62,.09,.4]} color={level===2?'#26394a':level===3?'#c7ac69':'#ece0cb'}/>}
  {level===4&&i===2&&<mesh position={[0,.13,0]} scale={[.16,.06,.12]}><sphereGeometry/><meshStandardMaterial color="#ffe7ac"/></mesh>}
 {level===4&&i!==2&&<Block at={[0,-.13,0]} size={[.57,.035,.42]} color="#846348"/>}
 <group position={[0,.18,0]}><Label text={word} activate={()=>pick(i)}/></group></group>)}
 {!boss&&<group ref={tool} position={[1.65,1.17,-.14]} userData={{station:deliver}}>
 <mesh><cylinderGeometry args={[.15,.2,.26,18]}/><meshStandardMaterial color={accent}/></mesh>
 <Label activate={deliver} text={level===1?'判子':level===2?'送信':'お渡し'}/></group>}
 <Html calculatePosition={(_,__,size)=>[size.width/2,size.height/2]} zIndexRange={[9,8]} fullscreen style={{pointerEvents:'none'}}><section className="career-panel">
 <small>{boss?'面接　'+(round+1)+'/4':jobs[level]+'　N'+level}　{rain?'☂ Rainy Day':''}　{rush?'Rush Hour':''}</small>
 {deadline.current>0&&<progress aria-label="Patience" value={remaining} max={32}/>}
 {step==='done'&&wins>=3&&<b className="stamp-mark">内定</b>}
 <p>{step==='inspect'?(waiting?'Next customer…':'Click '+action):step==='done'?message:level===2&&!hint&&!boss?'電話を聞いてください。':question}</p>
 {hint&&!boss&&level>=3&&<small>{data.hint??'Match the room number on the booking.'}</small>}
 {level!==1&&!boss&&<button onClick={()=>toggle(!hint)}>{hint?'Hide hint':'Show hint'}</button>}
 {step==='reply'&&<><button onClick={()=>s.speak(question)}>▶ Replay</button><Microphone target={correct} result={(accuracy,confidence)=>{s.speechResult={accuracy,confidence};answer(accuracy>=.72)}}/>
 {(round%2?[wrong,correct]:[correct,wrong]).map(o=><button key={o} onClick={()=>answer(o===correct)}>{o}</button>)}</>}
 {step==='pick'&&<p>{level===2?'「送るよ／連絡するよ」を敬語メールに直してください。':level===1?'書類を選んでください。':'品物・カードを選んでください。'}</p>}
 {step!=='done'&&message&&<p>{message}</p>}{s.lastSpeech&&<small>{s.lastSpeech}</small>}
 {step==='done'&&<button className={wins>=3?'promotion':''} onClick={()=>{s.interviewing=false;s.workplace=wins>=3?Math.max(1,level-1):level;s.level=s.workplace;s.save();s.render()}}>Continue</button>}
 </section></Html>
 </>
}
