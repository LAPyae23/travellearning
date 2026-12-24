import {useEffect,useMemo,useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import * as T from 'three'
import {blocked,workplaceSpawn} from './world'
import type {Shift} from './shift'

export function FirstPerson({s,walls,setLocked,career=false}:{s:Shift,walls:number[][],setLocked:(v:boolean)=>void,career?:boolean}){
 const {camera,gl,scene}=useThree(),canvas=gl.domElement
 const held=useRef(new Set<string>()),drag=useRef(false)
 const direction=useMemo(()=>new T.Vector3(),[]),side=useMemo(()=>new T.Vector3(),[])
 const enabled=()=>!s.pc&&s.stage==='walk'
 useEffect(()=>{
  const spawn=workplaceSpawn(career?s.workplace===5?1:s.workplace:5)
  camera.position.set(spawn.x,spawn.y,spawn.z);camera.rotation.set(-.12,spawn.yaw,0,'YXZ')
  const ray=new T.Raycaster();ray.far=2.8
  function interact(){
   if(!career){window.dispatchEvent(new Event("store-interact"));return}
   camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2(),camera)
   const hit=ray.intersectObjects(scene.children,true).find(h=>h.object instanceof T.Mesh&&h.object.visible)
   for(let obj=hit?.object;obj;obj=obj.parent??undefined){
    if(obj.userData.station){obj.userData.station();break}
   }
  }
  function key(e:KeyboardEvent){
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
 },[camera,canvas,scene,s,career,setLocked])
 useFrame((_,dt)=>{
  if(!enabled()||!held.current.size)return
  const has=(a:string,b:string)=>Number(held.current.has(a)||held.current.has(b))
  camera.getWorldDirection(direction);direction.y=0;direction.normalize();side.crossVectors(direction,camera.up)
  direction.multiplyScalar(has('KeyW','ArrowUp')-has('KeyS','ArrowDown')).addScaledVector(side,has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')).normalize().multiplyScalar(Math.min(.08,dt)*3)
  for(const axis of ['x','z'] as const){const pos=camera.position,old=pos[axis];pos[axis]+=direction[axis];if(blocked(pos.x,pos.z,walls))pos[axis]=old}
 })
 return null
}
