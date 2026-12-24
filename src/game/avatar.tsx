import {useEffect,useMemo,useRef,useSyncExternalStore} from 'react'
import {useFrame} from '@react-three/fiber'
import {useGLTF} from '@react-three/drei'
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {SkeletonUtils} from 'three-stdlib'
import * as T from 'three'
import type {Person,Shift} from './shift'

const url='/models/customer.vrm'

const roles=['grandma','student','salaryman','manager','angry','casual'] as const
export const roleFor=(id:number)=>roles[id%roles.length]??'student'
const salaryman='/models/salaryman.vrm',casual='/models/customer2.vrm'
const models={student:url,salaryman,manager:salaryman,angry:salaryman,grandma:casual,casual}
const loaded=new Map<string,GLTF>()
const listeners=new Set<()=>void>()
const subscribe=(notify:()=>void)=>{listeners.add(notify);return ()=>{listeners.delete(notify)}}
const requested=new Set<string>()
function loadCustomer(path:string){
 if(path===url||requested.has(path))return
 requested.add(path)
 new GLTFLoader(new T.LoadingManager()).loadAsync(path).then(model=>{
  loaded.set(path,model)
  listeners.forEach(notify=>notify())
 }).catch(()=>requested.delete(path))
}
export const speech={customer:-1,token:0,greeting:0}
type Bind={mesh:number,index:number,weight:number}
export function Avatar({person:p,shift:s}:{person:Person,shift:Shift}){
 const base=useGLTF(url)
 const role=roleFor(p.id)
 useEffect(()=>loadCustomer(models[role]),[role])
 const asset=useSyncExternalStore(subscribe,()=>loaded.get(models[role]))??base
 const avatar=useMemo(()=>{
  const root=SkeletonUtils.clone(asset.scene)
  const original:T.Object3D[]=[],copies:T.Object3D[]=[]
  asset.scene.traverse(o=>original.push(o))
  root.traverse(o=>copies.push(o))
  const meta=asset.parser.json.extensions.VRM
  const bones:Record<string,T.Object3D>={}
  for(const {bone,node} of meta.humanoid.humanBones)
   bones[bone]=root.getObjectByName(asset.parser.json.nodes[node].name)!
  const expressions:Record<string,((value:number)=>void)[]>={}
  for(const group of meta.blendShapeMaster.blendShapeGroups){
   expressions[group.presetName]=group.binds.flatMap((bind:Bind)=>original.flatMap((o,i)=>{
    const mesh=copies[i] as T.SkinnedMesh
    if(asset.parser.associations.get(o)?.meshes!==bind.mesh||!mesh.morphTargetInfluences)return []
    return [(value:number)=>{mesh.morphTargetInfluences![bind.index]=value*bind.weight/100}]
   }))
  }
  root.rotation.y=Math.PI
  const box=new T.Box3().setFromObject(root,true),scale=1.68/(box.max.y-box.min.y)
  root.scale.setScalar(scale);root.position.y=-box.min.y*scale
  root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
  const tinted:T.MeshStandardMaterial[]=[]
  const tint=(mat:T.MeshStandardMaterial)=>{
   if(!mat.color||!/cloth|shirt|jacket|uniform|wear|coat|tops|服/i.test(mat.name))return mat
   const copy=mat.clone()
   copy.color.multiply(new T.Color(['#96cbff','#ffb990','#afffd3','#e6acff'][Math.abs(p.id)%4]))
   tinted.push(copy)
   return copy
  }
  root.traverse(o=>{
   if(o instanceof T.Mesh)o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material)
  })
  return {root,bones,expressions,tinted}
 },[asset,p.id])
 useEffect(()=>()=>{avatar.tinted.forEach(m=>m.dispose());avatar.root.traverse(o=>{if(o instanceof T.SkinnedMesh)o.skeleton.dispose()})},[avatar])
 const motion=useRef({age:0,blink:3+Math.random()*2,bow:-10,queued:false,leaving:false,greeting:speech.greeting})
 useFrame((_,dt)=>{
  const m=motion.current;m.age+=dt
  const now=m.age
  if((p.ready&&!m.queued)||(p.exit&&!m.leaving))m.bow=now
  if(p.id===-2&&m.greeting!==speech.greeting){m.bow=now;m.greeting=speech.greeting}
  m.queued=p.ready;m.leaving=p.exit
  const bow=Math.sin(Math.PI*Math.min(1,now-m.bow))
  const stride=p.walking?Math.sin(p.step):0
  const pose=(name:string,x:number,y=0,z=0)=>{
   const b=avatar.bones[name];if(!b)return
   const smooth=(a:number,v:number)=>T.MathUtils.damp(a,v,12,dt)
   b.rotation.set(smooth(b.rotation.x,x),smooth(b.rotation.y,y),smooth(b.rotation.z,z))
  }
  const serving=s.customer===p
  const reach=serving&&s.stage==='cash'||p.wait>0&&!p.holding
  pose('leftUpperLeg',stride*.42);pose('rightUpperLeg',-stride*.42)
  pose('leftLowerLeg',-.29*Math.max(0,-stride));pose('rightLowerLeg',-.29*Math.max(0,stride))
  pose('leftUpperArm',0,-stride*.27,1.25)
  pose('rightUpperArm',0,reach?1.22:stride*.27,now<2?-.2:-1.25)
  pose('rightLowerArm',0,reach?.35:0,now<2?.95+.17*Math.sin(now*14):0)
  pose('chest',-.43*bow+.021*Math.sin(now*2));pose('head',-.16*bow+.035*Math.sin(now),.16*Math.sin(now*.84+p.id))
  if(now>m.blink+.18)m.blink=now+3+Math.random()*2
  const expr=(name:string,v:number)=>avatar.expressions[name]?.forEach(set=>set(v))
  expr('blink',now>=m.blink?Math.sin(Math.PI*(now-m.blink)/.18):0)
  const talking=speech.customer===p.id&&window.speechSynthesis?.speaking
  expr('a',talking?.38+.32*Math.sin(now*19):0);expr('o',talking?.18+.14*Math.sin(now*12):0)
  expr('joy',serving&&s.stage==='cash'||p.exit?.56:role==='grandma'?.28:role==='student'?.22:0)
  expr('sorrow',serving&&s.stage==='reply'&&s.tries>0?.54:0)
  expr('angry',(role==='angry'||role==='manager')&&(p.ready||s.careerSpeaker===p.id)&&!serving?.48:0)
 })
 return <primitive object={avatar.root} dispose={null}/>
}
