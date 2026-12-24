import React,{useMemo,useRef,useState} from 'react'
import {Html} from '@react-three/drei'
import {useFrame} from '@react-three/fiber'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin, VRMUtils, type VRM} from '@pixiv/three-vrm'

let customerModel: Promise<VRM> | undefined
function loadCustomerModel() {
 const loader = new GLTFLoader()
 loader.register(parser => new VRMLoaderPlugin(parser))
 return customerModel ??= loader.loadAsync('/models/customer.vrm').then(({userData}) => {
  const vrm = userData.vrm as VRM
  VRMUtils.rotateVRM0(vrm)
  vrm.scene.updateMatrixWorld(true)
  return vrm
 })
}
import {Shift,money,type Person} from './shift'
type XYZ=[number,number,number]
function Box({p,s,c}:{p:XYZ,s:XYZ,c:string}){
 return <mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={c}/></mesh>
}
function Round({p,s,c}:{p:XYZ,s:XYZ,c:string}){
 return <mesh position={p} scale={s} castShadow><sphereGeometry args={[.5,16,12]}/><meshStandardMaterial color={c}/></mesh>
}
function Printed({value,w,h,bg='#193731',ink='#fff9de',flat=false,p}:{value:string,w:number,h:number,bg?:string,ink?:string,flat?:boolean,p:XYZ}){
 const tex=useMemo(()=>{
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=Math.round(384*h/w)
  const ctx=canvas.getContext('2d')!;ctx.fillStyle=bg;ctx.fillRect(0,0,384,canvas.height)
  ctx.fillStyle=ink;ctx.font='900 '+canvas.height*.71+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,192,canvas.height*.54,350)
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t
 },[value,w,h,bg,ink])
 React.useEffect(()=>()=>tex.dispose(),[tex])
 return <mesh position={p} rotation-x={flat?-Math.PI/2:0}><planeGeometry args={[w,h]}/><meshBasicMaterial map={tex}/></mesh>
}
function Product({kind}:{kind:number}){
 const white='#fffae7'
 if(kind===0)return <group><mesh rotation-y={Math.PI/2} scale={[.14,.24,.26]} castShadow><cylinderGeometry args={[.5,.5,1,3]} /><meshStandardMaterial color={white}/></mesh><Box p={[0,-.05,0]} s={[.1,.13,.166]} c="#182f26"/></group>
 if(kind===3)return <group><Box p={[0,-.03,0]} s={[.32,.09,.23]} c="#402327"/><Box p={[0,.025,0]} s={[.32,.03,.23]} c={white}/><Box p={[0,.045,0]} s={[.08,.01,.23]} c="#c33624"/><Printed value="弁当" flat p={[0,.053,0]} w={.076} h={.05} bg="#c33624"/></group>
 const tea=kind===2
 return <group><mesh castShadow><cylinderGeometry args={tea?[.078,.078,.29,20]:[.13,.104,.21,24]}/><meshStandardMaterial color={tea?'#729338':'#dc4526'}/></mesh>
 <mesh position-y={tea?.16:.11}><cylinderGeometry args={tea?[.05,.05,.06,16]:[.133,.133,.025,24]}/><meshStandardMaterial color={white}/></mesh>
 <Printed value={tea?'茶':'麺'} p={[0,0,tea?.08:.122]} w={.108} h={.11} bg={tea?'#347348':'#c4371c'}/></group>
}
export function Ruby({s,text=s.task.question}:{s:Shift,text?:string}){
 return <>{text.split(/([一-龯]+\[[^\]]+\])/).map((part,i)=>{
 const [base,reading]=part.split('[')
 return reading?<ruby key={i}>{base}{s.ruby&&s.level>=4&&<rt>{reading.slice(0,-1)}</rt>}</ruby>:part
 })}</>
}
function Customer({p,s,useModel}:{p:Person,s:Shift,useModel:boolean}){
 const [model,setModel]=useState<VRM>()
 // Only one customer uses the shared VRM scene at a time.
 React.useEffect(()=>{
  if(!useModel)return
  let active=true
  loadCustomerModel().then(vrm=>{if(active)setModel(vrm)}).catch(console.warn)
  return ()=>{active=false}
 },[useModel])
 const basket=useRef<T.Group>(null!)
 const body=useRef<T.Group>(null!),legs=useRef<T.Group>(null!),arm=useRef<T.Group>(null!)
 const color=['#ae3e44','#317f97','#d59430','#734595'][p.id%4],skin=['#f6b880','#f1bf9b','#ba754e'][p.id%3],hair=['#342631','#773e22','#242335'][p.id%3]
 const paying=s.customer===p&&s.stage==='cash'
 const serving=s.customer===p&&s.checkout
 useFrame((_,delta)=>{
  if(model&&useModel){
   const rig=model.humanoid
   const stride=p.walking?Math.sin(p.step)*.34:0
   rig.getNormalizedBoneNode('leftUpperLeg')!.rotation.x=stride
   rig.getNormalizedBoneNode('rightUpperLeg')!.rotation.x=-stride
   const right=rig.getNormalizedBoneNode('rightUpperArm')!
   right.rotation.z=1.1
   right.rotation.y=paying?-.9:p.wait>0&&!p.holding?-.6:stride*.5
   rig.getNormalizedBoneNode('leftUpperArm')!.rotation.z=-1.1
   model.update(Math.min(delta,.05))
  }
  const b=body.current
  b.position.set(p.x,p.walking?Math.abs(Math.sin(p.step))*.041:0,p.z);b.rotation.y=p.angle
  legs.current.children.forEach((o,i)=>o.rotation.x=p.walking?Math.sin(p.step+i*Math.PI)*.5:0)
  const reach=Math.min(1,p.wait/.35)
  if(basket.current){
   const tray=basket.current
   tray.visible=p.wait>0
   for(let j=0;j<2;j++){
    const item=tray.children[j+1],t=T.MathUtils.clamp((p.wait-.29-j*.48)/.54,0,1)
    item.visible=t>0
    item.position.set((j-.5)*.248,.145+.16*Math.sin(t*Math.PI),.16*(1-t))
   }
  }
  arm.current.rotation.x=paying?-1.42:p.wait>0&&!p.holding?-1.18*reach:p.holding?-.8:p.walking?Math.sin(p.step)*.43:0
 })
 const showModel=!!model&&useModel
 return <group ref={body}>
 {showModel&&<primitive object={model.scene}/>}
 {showModel&&paying&&<Printed p={[.3,1.24,.54]} value={'¥'+s.paid} w={.31} h={.13} bg="#eedbb0" ink="#473c50"/>}
 <group visible={!showModel}>
 <group ref={legs}>{[-1,1].map(i=><group key={i} position={[i*.11,.83,0]}><Box p={[0,-.37,0]} s={[.18,.74,.21]} c="#27354a"/><Box p={[0,-.755,.04]} s={[.19,.14,.29]} c="#eee5d5"/></group>)}</group>
 <Box p={[0,1.05,0]} s={[.49,.59,.32]} c={color}/>
 <Box p={[0,1.35,0]} s={[.17,.17,.17]} c={skin}/>
 <Round p={[0,1.58,0]} s={[.5,.54,.48]} c={skin}/>
 <Round p={[0,1.69,-.06]} s={[.55,.445,.52]} c={hair}/>
 <Round p={[-.103,1.76,.14]} s={[.34,.155,.19]} c={hair}/>
 {p.id%2===0&&<Round p={[0,1.75,-.29]} s={[.29,.29,.28]} c={hair}/>}
 {[-1,1].map(i=><group key={i}><Round p={[i*.095,1.59,.221]} s={[.046,.068,.032]} c="#272034"/>
 <Round p={[i*.129,1.527,.194]} s={[.059,.024,.024]} c="#df775c"/>
 <group ref={i===1?arm:undefined} position={[i*.303,1.29,0]}>
 <Box p={[0,-.19,0]} s={[.139,.43,.177]} c={color}/><Round p={[0,-.46,0]} s={[.15,.18,.15]} c={skin}/>
 {paying&&i===1&&<group position={[0,-.56,.02]} rotation-x={1.42}><Box p={[0,0,0]} s={[.34,.16,.01]} c="#dec59d"/><Printed p={[0,0,.008]} value={'¥'+s.paid} w={.31} h={.13} bg="#eedbb0" ink="#473c50"/></group>}
 </group></group>)}
 <Round p={[0,1.48,.218]} s={[.074,.017,.02]} c="#933d40"/>
 </group>
 {!serving&&<group ref={basket} position={[.26,.85,.4]}><Box p={[0,0,0]} s={[.55,.215,.329]} c="#cd5035"/>
 {p.items.map((kind,j)=><group key={j} scale={.78} position={[(j-.5)*.248,.145,0]}><Product kind={kind}/></group>)}</group>}
 {!p.exit&&(!s.checkout||serving)&&!paying&&<Html center position={[0,2.09,0]} zIndexRange={[5,1]} style={{pointerEvents:'none'}}>
 <div className={'bubble '+(serving?'big':'')}>{serving?s.listening?"♫　聞いてください":<><Ruby s={s}/>{s.level>=4&&s.hints>0&&<div className="hint">{s.hints===1?s.task.en:s.task.my}</div>}</>:p.ready?'お願いします！':p.holding?'レジへ':'こんにちは！'}</div></Html>}
 </group>
}
function Stock({kind,index,s}:{kind:number,index:number,s:Shift}){
 const [hot,set]=useState(false)
 return <group position={[-3.33+(index?-.216:.216),kind===3?1.133:kind===2?1.19:1.17,-2.5]} rotation-y={Math.PI} onPointerOver={()=>set(true)} onPointerOut={()=>set(false)} onClick={e=>{e.stopPropagation();s.scan(index)}}>
 <Product kind={kind}/><mesh><boxGeometry args={[.37,.34,.32]}/><meshBasicMaterial transparent opacity={hot?.32:0} color="#33ff95" depthWrite={false}/></mesh></group>
}
function Cash({value,i,choose}:{value:number,i:number,choose:()=>void}){
 const [hot,set]=useState(false),c=hot?'#5dffaf':['#b8d6df','#f1c76e','#e3e4e1','#d7dada','#dc965e','#bfcbd9'][i]
 return <group position={[(1-i%3)*.343,.05,i<3?.146:-.146]} onPointerEnter={()=>set(true)} onPointerLeave={()=>set(false)} onClick={e=>{e.stopPropagation();choose()}}>
 <Box p={[0,0,0]} s={[.321,.025,.27]} c={hot?'#187355':'#37444d'}/>
 {i===0?<Box p={[0,.049,0]} s={[.295,.069,.167]} c={c}/>:<mesh position-y={.045}><cylinderGeometry args={[.119,.119,.075,32]}/><meshStandardMaterial color={c}/></mesh>}
 <group rotation-y={Math.PI}><Printed flat p={[0,.086,0]} w={i?.18:.255} h={.098} bg={c} ink="#13253a" value={'¥'+value}/></group></group>
}
export function Scene({s,choose}:{s:Shift,choose:(v:number)=>void}){
 return <>
 {s.people.map((p,index)=><Customer key={p.id} p={p} s={s} useModel={index===0}/>)}
 {s.stage==='scan'&&s.customer?.items.map((kind,i)=>!s.scanned.includes(i)&&<Stock key={i} kind={kind} index={i} s={s}/>)}
 {s.stage==='cash'&&<group position={[-3.36,1.1,-2.89]}>
 <Box p={[0,0,0]} s={[1.12,.105,.68]} c="#172333"/>
 {money.map((v,i)=><Cash key={v} value={v} i={i} choose={()=>choose(v)}/>)}
 </group>}
 </>
}
