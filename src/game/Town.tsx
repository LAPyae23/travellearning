import {useMemo,useState} from 'react'
import {useGLTF} from '@react-three/drei'
import {Box3, Vector3} from 'three'
import {Html} from './Html'

type Spot={file:string,x:number,z:number,ja?:string,kana?:string,my?:string}
// z<0 is north of the road. Edit this list to move or add buildings.
const spots:Spot[]=[
 {file:'convenience_store',x:0,z:-10.4,ja:'コンビニ',kana:'こんびに',my:'ကွန်ဘီနီ စတိုးဆိုင်'},
 {file:'ramen_shop',x:-11.6,z:-10.2,ja:'ラーメン屋',kana:'らーめんや',my:'ရာမန်ဆိုင်'},
 {file:'bakery',x:11.6,z:-10.2,ja:'パン屋',kana:'ぱんや',my:'ပေါင်မုန့်ဆိုင်'},
 {file:'post_office',x:-12.6,z:10.2,ja:'郵便局',kana:'ゆうびんきょく',my:'စာတိုက်'},
 {file:'house_traditional',x:0,z:11.4,ja:'家',kana:'いえ',my:'အိမ်'},
 {file:'house_small',x:12.6,z:10.5},
 {file:'bus_stop',x:21,z:8.5,ja:'バス停',kana:'ばすてい',my:'ဘတ်စ်ကားမှတ်တိုင်'},
]

// Ground footprints measured from the decoded GLBs, available before loading.
const sizes:Record<string,[number,number]>={
 convenience_store:[11.5,8.75], ramen_shop:[11.01,8.37], bakery:[11.01,8.37],
 post_office:[11.01,8.38], house_traditional:[13.5,10.81], house_small:[11,9.06],
 bus_stop:[13.08,10],
}
const places=spots.map(s=>{
 const scale=s.file === 'bus_stop' ? 0.45 : 1
 const [w,d]=sizes[s.file]
 return {...s,scale,halfWidth:w*scale/2,halfDepth:d*scale/2}
})
const trees = [-18,-6,6,18].flatMap(x => [-4.8,4.8].map(z => ({x,z})))

export function townBlocked(x:number,z:number){
 return Math.abs(x)>24 || Math.abs(z)>23 ||
  trees.some(t => (x-t.x)**2 + (z-t.z)**2 < .38**2) ||
  places.some(p=>
  Math.abs(x-p.x)<p.halfWidth+.2 && Math.abs(z-p.z)<p.halfDepth+.2)
}

function entrance(file:string){
 const p=places.find(s=>s.file===file)!
 return p.z-Math.sign(p.z)*(p.halfDepth+.75)
}
const home=entrance('house_traditional'), work=entrance('convenience_store')
export function commute(late:boolean){
 return {spawn:late?work:home, destination:late?home:work}
}

function Place({s}:{s:typeof places[number]}){
 const {scene}=useGLTF(`/models/town/${s.file}.glb`,true,true)
 const [open,setOpen]=useState(false)
 const {model,height}=useMemo(()=>{
  const model=scene.clone(true)
  const box=new Box3().setFromObject(model),c=box.getCenter(new Vector3())
  model.position.sub(new Vector3(c.x,box.min.y,c.z))
  return {model,height:(box.max.y-box.min.y)*s.scale}
 },[scene,s])
 const turn=s.z<0
 return <group position={[s.x,0,s.z]} dispose={null}>
  <group rotation-y={turn?Math.PI:0} scale={s.scale}><primitive object={model}/></group>
  {s.ja&&<Html position={[0,Math.min(height+.4,4.6),-Math.sign(s.z)*s.halfDepth]} center zIndexRange={[5,0]}>
   <button onClick={()=>setOpen(!open)} aria-expanded={open} style={{background:'#1d3048',color:'white',padding:'6px 10px',borderRadius:8,whiteSpace:'nowrap'}}>
    {s.ja}{open&&<><br/>{s.kana}<br/>{s.my}</>}
   </button>
  </Html>}
 </group>
}

function Ground({x,z,w,d,y,color}:{x:number,z:number,w:number,d:number,y:number,color:string}){
 return <mesh position={[x,y,z]} rotation-x={-Math.PI/2}>
  <planeGeometry args={[w,d]}/><meshStandardMaterial color={color}/>
 </mesh>
}
const blossoms = [[0,2.8,0,1],[-.6,2.4,.2,.7],[.6,2.5,-.2,.7]]
function Tree({x,z}:{x:number,z:number}){
 return <group position={[x,0,z]}>
  <mesh position-y={1.2}>
   <cylinderGeometry args={[.12,.18,2.4,6]}/>
   <meshStandardMaterial color="#6b4232"/>
  </mesh>
  {blossoms.map(([a,b,c,r])=>
   <mesh key={a} position={[a,b,c]}>
    <icosahedronGeometry args={[r,1]}/>
    <meshStandardMaterial color="#f4a9bd" flatShading/>
   </mesh>)}
 </group>
}

export function Town(){
 return <>
  <Ground x={0} z={0} w={110} d={110} y={-.02} color="#8fb873"/>
  <Ground x={0} z={0} w={64} d={7} y={0} color="#555b63"/>
  {[-1,1].map(i=><Ground key={i} x={0} z={i*7.75} w={56} d={8.5} y={-.01} color="#c6bdab"/>)}
  {Array.from({length:8},(_,i)=><Ground key={i} x={0} z={i*.8-2.8} w={3.5} d={.4} y={.012} color="#fff9e6"/>)}
  {trees.map(({x,z})=><Tree key={x+","+z} x={x} z={z}/>)}
  {places.map(s=><Place key={s.file+s.x} s={s}/>)}
 </>
}
