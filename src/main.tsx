import {AuthScreen} from './components/AuthScreen'
import {DailyHud,Tracker,Banner,type DailyPack} from './components/DailyHud'
import {key,record,save,advanceDay,type Phase,type Profile} from './services/storageService'
import {jobs} from './game/career'
import {Interview,OfficeDuty,Rain,eligible} from './game/Workplace'

import {roleFor} from './game/avatar'
import {listen} from './services/speechService'
import {Environment,useGLTF,useProgress} from '@react-three/drei'
import {speech} from './game/avatar'
import React,{useEffect,useMemo,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {FirstPerson} from './game/FirstPerson'
import * as T from 'three'
import {build,type Signs,type Target} from './game/world'
import {Shift,rate,stations,Theft} from './game/shift'
import {FuriganaText} from './components/FuriganaText'
import {Scene} from './game/customers'
import './style.css'
import {Terminal} from './components/Terminal'
import {packs,drills} from './ml/engine'
import {adaptation} from './ml/mlEngine'
import {loadLearningItems,loadWorkplaceDialogues} from './services/contentService'

const s=new Shift(),stack=s.drawer
let student:Profile|undefined
function start(p:Profile){
 student=p
 p.phase??="MORNING_APARTMENT"
 s.storageKey=key(p.id)+':shift'
 s.day=p.day
 s.level=s.workplace=p.level
 s.ruby=p.level!==1
 s.load()
 s.examiner=p.id==='examiner'
 if(s.level!==p.level){s.level=s.workplace=p.level;s.resetQuest()}
 if(!s.progress&&s.level<=3&&s.stage==='walk')s.open=true
 s.onRecord=(skill,ok,seconds,retries,spoken)=>{
  record(p,spoken?'Speaking':skill===2?'Listening':skill===1?'Vocab':'Reading',ok,seconds*1000,retries,p.lang)
  s.shoplifterBoost=adaptation(p).shoplifterBoost
 }
 s.onSave=()=>{
 const changed=p.level!==s.level
 p.day=s.day;p.level=s.level;save(p)
 if(changed){
  window.dispatchEvent(new Event('rank-change'))
  void loadWorkplaceDialogues(p.lang,p.level).then(rows=>{if(student===p&&s.level===p.level){s.workplaceDialogues=rows;s.render()}})
 }
 }
 void loadWorkplaceDialogues(p.lang,p.level).then(rows=>{if(student===p&&s.level===p.level){s.workplaceDialogues=rows;s.render()}})
 window.addEventListener('pagehide',()=>{if(localStorage.getItem(key(p.id)))s.save()})
 s.save()
}
function rank(n:number){
 if(!s.examiner)return
 s.workplace=s.level=n;s.resetQuest()
 s.interviewing=false;s.ruby=n!==1;s.hints=1;s.lastSpeech='';s.save();s.render()
}
const ray=new T.Raycaster(),center=new T.Vector2()
ray.far=2.65
let audio:AudioContext|undefined
function sound(){
 if(!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')void audio.resume()
}
s.beep=ok=>{
 sound();if(!audio)return
 const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=ok?1060:185;g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.14)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+.15)
}
s.speak=text=>{
 if(!s.voice||!window.speechSynthesis)return
 speechSynthesis.cancel()
 const u=new SpeechSynthesisUtterance(text);u.lang='ja-JP';u.rate=({grandma:.78,casual:.9,student:.98,salaryman:1.12,manager:1.05,angry:1.1})[roleFor(s.careerSpeaker>=0?s.careerSpeaker:s.customer?.id??1)]*(student?adaptation(student).playbackRate:1)
 const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ja'))
 if(voice)u.voice=voice
 u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))s.tell('Install a Japanese system voice for audio')}
 const token=++speech.token,customer=s.careerSpeaker>=0?s.careerSpeaker:s.checkout?s.customer?.id:text==='いらっしゃいませ！'?-2:-1
 speech.customer=-1
 u.onstart=()=>{if(token===speech.token)speech.customer=customer??-1}
 u.onend=()=>{if(token===speech.token)speech.customer=-1}
 speechSynthesis.speak(u)
}
function changeLevel(){
 if(!s.examiner||s.stage!=='walk'||s.interviewing)return
 document.exitPointerLock?.();window.dispatchEvent(new Event('skip-test'))
}
function hints(){if(student&&adaptation(student).hints==='my')s.hints=s.hints===2?1:2;else s.hints=(s.hints+1)%3;s.render()}
function furigana(){if(s.level>=4){s.ruby=!s.ruby;s.render()}}
function approve(){s.approve();if(s.stage==='walk')stack.length=0}
function undo(){s.change-=stack.pop()||0;s.render()}
function choose(v:number){if(s.stage==='cash'){s.add(v)}}
function voiceReply(){
 const task=s.task
 const normalize=(v:string)=>v.normalize('NFKC').replace(/[、。！？，.!?\s]/g,'')
 window.speechSynthesis?.cancel()
 listen('ja',text=>{
  if(s.task!==task||s.stage!=='reply')return
  const ok=normalize(text)===normalize(task.answers[0])
  s.speechResult={accuracy:Number(ok),confidence:null}
  s.answer(ok?s.correct:-2)
 },()=>s.tell('Microphone unavailable · Choose a reply'))
}
function voiceStop(){
 const event=s.theft
 listen('ja',text=>{
  if(!event||s.theft!==event)return
  if(/待って|まって|お会計がまだ|止まって/.test(text)){event.stop();s.render()}
  else s.tell('ちょっと待って！ と言ってみよう')
 },()=>s.tell('Use the stop button'))
}
function stop(){s.end();document.exitPointerLock?.();window.speechSynthesis?.cancel()}
const aim=new T.Object3D(),destination=new T.Vector3()
function Store({setLocked,focus,signage}:{signage?:Signs,setLocked:(b:boolean)=>void,focus:(t:Target|null)=>void}){
 const store=useMemo(()=>build(-1,packs.slice(3).map((word,i)=>s.owned.includes(i+3)?word:''),drills.map(d=>d[0].split('」')[0].slice(1)),signage,s.level===3?s.progress:2),[s.owned,signage,s.level,s.level===3?s.progress:0])
 const zones=useMemo(()=>new Map<number,ReturnType<typeof build>>(),[])
 if(s.zone>=0&&!zones.has(s.zone))zones.set(s.zone,build(s.zone))
 const world=zones.get(s.zone)??store
 const prev=useRef(-1)
 useEffect(()=>{
  if(s.open)store.group.children.find(c=>c.userData.hit?.name==='Door sign')?.userData.hit.use()
  return ()=>{store.group.traverse(o=>{if(o instanceof T.Mesh){
   o.material.map?.dispose();o.material.dispose()
   if(o instanceof T.InstancedMesh)o.dispose()
   else o.geometry.dispose()
  }})}
 },[store])
 const camera=useThree(st=>st.camera)
 const hit=useRef<Target|null>(null),light=useRef<T.DirectionalLight>(null!),ambient=useRef<T.HemisphereLight>(null!)
 const saved=useMemo(()=>new T.Object3D(),[]),view=useRef(false)
 useEffect(()=>{
  const interact=()=>{
   if(s.nextDuty==='catch'&&s.theft&&s.theft.phase!=='slow'){s.theft.stop();s.render();return}
   if(s.theft?.phase==='slow'){s.bonk();return}
   if(s.useStation()){if(s.dialogue)document.exitPointerLock?.();return}
   const id=s.nextDuty
   const name=id==='sign'?'Door sign':id==='register'?'Register':id==='order'||id==='hq'?'Office PC':''
   const station:Target|undefined=s.nearby&&name
    ?store.group.children.find(o=>o.userData.hit?.name===name)?.userData.hit
    :undefined
   const t=station??hit.current
   if(t?.name==='Door sign'&&s.open){s.tell('Already open');return}
   if(!t||s.stage!=='walk')return
   if(t.name==='Office PC'||t.name.startsWith('Practice ')){
    saved.position.copy(camera.position);saved.quaternion.copy(camera.quaternion);view.current=true
    t.parts.forEach(f=>f(false));hit.current=null;focus(null)
    s.pc=true;s.tries=0;s.drill=t.name==='Office PC'?-1:Number(t.name.split(' ')[1])
    if(s.drill>=0)s.speak(drills[s.drill][0])
    document.exitPointerLock();s.render();return
   }
   if(t.name==='Register'&&s.customer&&s.nextDuty&&s.nextDuty!=='register'){s.tell('Next: Go to '+stations[s.nextDuty!][0]);return}
   if(t.name==='Register'&&s.customer){
    saved.position.copy(camera.position);saved.quaternion.copy(camera.quaternion);view.current=true
     stack.length=0
     if(student){const model=adaptation(student);s.hints=model.hints==='off'?0:model.hints==='my'?2:1;s.replyCushion=model.replyCushionSeconds;s.shoplifterBoost=model.shoplifterBoost}
     s.start();document.exitPointerLock();return
   }
   const note=t.use()
   if(t.name.startsWith('Aoi')){speech.greeting++;s.speak('いらっしゃいませ！')}
   if(t.name==='Door sign')s.toggle()
   else s.tell(note)
  }
  function down(e:KeyboardEvent){
   if(document.querySelector('.grove')||s.interviewing||e.repeat||e.target instanceof HTMLSelectElement||s.stage==='summary')return
   if(s.pc){if(e.code==='Escape'){s.pc=false;s.drill=-1;s.render()}return}
   if(s.zone>=0&&e.code==='KeyT'){s.zone=-1;s.render();return}
   if(s.zone>=0&&e.code==='Enter')return
   if(e.code==='Enter'){stop();return}
   if(e.code==='KeyL')changeLevel()
   if(e.code==='KeyH')hints()
   if(e.code==='KeyF')furigana()
   if(e.code==='KeyV'&&s.stage==='reply'){voiceReply();return}
   if(e.code==='KeyV'&&s.theft&&s.stage==='walk'){voiceStop();return}
   if(e.code==='KeyV'&&s.stage!=='reply'){s.voice=!s.voice;if(!s.voice)window.speechSynthesis?.cancel();s.render()}
   if(e.code==='KeyR'&&s.checkout)s.speak(s.question)
   if(e.code==='Space'){e.preventDefault();approve()}
   if(e.code==='Backspace'&&s.stage==='cash')undo()
  }
  function activate(){sound();interact()}
  window.addEventListener('keydown',down);window.addEventListener('store-interact',activate)
  return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('store-interact',activate)}
 },[store])
 useFrame(({scene,size},delta)=>{
  if(document.querySelector('.grove'))return
  if(s.interviewing)return
  world.display(s.total,s.paid,s.change,s.stage==='cash')
  const dt=Math.min(delta,.095),pos=camera.position
  if(s.note&&performance.now()>s.noteUntil){s.note='';s.render()}
  if(prev.current!==s.zone){
   prev.current=s.zone;view.current=false;
   if(s.zone>=0){pos.set(0,1.62,3.6);camera.rotation.set(-.08,0,0)}
   else{s.player.x=3.53;s.player.z=2.84;pos.set(3.53,1.62,2.84);camera.rotation.set(-.14,Math.PI,0,'YXZ')}
  }
  world.update(dt,s.stage==="cash")
  if(s.pc){
   if(s.drill<0){
    const f=1-Math.exp(-Math.min(delta,.5)*7)
    destination.set(3.53,1.4,4.19-Math.max(.46,.84*window.innerHeight/window.innerWidth))
    aim.rotation.set(0,Math.PI,0)
    pos.lerp(destination,f);camera.quaternion.slerp(aim.quaternion,f)
   }
   return
  }
  if(s.zone<0&&(s.checkout||s.open||s.people.length||s.theft)&&!document.hidden)s.update(Math.min(.5,delta))
  if(s.stage==='summary'){world.close();if(document.pointerLockElement)document.exitPointerLock();return}
  if(s.checkout){
   const cash=s.stage==='cash',f=1-Math.exp(-Math.min(delta,.5)*8)
   if(cash){
    // Pull back along the viewing axis on narrow screens.
    const extra=Math.max(0,1.54*size.height/size.width-.99)
    destination.set(-3.03,2.18+extra*.66,-3.66-extra*.75)
    aim.rotation.set(-.78,Math.PI,0,'YXZ')
   }else{
    destination.set(-3.36,2.02,-3.77)
    aim.rotation.set(s.stage==='reply'?-.05:-.29,Math.PI,0,'YXZ')
   }
   pos.lerp(destination,f);camera.quaternion.slerp(aim.quaternion,f)
  }else if(view.current){
   pos.copy(saved.position);camera.quaternion.copy(saved.quaternion);view.current=false
  }
  const a=(s.minutes/720-.5)*Math.PI,day=T.MathUtils.clamp(Math.sin(a)*1.5+.1,0,1)
  light.current.position.set(7*Math.cos(a),4+day*5,-7);light.current.intensity=day*2.4
  ambient.current.intensity=.36+day*1.11
  ;(scene.background as T.Color).set('#1c2349').lerp(new T.Color('#91d8ff'),day)
  camera.updateMatrixWorld()
  ray.setFromCamera(center,camera)
  ray.far=2.65+(s.zone<0&&s.third?Math.hypot(pos.x-s.player.x,pos.z-s.player.z):0)
  const intersection=!s.pc&&!s.checkout?ray.intersectObject(world.group,true)[0]:null
  const next=intersection?(intersection.object.userData.hit??intersection.object.userData.targets?.[intersection.instanceId!]??null):null
  if(next!==hit.current){hit.current?.parts.forEach(f=>f(false));next?.parts.forEach((f:(b:boolean)=>void)=>f(true));hit.current=next;focus(next)}
 })
 return <>
 <color attach="background" args={['#91d8ff']}/>
 <hemisphereLight ref={ambient} args={['#fff7ec','#dfb494',1.4]}/>
 <directionalLight ref={light} color="#ffdeab" castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-.0004} shadow-normalBias={.025}/>
 <pointLight position={[0,3,0]} color="#fff6e8" intensity={21} distance={11}/>
 <pointLight position={[-3,2.97,-3]} color="#ffd79f" intensity={9} distance={6}/>
 <pointLight position={[3,2.97,3]} color="#ffe5bc" intensity={11} distance={7}/>
 <primitive object={world.group}/>
 {s.zone<0&&<Scene learner={student!} s={s} choose={choose}/>}
 <FirstPerson s={s} walls={world.walls} setLocked={setLocked}/>
 </>
}
const style='bg-slate-950/85 rounded-2xl border border-white/15 shadow-lg px-5 py-4'
function Loading(){
 const {active,progress}=useProgress()
 return active?<div role="status" className="absolute inset-0 z-50 grid place-items-center bg-slate-950/95 text-white"><div>Opening Komorebi　{Math.round(progress)}%<progress className="block mt-3" max={100} value={progress}/></div></div>:null
}
function CustomerAssets(){useGLTF('/models/customer.vrm');return null}
function Game({sign}:{sign?:{open:string,closed:string}}){
 const [locked,setLocked]=useState(false),[target,focus]=useState<Target|null>(null)
 const [,refresh]=useState(0)
 s.render=()=>refresh(n=>n+1)
 const career=s.interviewing
 const [activeLangPack,setPack]=useState<DailyPack & {signage:Signs}>()
 const language=student?.lang
 useEffect(()=>{
  if(!language)return
  const controller=new AbortController()
  const apply=async(pack:DailyPack & {signage:Signs})=>{
   const kanjiLab=await loadLearningItems(language,student?.level??5,pack.kanjiLab??[])
   if(!controller.signal.aborted)setPack({...pack,kanjiLab})
  }
  fetch('/languages/'+language+'.json',{signal:controller.signal})
   .then(r=>r.json()).then(pack=>{if(!controller.signal.aborted){localStorage.setItem('pack:'+language,JSON.stringify(pack));void apply(pack)}})
   .catch(()=>{if(!controller.signal.aborted){const cached=localStorage.getItem('pack:'+language);if(cached)void apply(JSON.parse(cached));else setPack(undefined)}})
  return ()=>controller.abort()
 },[language,student?.level,sign?.open])
 const signage=activeLangPack?.signage??sign

 useEffect(()=>{
  if(student?.phase==="KONBINI_SHIFT"&&!s.nextDuty&&!career&&s.level>1&&s.zone<0&&s.stage==='walk'&&!s.pc&&(student?.id==='demo_n2'&&s.level===2?student.interview:eligible(s))&&!s.offered.includes(s.level)&&!s.promotions.includes(s.level)){
   if(student)student.interview=false
   s.offered.push(s.level);s.interviewing=true;s.save();document.exitPointerLock?.();s.render()
  }
 },[student?.phase,career,s.level,s.zone,s.stage,s.logs.length,s.pc,student?.interview,s.progress])
 const d=s.stats,walk=!s.dialogue&&!career&&s.stage==='walk'&&!s.pc,cash=s.stage==='cash'
 useEffect(()=>{if(!walk)setLocked(false);if(s.stage==="summary")window.speechSynthesis?.cancel()},[walk,s.stage])
 const p=student!
 const hudText=(text:string)=>p.lang==='ja'?<FuriganaText p={p} enabled={s.ruby} text={text}/>:text
 function jump(phase:Phase){
  document.exitPointerLock?.()
  if(phase==='KONBINI_SHIFT'&&s.examiner)s.resetQuest()
  if(phase==='SLEEP_REPORT'){
   p.phase='EVENING_APARTMENT'
   const day=p.day
   stack.length=0;s.next();p.day=day;advanceDay(p);s.day=p.day
  }else p.phase=phase
  focus(null);setLocked(false);s.save();s.render()
 }
 if(p.phase!=='KONBINI_SHIFT')return <div className="relative h-dvh w-full bg-slate-900"><DailyHud key={p.phase} p={p} s={s} pack={activeLangPack} jump={jump}/></div>
 return <div className="h-dvh w-full select-none">
 {walk&&<Banner p={p} jump={jump}/>}
 <Canvas shadows="soft" dpr={[1,1.5]} camera={{position:[.36,1.62,4.08],rotation:[-.145,.065,0],fov:74,near:.045,far:85}} gl={{antialias:true,powerPreference:"high-performance",toneMapping:T.ACESFilmicToneMapping}}>
 <React.Suspense fallback={null}>
 <CustomerAssets/>
 <Environment files="/lighting/lebombo_1k.hdr" environmentIntensity={.34}/>
 <Store signage={signage} {...{setLocked,focus}}/>{s.zone<0&&s.rain()&&<Rain/>}
 </React.Suspense>
 </Canvas><Loading/>
 {career&&<div className="absolute inset-0 z-30 bg-black/35"><Interview s={s}/></div>}
  {s.pc&&(s.drill<0&&(s.nextDuty==='hq'||s.nextDuty==='order')?<OfficeDuty s={s}/>:<Terminal s={s} p={p}/>)}
 <div hidden={s.pc} className="pointer-events-none absolute inset-0 z-10 text-sm font-medium">
 <aside hidden={cash} className={style+' absolute right-2 top-16 w-[30%] max-w-72 tabular-nums'}>
 <div className="flex justify-between items-center gap-6"><b className="text-xl text-amber-300">¥{s.balance.toLocaleString()}</b>Day {s.day}　{String(Math.floor(s.minutes/60)).padStart(2,'0')}:{String(Math.floor(s.minutes%60)).padStart(2,'0')}</div>
 <div className="flex justify-between my-2 text-xs"><button disabled={!walk||!s.examiner} onClick={changeLevel}>JLPT N{s.level} {jobs[s.level]} {walk&&s.examiner?'[L]':''}</button>{s.xp} XP</div><div className="bg-white/20 rounded h-1.5"><div className="bg-emerald-400 h-full rounded transition-all" style={{width:(s.xp%100||Number(s.xp>0)*100)+'%'}}/></div></aside>
 {walk&&s.zone<0&&<div className={style+' pointer-events-auto absolute bottom-4 left-1/2 -translate-x-1/2'}>
 {s.theft&&s.theft.phase!=='caught'&&<div className="text-amber-300">⚠️ 万引きイベント　{s.theft.phase==='slow'?<button onClick={()=>s.bonk()}>Chase · [E] ほうき</button>:<button onClick={()=>{s.theft?.stop();s.render()}}>[V] ちょっと待って！</button>}</div>}
  {s.examiner&&<button onClick={()=>{s.theft=new Theft();s.render()}}>Test Shoplifter · </button>}
 <button onClick={stop}>{!s.canEnd&&'🔒 '}End Shift [Enter]</button> · {s.arrivals}/10 {s.vocab.join(' ')}
 </div>}
 {s.dialogue&&<section className="career-panel pointer-events-auto z-40"><p>{s.task.question}</p>{s.options.map((o,i)=><button key={o} onClick={()=>s.respond(i)}>{o}</button>)}</section>}
 {walk&&<>
 <Tracker labels={s.tasks.map((_,i)=>s.instruction(i))} count={s.progress} finish="End Shift [Enter]"/>
 {s.heating>0&&<progress className="absolute left-1/2 top-2/3 -translate-x-1/2" max={2.5} value={2.5-s.heating}/>}
  <div className={style+' absolute left-4 bottom-24 space-y-1 hidden lg:block'}>
 {target&&<b className="block text-emerald-300">{hudText(target.name)}</b>}
 {!locked?<div><kbd>LMB</kbd>Click to look · right-drag fallback</div>:target?<><div><kbd>LMB</kbd>Interact</div><div><kbd>E</kbd>{target.name==='Register'&&s.customer?'Checkout':hudText(target.action)}</div></>:<div><kbd>Mouse</kbd>Look around</div>}
 {!target&&<div><kbd>WASD / ↑↓←→</kbd>Move · E interact</div>}<div><kbd>ESC</kbd>Release mouse</div></div>
 <div className="absolute top-1/2 left-1/2 -translate-1/2 size-2 bg-white rounded-full ring-1 ring-black/60 shadow"/></>}
 {s.checkout&&!cash&&<div className={style+' kiosk absolute left-4 top-4'}>
 <b className="text-emerald-300">{s.stage==='scan'?'01   /   SCAN ITEMS':'02   /   RESPOND'}</b>
 <div className="mt-1">{s.stage==='scan'?s.scanned.length+' / 2  ·  Click each item':'Choose a reply'}</div>
  <div className="my-1 font-bold">Total ¥{s.total}</div>
  {s.hints===1&&s.task.en&&<p className="text-sky-200">Hint · {s.task.en}</p>}{s.hints===2&&<p className="text-amber-200">မြန်မာ · {s.task.my||'ဖောက်သည်နှင့် စကားပြောပါ'}</p>}
 <button onClick={()=>{s.subtitles=!s.subtitles;s.listening=!s.subtitles;s.render()}}>Subtitles {s.subtitles?'✓':'+'}</button> <button onClick={()=>s.speak(s.question)}>▶ Replay [R]</button>
  <div>{s.level>=4&&<button onClick={furigana}>振り仮名 {s.ruby?'✓':'+'}</button>} <button onClick={hints}>{['Hints off','English','မြန်မာ'][s.hints]} [H]</button></div>
 </div>}
 {s.stage==='reply'&&<div className="replies">
 <button onClick={voiceReply}>🎙 [V] Speak</button>
 {s.level<=3&&<div className="bg-black/50 h-2 rounded"><div className="h-full bg-orange-400 rounded" style={{width:s.seconds*5+'%'}}/></div>}
 {s.options.map((o,i)=><button key={i} lang="ja" onClick={()=>s.answer(i)}> <FuriganaText p={p} enabled={s.ruby} text={o}/>　↵</button>)}</div>}
 {cash&&<div className="approve"><button onClick={undo}>Undo</button> <button onClick={()=>{stack.length=0;s.change=0;s.render()}}>Reset</button><button onClick={approve}>Space • Approve change</button></div>}
 {s.lastSpeech&&<div className="absolute left-4 bottom-4 bg-slate-900 px-3 rounded">{s.lastSpeech}</div>}
 {s.note&&<div className={style+' absolute right-4 bottom-5 max-w-60'}>{hudText(s.note)}</div>}
 {s.stage==='summary'&&<div className="absolute inset-0 bg-black/50 grid place-items-center backdrop-blur-sm pointer-events-auto">
 <section className={style+' w-[min(420px,94vw)]'}><b className="text-amber-300">KOMOREBI　/　DAY {s.day}</b><h1 className="text-3xl font-bold my-4">Daily Statistics</h1>
 {Object.entries({'Customers served':d.served,'Sales':'¥'+d.sales,'Japanese accuracy':rate(d.right,d.replies),'Correct change':rate(d.exact,d.approvals),'XP earned':'+'+d.xp,'Coins earned':'+'+d.coins,'Store stamp':d.served?'✿ Day '+s.day:'Serve 1 customer'}).map(([k,v])=><div key={k} className="flex justify-between border-t border-white/15 py-2">{k}<b>{v}</b></div>)}
 <button className="w-full p-3 bg-emerald-600 rounded-lg mt-3" onClick={()=>{stack.length=0;advanceDay(p);focus(null);s.render()}}>Walk home →</button></section></div>}
 </div></div>
}
createRoot(document.querySelector('#root')!).render(<AuthScreen start={start} rank={rank} game={sign=><Game sign={sign}/>}/>)

