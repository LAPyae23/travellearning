import {jobs} from './game/career'
import {Workplace,Rain,eligible} from './game/Workplace'
import {Microphone} from './components/Microphone'
import {roleFor} from './game/avatar'
import {predict} from './ml/engine'
import {Environment,useGLTF,useProgress} from '@react-three/drei'
import {speech} from './game/avatar'
import React,{useEffect,useMemo,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {PointerLockControls} from '@react-three/drei'
import * as T from 'three'
import {build,blocked,type Target} from './game/world'
import {Shift,rate} from './game/shift'
import {Scene,Ruby} from './game/customers'
import './style.css'
import {Terminal} from './components/Terminal'
import {licenses,packs,drills} from './ml/engine'

const s=new Shift(),stack:number[]=[]
s.load()
window.addEventListener('pagehide',()=>s.save())
const keys=new Set<string>(),ray=new T.Raycaster(),center=new T.Vector2(),dir=new T.Vector3(),right=new T.Vector3()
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
 const u=new SpeechSynthesisUtterance(text);u.lang='ja-JP';u.rate=({grandma:.78,casual:.9,student:.98,salaryman:1.12,manager:1.05,angry:1.1})[roleFor(s.careerSpeaker>=0?s.careerSpeaker:s.customer?.id??1)]
 const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ja'))
 if(voice)u.voice=voice
 u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))s.tell('Install a Japanese system voice for audio')}
 const token=++speech.token,customer=s.careerSpeaker>=0?s.careerSpeaker:s.checkout?s.customer?.id:text==='いらっしゃいませ！'?-2:-1
 speech.customer=-1
 u.onstart=()=>{if(token===speech.token)speech.customer=customer??-1}
 u.onend=()=>{if(token===speech.token)speech.customer=-1}
 speechSynthesis.speak(u)
}
function switchJob(level:number){
 document.exitPointerLock?.();window.speechSynthesis?.cancel()
 s.zone=-1;s.pc=false;s.stage='walk';s.open=false;s.people=[];s.spawn=0;s.interviewing=false
 s.workplace=s.level=level;s.ruby=true;s.hints=1;s.lastSpeech='';s.save();s.render()
}
function changeLevel(){if(s.stage==='walk')switchJob(s.workplace===1?5:s.workplace-1)}
function hints(){if(s.level>=4){s.hints=(s.hints+1)%3;s.render()}}
function furigana(){if(s.level>=4){s.ruby=!s.ruby;s.render()}}
function approve(){s.approve();if(s.stage==='walk')stack.length=0}
function undo(){s.change-=stack.pop()||0;s.render()}
function choose(v:number){if(s.stage==='cash'){stack.push(v);s.add(v)}}
function stop(){s.end();document.exitPointerLock?.();window.speechSynthesis?.cancel()}
const aim=new T.Object3D(),destination=new T.Vector3()
function Store({locked,setLocked,focus}:{locked:boolean,setLocked:(b:boolean)=>void,focus:(t:Target|null)=>void}){
 const store=useMemo(()=>build(-1,packs.slice(3).map((word,i)=>s.owned.includes(i+3)?word:''),drills.map(d=>d[0].split('」')[0].slice(1))),[s.owned])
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
 useEffect(()=>{camera.position.set(.36,1.62,4.08);camera.rotation.set(-.145,.065,0)},[camera])
 const hit=useRef<Target|null>(null),light=useRef<T.DirectionalLight>(null!),ambient=useRef<T.HemisphereLight>(null!)
 const velocity=useRef(new T.Vector3()),desired=useMemo(()=>new T.Vector3(),[])
 const saved=useMemo(()=>new T.Object3D(),[]),view=useRef(false)
 useEffect(()=>{
  const interact=()=>{
   const t=hit.current
   if(!document.pointerLockElement||!t||s.stage!=='walk')return
   if(t.name==='Office PC'||t.name.startsWith('Practice ')){
    saved.position.copy(camera.position);saved.quaternion.copy(camera.quaternion);view.current=true
    t.parts.forEach(f=>f(false));hit.current=null;focus(null)
    s.pc=true;s.tries=0;s.drill=t.name==='Office PC'?-1:Number(t.name.split(' ')[1])
    if(s.drill>=0)s.speak(drills[s.drill][0])
    document.exitPointerLock();s.render();return
   }
   if(t.name==='Register'&&s.customer){
    saved.position.copy(camera.position);saved.quaternion.copy(camera.quaternion);view.current=true
    stack.length=0;s.start();document.exitPointerLock();return
   }
   const note=t.use()
   if(t.name.startsWith('Aoi')){speech.greeting++;s.speak('いらっしゃいませ！')}
   if(t.name==='Door sign')s.toggle()
   else s.tell(note)
  }
  function down(e:KeyboardEvent){
   if(e.repeat||s.stage==='summary')return
   if(s.pc){if(e.code==='Escape'){s.pc=false;s.drill=-1;s.render()}return}
   if(s.zone>=0&&e.code==='KeyT'){s.zone=-1;s.render();return}
   if(s.zone>=0&&e.code==='Enter')return
   if(e.code==='Enter'){stop();return}
   if(e.code==='KeyL')changeLevel()
   if(e.code==='KeyH')hints()
   if(e.code==='KeyF')furigana()
   if(e.code==='KeyV'&&s.stage!=='reply'){s.voice=!s.voice;if(!s.voice)window.speechSynthesis?.cancel();s.render()}
   if(e.code==='KeyR'&&s.checkout)s.speak(s.question)
   if(e.code==='Space'){e.preventDefault();approve()}
   if(e.code==='Backspace'&&s.stage==='cash')undo()
   if(e.code==='KeyE')interact()
   keys.add(e.code)
  }
  function up(e:KeyboardEvent){keys.delete(e.code)}
  function click(e:MouseEvent){sound();if(e.button===0)interact()}
  function reset(){keys.clear();velocity.current.set(0,0,0)}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('mousedown',click);window.addEventListener('blur',reset);document.addEventListener('pointerlockchange',reset)
  return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('mousedown',click);window.removeEventListener('blur',reset);document.removeEventListener('pointerlockchange',reset)}
 },[])
 useFrame(({scene},delta)=>{
  const dt=Math.min(delta,.095),pos=camera.position
  if(s.note&&performance.now()>s.noteUntil){s.note='';s.render()}
  if(prev.current!==s.zone){
   prev.current=s.zone;view.current=false;velocity.current.set(0,0,0);keys.clear()
   if(s.zone>=0){pos.set(0,1.62,3.6);camera.rotation.set(-.08,0,0)}
   else{pos.set(3.53,1.62,2.84);camera.rotation.set(-.14,Math.PI,0,'YXZ')}
  }
  if(s.pc){
   if(s.drill<0){
    const f=1-Math.exp(-Math.min(delta,.5)*7)
    destination.set(3.53,1.4,4.19-Math.max(.46,.84*window.innerHeight/window.innerWidth))
    aim.rotation.set(0,Math.PI,0)
    pos.lerp(destination,f);camera.quaternion.slerp(aim.quaternion,f)
   }
   return
  }
  if(s.zone<0&&(locked||s.checkout)&&!document.hidden)s.update(Math.min(.5,delta))
  if(s.stage==='summary'){world.close();if(document.pointerLockElement)document.exitPointerLock();return}
  if(s.checkout){
   const cash=s.stage==='cash',f=1-Math.exp(-Math.min(delta,.5)*8)
   destination.set(-3.36,cash?2.12:2.02,cash?-3.67:-3.77)
   aim.rotation.set(cash?-1.37:s.stage==='reply'?-.05:-.29,Math.PI,0,'YXZ')
   if(cash)aim.rotation.set(-.84,Math.PI,0,'YXZ')
   pos.lerp(destination,f);camera.quaternion.slerp(aim.quaternion,f)
  }else if(view.current){
   pos.copy(saved.position);camera.quaternion.copy(saved.quaternion);view.current=false
  }else if(locked){
   camera.getWorldDirection(dir);dir.y=0;dir.normalize();right.crossVectors(dir,camera.up)
   const key=(k:string)=>Number(keys.has('Key'+k))
   desired.copy(dir).multiplyScalar(key('W')-key('S')).addScaledVector(right,key('D')-key('A')).normalize().multiplyScalar(3)
   velocity.current.lerp(desired,1-Math.exp(-18*dt))
   for(const axis of ['x','z'] as const){
    const old=pos[axis];pos[axis]+=velocity.current[axis]*dt
    if(blocked(pos.x,pos.z,world.walls))pos[axis]=old
   }
   world.update(dt)
  }
  const a=(s.minutes/720-.5)*Math.PI,day=T.MathUtils.clamp(Math.sin(a)*1.5+.1,0,1)
  light.current.position.set(7*Math.cos(a),4+day*5,-7);light.current.intensity=day*2.4
  ambient.current.intensity=.36+day*1.11
  ;(scene.background as T.Color).set('#1c2349').lerp(new T.Color('#91d8ff'),day)
  camera.updateMatrixWorld()
  ray.setFromCamera(center,camera)
  const intersection=locked&&!s.checkout?ray.intersectObject(world.group,true)[0]:null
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
 {s.zone<0&&<Scene s={s} choose={choose}/>}
 {!s.pc&&s.stage==='walk'&&<PointerLockControls selector="canvas" onLock={()=>setLocked(true)} onUnlock={()=>setLocked(false)} minPolarAngle={.12} maxPolarAngle={3.02}/>}
 </>
}
const style='bg-slate-950/85 rounded-2xl border border-white/15 shadow-lg px-5 py-4'
function Loading(){
 const {active,progress}=useProgress()
 return active?<div role="status" className="absolute inset-0 z-50 grid place-items-center bg-slate-950/95 text-white"><div>Opening Komorebi　{Math.round(progress)}%<progress className="block mt-3" max={100} value={progress}/></div></div>:null
}
function CustomerAssets(){useGLTF('/models/customer.vrm');return null}
function Game(){
 const [locked,setLocked]=useState(false),[target,focus]=useState<Target|null>(null)
 const [,refresh]=useState(0)
 s.render=()=>refresh(n=>n+1)
 const career=s.workplace!==5||s.interviewing
 const rush=useMemo(()=>(predict(s.logs,s.width)??0)>=.7,[s.logs.length,s.width]);s.rush=rush&&Math.floor(s.minutes)%60>=30
 useEffect(()=>{
  if(!career&&s.stage==='walk'&&!s.pc&&eligible(s)&&!s.offered.includes(5)&&!s.promotions.includes(5)){
   s.offered.push(5);s.interviewing=true;s.save();document.exitPointerLock?.();s.render()
  }
 },[career,s.stage,s.logs.length,s.pc])
 const d=s.stats,walk=s.stage==='walk'&&!s.pc,cash=s.stage==='cash'
 useEffect(()=>{if(!walk)setLocked(false);if(s.stage==="summary")window.speechSynthesis?.cancel()},[walk,s.stage])
 return <div className="h-dvh w-full select-none">
 <Canvas shadows="soft" dpr={[1,1.5]} camera={{position:[.36,1.62,4.08],rotation:[-.145,.065,0],fov:74,near:.045,far:85}} gl={{antialias:true,powerPreference:"high-performance",toneMapping:T.ACESFilmicToneMapping}}>
 <React.Suspense fallback={null}>
 <CustomerAssets/>
 <Environment files="/lighting/lebombo_1k.hdr" environmentIntensity={.34}/>
 {career?<Workplace key={s.workplace+'-'+s.interviewing} s={s}/>:<><Store {...{locked,setLocked,focus}}/>{s.zone<0&&s.rain()&&<Rain/>}</>}
 </React.Suspense>
 </Canvas><Loading/>
 {!locked&&s.stage==='walk'&&!s.pc&&<label className="job-selector">Workplace <select value={s.workplace} onChange={e=>switchJob(Number(e.target.value))}>{[5,4,3,2,1].map(l=><option key={l} value={l}>N{l} · {jobs[l]}</option>)}</select></label>}
 {s.pc&&<Terminal s={s}/>}
 <div hidden={s.pc||career} className="pointer-events-none absolute inset-0 z-10 text-sm font-medium">
 <aside className={style+' absolute right-4 top-4 min-w-52 tabular-nums'}>
 <div className="flex justify-between items-center gap-6"><b className="text-xl text-amber-300">¥{s.balance.toLocaleString()}</b>Day {s.day}　{String(Math.floor(s.minutes/60)).padStart(2,'0')}:{String(Math.floor(s.minutes%60)).padStart(2,'0')}</div>
 <div className="flex justify-between my-2 text-xs"><button disabled={!walk} onClick={changeLevel}>JLPT N{s.level} {walk?'[L]':''}</button>{s.xp} XP</div><div className="bg-white/20 rounded h-1.5"><div className="bg-emerald-400 h-full rounded transition-all" style={{width:(s.xp%100||Number(s.xp>0)*100)+'%'}}/></div></aside>
 {walk&&<>
 <div className={style+' absolute left-4 top-4'}>{s.zone>=0?<b>{licenses[s.zone]} · T to return</b>:<><b className={s.open?'text-emerald-300':'text-orange-300'}>{s.open?'OPEN':'CLOSED'}</b>　{s.customer?'Serve at register':s.open||s.people.length?s.queue.length+' shopping / waiting':'Flip the door sign'}<div className="text-xs mt-1">{s.rain()?"☂ Rainy day · ":""}{s.rush?"Rush hour · ":""}Closes 22:00 • Enter to end shift · PC at rear desk</div></>}</div>
 <div className={style+' absolute left-4 top-1/2 -translate-y-1/2 space-y-3'}>
 {target&&<b className="block text-emerald-300">{target.name}</b>}
 {!locked?<div><kbd>LMB</kbd>Click to play</div>:target?<><div><kbd>LMB</kbd>Interact</div><div><kbd>E</kbd>{target.name==='Register'&&s.customer?'Checkout':target.action}</div></>:<div><kbd>Mouse</kbd>Look around</div>}
 {!target&&<div><kbd>WASD</kbd>Move</div>}<div><kbd>ESC</kbd>Pause</div></div>
 <div className="absolute top-1/2 left-1/2 -translate-1/2 size-2 bg-white rounded-full ring-1 ring-black/60 shadow"/></>}
 {s.checkout&&<div className={style+' kiosk absolute left-4 top-4'}>
 <b className="text-emerald-300">{cash?'03   /   GIVE CHANGE':s.stage==='scan'?'01   /   SCAN ITEMS':'02   /   RESPOND'}</b>
 <div className="mt-1">{cash?'Click money in the tray':s.stage==='scan'?s.scanned.length+' / 2  ·  Click each item':'Choose a reply'}</div>
 <div className="my-1 font-bold">Total ¥{s.total}</div>
 {cash?<><div>Received ¥{s.paid}</div><div>Due ¥{s.paid-s.total}</div><div className="text-xl my-2 text-amber-300">Selected ¥{s.change}</div><button onClick={undo}>Undo</button> <button onClick={()=>{stack.length=0;s.change=0;s.render()}}>Reset</button></>:<>
 {s.listening&&<button onClick={()=>{s.listening=false;s.render()}}>Show text</button>} <button onClick={()=>s.speak(s.question)}>▶ Replay [R]</button>
 {s.level>=4&&<div><button onClick={furigana}>振り仮名 {s.ruby?'✓':'+'}</button> <button onClick={hints}>{['Hints off','English','မြန်မာ'][s.hints]} [H]</button></div>}</>}
 </div>}
 {s.stage==='reply'&&<div className="replies">
 <Microphone target={s.options[s.correct]} result={(accuracy,confidence)=>{s.speechResult={accuracy,confidence};s.answer(accuracy>=.72?s.correct:-2)}}/>
 {s.level===1&&<div className="bg-black/50 h-2 rounded"><div className="h-full bg-orange-400 rounded" style={{width:s.seconds*5+'%'}}/></div>}
 {s.options.map((o,i)=><button key={i} lang="ja" onClick={()=>s.answer(i)}> <Ruby s={s} text={o}/></button>)}</div>}
 {cash&&<button className="approve" onClick={approve}>Space　•　Approve change</button>}
 {s.lastSpeech&&<div className="absolute left-4 bottom-4 bg-slate-900 px-3 rounded">{s.lastSpeech}</div>}
 {s.note&&<div className={style+' absolute right-4 bottom-5 max-w-60'}>{s.note}</div>}
 {s.stage==='summary'&&<div className="absolute inset-0 bg-black/50 grid place-items-center backdrop-blur-sm pointer-events-auto">
 <section className={style+' w-[min(420px,94vw)]'}><b className="text-amber-300">KOMOREBI　/　DAY {s.day}</b><h1 className="text-3xl font-bold my-4">Daily Statistics</h1>
 {Object.entries({'Customers served':d.served,'Sales':'¥'+d.sales,'Japanese accuracy':rate(d.right,d.replies),'Correct change':rate(d.exact,d.approvals),'XP earned':'+'+d.xp,'Coins earned':'+'+d.coins,'Store stamp':d.served?'✿ Day '+s.day:'Serve 1 customer'}).map(([k,v])=><div key={k} className="flex justify-between border-t border-white/15 py-2">{k}<b>{v}</b></div>)}
 <button className="w-full p-3 bg-emerald-600 rounded-lg mt-3" onClick={()=>{stack.length=0;s.next()}}>Start next day →</button></section></div>}
 </div></div>
}
createRoot(document.querySelector('#root')!).render(<Game/>)
