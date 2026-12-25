import {FuriganaText} from '../components/FuriganaText'
import type {Profile} from '../services/storageService'
import React,{useMemo,useRef,useState} from 'react'
import {Html} from '@react-three/drei'
import {useFrame} from '@react-three/fiber'
import * as T from 'three'
import {Avatar,roleFor} from './avatar'
import {Shift,money,shopper,stations,type Person} from './shift'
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
function Customer({p,s,learner}:{p:Person,s:Shift,learner:Profile}){
 const basket=useRef<T.Group>(null!),body=useRef<T.Group>(null!)
 const paying=s.customer===p&&s.stage==='cash'
 const serving=s.customer===p&&s.checkout
 useFrame(()=>{
  const b=body.current
  b.position.set(p.x,p.walking?Math.abs(Math.sin(p.step))*.041:0,p.z);b.rotation.y=p.angle
  if(basket.current){
   const tray=basket.current
   tray.visible=p.wait>0
   for(let j=0;j<2;j++){
    const item=tray.children[j+1],t=T.MathUtils.clamp((p.wait-.29-j*.48)/.54,0,1)
    item.visible=t>0
    item.position.set((j-.5)*.248,.145+.16*Math.sin(t*Math.PI),.16*(1-t))
   }
  }
 })
 return <group ref={body}>
 <Avatar person={p} shift={s}/>
 <Printed p={[.12,1.29,.15]} w={.23} h={.08} value={roleFor(p.id)} bg={['#813e60','#286685','#5f5450','#963f31'][p.id%4]}/>
 {paying&&<Printed p={[.3,1.24,.54]} value={'¥'+s.paid} w={.31} h={.13} bg="#eedbb0" ink="#473c50"/>}
 {!serving&&<group ref={basket} position={[.26,.85,.4]}><Box p={[0,0,0]} s={[.55,.215,.329]} c="#cd5035"/>
 {p.items.map((kind,j)=><group key={j} scale={.78} position={[(j-.5)*.248,.145,0]}><Product kind={kind}/></group>)}</group>}
 {!p.exit&&(!s.checkout||serving)&&!paying&&<Html center position={[0,2.09,0]} zIndexRange={[5,1]} style={{pointerEvents:'none'}}>
 <div className={'bubble '+(serving?'big':'')}>{serving?s.listening?<FuriganaText p={learner} enabled={s.ruby} text="♫　聞いてください"/>:<><FuriganaText p={learner} enabled={s.ruby} text={s.task.question}/>{s.level>=4&&s.hints>0&&<div className="hint">{s.hints===1?s.task.en:s.task.my}</div>}</>:p.ready?<FuriganaText p={learner} enabled={s.ruby} text="お願いします！"/>:p.holding?'レジへ':'こんにちは！'}</div></Html>}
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
const clerk={...shopper(0),id:-2,walking:false}
export function Scene({s,choose,learner}:{s:Shift,learner:Profile,choose:(v:number)=>void}){

 return <>
 <group position={[-4.79,0,-3.67]} rotation-y={.36}><Avatar person={clerk} shift={s}/><Printed p={[.11,1.28,.16]} value="店員" w={.17} h={.08}/></group>
 {s.stage==="walk"&&!s.pc&&!s.dialogue&&<Stations s={s}/>}
 {s.theft&&<Suspect s={s}/>}
 {s.people.map(p=><Customer learner={learner} key={p.id} p={p} s={s}/>)}
 {s.stage==='scan'&&s.customer?.items.map((kind,i)=>!s.scanned.includes(i)&&<Stock key={i} kind={kind} index={i} s={s}/>)}
 {s.stage==='cash'&&<Drawer s={s} choose={choose}/>}
 </>
}

function Tender({value,index}:{value:number,index:number}){
 const ref=useRef<T.Group>(null!),age=useRef(0)
 const i=money.indexOf(value)
 useFrame((_,dt)=>{
  age.current+=dt
  const t=T.MathUtils.smoothstep(age.current,0,.48)
  ref.current.position.set(
   T.MathUtils.lerp((1-i%3)*.343,(index%4-1.5)*.148,t),
   T.MathUtils.lerp(.15,.036+.009*Math.floor(index/4),t),
   T.MathUtils.lerp(i<3?.146:-.146,.64+.105*(Math.floor(index/4)%2),t))
 })
 return <group ref={ref}>
 {i===0?<Box p={[0,0,0]} s={[.205,.009,.096]} c="#b8d6df"/>:
 <mesh><cylinderGeometry args={[.055,.055,.012,24]}/><meshStandardMaterial color={i===4?'#dc965e':'#efcd85'}/></mesh>}
 <group rotation-y={Math.PI}><Printed flat p={[0,.008,0]} w={i?.08:.16} h={.045} value={'¥'+value}/></group>
 </group>
}
function Drawer({s,choose}:{s:Shift,choose:(v:number)=>void}){
 const slide=useRef<T.Group>(null!),age=useRef(0)
 useFrame((_,dt)=>{
  age.current+=dt
  slide.current.position.z=.62*(1-T.MathUtils.smoothstep(age.current,0,.45))
 })
 return <group position={[-3.51,1.1,-3.08]}>
 <group ref={slide}>
 <Box p={[0,0,0]} s={[1.12,.105,.68]} c="#172333"/>
 {money.map((v,i)=><Cash key={v} value={v} i={i} choose={()=>{if(age.current>=.45)choose(v)}}/>)}
 </group>
 <Box p={[0,0,.69]} s={[.81,.055,.38]} c="#007c69"/>
 {s.drawer.map((v,i)=><Tender key={i+'-'+v} value={v} index={i}/>)}
 </group>
}

function Suspect({s}:{s:Shift}){
 const p=useMemo(()=>shopper(1),[])
 const body=useRef<T.Group>(null!),broom=useRef<T.Group>(null!),stars=useRef<T.Group>(null!)
 const item=useRef<T.Group>(null!)
 const event=s.theft!
 const caught=event.phase==='caught'
 useFrame((_,dt)=>{
  const {x,z,age,phase}=event
  p.walking=phase==='run'||phase==='slow'
  p.step+=dt*(phase==='run'?16:6)
  body.current.position.set(x,0,z)
  body.current.rotation.y=phase==='grab'?Math.PI/2:caught?0:Math.PI
  item.current.position.set(.25,caught?Math.max(.13,1-age*3):1,phase==='grab'?.58-.3*Math.min(1,age):.28)
  if(caught){
   broom.current.rotation.z=-1.3+1.8*Math.sin(Math.min(1,age*3)*Math.PI)
   stars.current.rotation.y=age*5
   stars.current.scale.setScalar(Math.min(1,age*5))
  }
 })
 return <group ref={body} onClick={()=>s.bonk()}>
 <Avatar person={p} shift={s}/>
 <Box p={[0,1.51,.12]} s={[.29,.085,.065]} c="#111327"/>
 <group ref={item}><Product kind={2}/></group>
 <Html center position={[0,2.1,0]} style={{pointerEvents:'none'}}><div className="bubble">{caught?'すみません！許してください！':'⚠️'}</div></Html>
 {caught&&<>
 <group ref={broom} position={[.56,.83,.3]}>
 <Box p={[0,.4,0]} s={[.04,1,.04]} c="#91502c"/>
 <Box p={[0,.96,0]} s={[.34,.22,.14]} c="#ffc046"/>
 </group>
 <group ref={stars} position={[0,1.84,0]}>
 {Array.from({length:7},(_,i)=><Html key={i} center position={[.45*Math.cos(i*.9),.1*Math.sin(i*2),.45*Math.sin(i*.9)]} style={{pointerEvents:'none',color:'gold',fontSize:26}}>★</Html>)}
 </group></>}
 </group>
}

import {Beacon} from './FirstPerson'


function Stations({s}:{s:Shift}){
 const id=s.nextDuty
 const guest=useMemo(()=>({...shopper(s.level===1?4:2),walking:false,ready:true}),[s.level])
 const candidate=useMemo(()=>({...shopper(1),walking:false}),[])
 const angry=id==='complaint'
 return <>
 {s.tasks.map((key,i)=>{
  if(i<s.progress||s.tasks.indexOf(key,s.progress)!==i)return null
  const [title,x,y,z]=stations[key]
  const active=id===key
  if(!active&&s.level!==1)return null
  return <group key={key}>
   {active&&<Beacon x={x} y={y} z={z} follow={key==='catch'?s.theft:undefined}/>}
   {key!=='catch'&&<Html center position={[x,y+.32,z]} zIndexRange={[6,1]} style={{pointerEvents:'none',whiteSpace:'nowrap'}}>
    <b className={angry&&active?'animate-pulse bg-red-600':'bg-slate-900'} style={{padding:'4px 8px',borderRadius:8,color:active?'#ffe578':'white'}}>{angry&&active?'💢 ':''}[E] {title}</b>
   </Html>}
  </group>
 })}
 {(angry||id==='exchange')&&<group position={[-3.36,0,-1.57]} rotation-y={Math.PI}><Avatar person={guest} shift={s}/></group>}
 {s.level===1&&<group position={[-3.55,0,3.64]} rotation-y={Math.PI}>
  {id&&<Avatar person={candidate} shift={s}/>}
  <Box p={[0,.38,.68]} s={[1.38,.76,.56]} c="#955e40"/>
  <Box p={[0,.78,.68]} s={[1.48,.06,.66]} c="#ffd398"/>
  <Printed p={[0,.55,.97]} w={.72} h={.25} value="面接"/>
  <Box p={[0,.82,.68]} s={[.24,.016,.31]} c="#fffbea"/>
 </group>}
 {s.level===4&&<group position={[-4.48,1.32,-2.55]} rotation-y={Math.PI}>
  <Box p={[0,0,0]} s={[.86,.55,.55]} c="#ebe7de"/>
  <Box p={[-.08,0,.28]} s={[.64,.43,.02]} c="#20232d"/>
  <mesh position={[-.08,0,.3]}><boxGeometry args={[.53,.32,.02]}/><meshBasicMaterial color={s.heating?'#ff8624':'#455060'} toneMapped={false}/></mesh>
  {s.heating>0&&<><pointLight position={[0,0,.52]} intensity={3} color="orange"/><group position={[-.08,-.08,.32]}><Product kind={3}/></group></>}
  <Round p={[.33,-.1,.29]} s={[.12,.12,.07]} c="#393638"/>
  <Printed p={[.33,.09,.29]} w={.15} h={.09} value={s.heating?s.heating.toFixed(1):'0:00'}/>
 </group>}
 {s.level===3&&<>
  {[-1,1].map((side,i)=>s.progress<=i&&<group key={side} position={[side*1.16,.32,1.65]}>
   <Box p={[0,0,0]} s={[.56,.62,.62]} c="#c99556"/>
   <Box p={[0,.315,0]} s={[.58,.02,.12]} c="#ffe0a5"/>
   <Printed p={[0,0,.315]} w={.43} h={.17} value="品出し"/>
  </group>)}
  <group position={[-1.8,1.23,-2.55]}>
   <Box p={[0,0,0]} s={[.53,.37,.48]} c="#dfa153"/>
   <Box p={[0,.19,0]} s={[.11,.02,.5]} c="#fff3db"/>
   <Printed p={[0,0,.25]} w={.46} h={.16} value="宅急便"/>
  </group>
 </>}
 </>
}
