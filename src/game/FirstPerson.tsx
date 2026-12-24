import {useEffect,useMemo,useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import * as T from 'three'
import {blocked,workplaceSpawn} from './world'
import {Avatar} from './avatar'
import type {Shift} from './shift'

export function FirstPerson({s,walls,setLocked}:{s:Shift,walls:number[][],setLocked:(v:boolean)=>void}){
 const {camera,gl}=useThree(),canvas=gl.domElement
 const held=useRef(new Set<string>()),drag=useRef(false)
 const direction=useMemo(()=>new T.Vector3(),[]),side=useMemo(()=>new T.Vector3(),[])
 const body=useRef<T.Group>(null!)
 const offset=useMemo(()=>new T.Vector3(),[])
 const enabled=()=>!s.interviewing&&!s.pc&&s.stage==='walk'
 useEffect(()=>{
  const spawn=workplaceSpawn()
  camera.position.set(spawn.x,spawn.y,spawn.z);camera.rotation.set(-.12,spawn.yaw,0,'YXZ')
  function interact(){window.dispatchEvent(new Event("store-interact"))}
  function key(e:KeyboardEvent){
   if(e.code==="KeyC"&&!e.repeat){s.third=!s.third;s.render()}
   if(!enabled()||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return
   if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();held.current.add(e.code)}
   if(e.code==='KeyE'&&!e.repeat)interact()
  }
  function up(e:KeyboardEvent){held.current.delete(e.code)}
  function reset(){held.current.clear();drag.current=false}
  function lock(){reset();setLocked(document.pointerLockElement===canvas)}
  let pendingClick=false,travel=0
  function down(e:PointerEvent){
   pendingClick=false;travel=0
   if(!enabled())return
   if(e.button===2){drag.current=true;return}
   if(e.button!==0)return
   if(document.pointerLockElement===canvas){interact();return}
   drag.current=true;pendingClick=true
   try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
  function move(e:MouseEvent){
   if(!enabled()||(!drag.current&&document.pointerLockElement!==canvas))return
   travel+=Math.abs(e.movementX)+Math.abs(e.movementY)
   camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.002
   camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-e.movementY*.002,-1.45,1.45)
  }
  function release(){if(pendingClick&&!document.pointerLockElement&&travel<4&&enabled())interact();pendingClick=false;drag.current=false}
  function menu(e:Event){e.preventDefault()}
  const abort=new AbortController(),opts={signal:abort.signal}
  window.addEventListener('keydown',key,opts);window.addEventListener('keyup',up,opts)
  window.addEventListener('blur',reset,opts);document.addEventListener('pointerlockchange',lock,opts)
  canvas.addEventListener('pointerdown',down,opts);canvas.addEventListener('contextmenu',menu,opts)
  window.addEventListener('mousemove',move,opts);window.addEventListener('pointerup',release,opts)
  return ()=>{abort.abort();reset();setLocked(false)}
 },[camera,canvas,s,setLocked])
 useFrame((_,dt)=>{
  const p=s.player,b=body.current
  b.visible=enabled()&&s.third&&s.zone<0
  if(!enabled()){p.walking=false;return}
  const has=(a:string,b:string)=>Number(held.current.has(a)||held.current.has(b))
  camera.getWorldDirection(direction);direction.y=0;direction.normalize();side.crossVectors(direction,camera.up)
  direction.multiplyScalar(has('KeyW','ArrowUp')-has('KeyS','ArrowDown')).addScaledVector(side,has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')).normalize().multiplyScalar(Math.min(.08,dt)*3)
  for(const axis of ['x','z'] as const){const pos=s.zone<0?p:camera.position,old=pos[axis];pos[axis]+=direction[axis];if(blocked(pos.x,pos.z,walls))pos[axis]=old}
  if(s.zone>=0)return
  p.walking=direction.lengthSq()>0
  p.step+=direction.length()*6
  b.position.set(p.x,0,p.z);b.rotation.y=camera.rotation.y+Math.PI
  offset.set(.42,.36,1.32).applyAxisAngle(camera.up,camera.rotation.y)
  let distance=s.third?1:0
  for(let i=.05;i<=distance;i+=.05){
   if(Math.abs(p.x+i*offset.x)>5.85||Math.abs(p.z+i*offset.z)>4.84){distance=i-.05;break}
  }
  camera.position.set(p.x,1.62,p.z).addScaledVector(offset,distance)
  b.visible=b.visible&&distance>.22
 })
 return <group ref={body}><Avatar person={s.player} shift={s}/>
 <mesh position={[0,1.12,0]}><boxGeometry args={[.41,.48,.285]}/><meshStandardMaterial color="#007c69"/></mesh>
 </group>
}
