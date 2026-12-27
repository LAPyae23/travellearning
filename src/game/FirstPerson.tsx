import {useLayoutEffect,useMemo,useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import * as T from 'three'
import {blocked,workplaceSpawn} from './world'
import {Avatar} from './avatar'
import type {Shift} from './shift'

type Route={phase:string,z:number,yaw:number,blocked:(x:number,z:number)=>boolean,interact:()=>void,paused:boolean}
export function FirstPerson({s,walls,setLocked,route}:{route?:Route,s:Shift,walls:number[][],setLocked:(v:boolean)=>void}){
 const {camera,gl}=useThree(),canvas=gl.domElement
 const held=useRef(new Set<string>()),drag=useRef(false)
 const direction=useMemo(()=>new T.Vector3(),[]),side=useMemo(()=>new T.Vector3(),[])
 const body=useRef<T.Group>(null!)
 const offset=useMemo(()=>new T.Vector3(),[])
 const current=useRef(route)
 current.current=route
 const enabled=()=>current.current?!current.current.paused:!s.dialogue&&!s.interviewing&&!s.pc&&s.stage==='walk'
 // The canvas survives street/room transitions. Morning and evening share coordinates but need separate resets.
 useLayoutEffect(()=>{
  const spawn=route?{x:0,y:1.62,z:route.z,yaw:route.yaw}:workplaceSpawn()
  const previous={x:s.player.x,z:s.player.z}
  if(route){s.player.x=0;s.player.z=spawn.z}
  camera.position.set(spawn.x,spawn.y,spawn.z);camera.rotation.set(-.12,spawn.yaw,0,'YXZ')
  function interact(){if(current.current)return current.current.interact();window.dispatchEvent(new Event("store-interact"))}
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
  return ()=>{abort.abort();reset();if(route)Object.assign(s.player,previous);setLocked(false)}
 },[camera,canvas,s,setLocked,route?.phase,route?.z,route?.yaw])
 useFrame((_,dt)=>{
  const p=s.player,b=body.current
  // Axis collision rollback cannot recover a player already outside the room.
  if(route&&(!Number.isFinite(p.x)||!Number.isFinite(p.z)||route.blocked(p.x,p.z))){
   p.x=0;p.z=route.z
   camera.position.set(0,1.62,route.z)
   camera.rotation.set(-.12,route.yaw,0,'YXZ')
  }
  b.visible=enabled()&&s.third&&(!!route||s.zone<0)
  if(!enabled()){p.walking=false;return}
  const has=(a:string,b:string)=>Number(held.current.has(a)||held.current.has(b))
  camera.getWorldDirection(direction);direction.y=0;direction.normalize();side.crossVectors(direction,camera.up)
  direction.multiplyScalar(has('KeyW','ArrowUp')-has('KeyS','ArrowDown')).addScaledVector(side,has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')).normalize().multiplyScalar(Math.min(.08,dt)*3)
  for(const axis of ['x','z'] as const){const pos=route||s.zone<0?p:camera.position,old=pos[axis];pos[axis]+=direction[axis];if(route?route.blocked(pos.x,pos.z):blocked(pos.x,pos.z,walls))pos[axis]=old}
  if(!route&&s.zone>=0)return
  p.walking=direction.lengthSq()>0
  p.step+=direction.length()*6
  b.position.set(p.x,0,p.z);b.rotation.y=camera.rotation.y+Math.PI
  offset.set(.72,.48,1.76).applyAxisAngle(camera.up,camera.rotation.y)
  let distance=s.third?1:0
  for(let sample=1;sample<=20&&distance>0;sample++){
   const i=sample/20
   if(route?route.blocked(p.x+i*offset.x,p.z+i*offset.z):Math.abs(p.x+i*offset.x)>5.85||Math.abs(p.z+i*offset.z)>4.84){distance=(sample-1)/20;break}
  }
  camera.position.set(p.x,1.62,p.z).addScaledVector(offset,distance)
  b.visible=b.visible&&distance>.38
 })
 return <group ref={body}><Avatar person={s.player} shift={s}/>

 </group>
}

export function Beacon({x,y,z,pulse=0,follow}:{x:number,y:number,z:number,pulse?:number,follow?:{x:number,z:number}}){
 const ref=useRef<T.Group>(null!)
 useFrame(({clock})=>{
  const t=clock.elapsedTime,g=ref.current
  g.position.set(follow?.x??x,y+.09*Math.sin(t*4),follow?.z??z)
  g.rotation.y=t*2
  g.scale.setScalar(performance.now()<pulse?1.6+.4*Math.sin(t*15):1)
 })
 return <group ref={ref}>
  <mesh rotation-x={Math.PI} renderOrder={101}><coneGeometry args={[.17,.32,5]}/><meshBasicMaterial color="#ffbe14" depthTest={false} toneMapped={false}/></mesh>
  <mesh rotation-x={Math.PI/2} renderOrder={100}><torusGeometry args={[.23,.022,8,32]}/><meshBasicMaterial color="#fff3aa" depthTest={false}/></mesh>
  <pointLight color="#ffbb34" intensity={2} distance={1.6}/>
 </group>
}
