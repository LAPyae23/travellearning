import * as T from 'three'
export type Target={name:string; action:string; use:()=>string; parts:Array<(on:boolean)=>void>}
const cream='#fff0cd',wood='#ae6943',dark='#263339',red='#dc4430',green='#007c69',white='#fffaf1',gold='#ffb735'
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,14,10),can=new T.CylinderGeometry(.5,.5,1,16)
const shape=new T.Shape()
shape.moveTo(-.5,-.5);shape.lineTo(.5,-.5);shape.lineTo(0,.5);shape.closePath()
const rice=new T.ExtrudeGeometry(shape,{depth:1,bevelThickness:.04,bevelSize:.04,bevelSegments:2}).center()
const v=new T.Vector3()
export type Signs=Partial<Record<"open"|"closed"|"checkout"|"drinks"|"coffee"|"lunch"|"office",string>>
export function build(zone=-1,stock:string[]=[],words:string[]=[],signs:Signs={},restock=2){
 const group=new T.Group(),walls:number[][]=[],moving=new T.Group()
 let display:(total:number,paid:number,selected:number,cash:boolean)=>void=()=>{}
 const batches=new Map<T.BufferGeometry,{matrix:T.Matrix4,color:T.Color,target?:Target}[]>()
 let base=new T.Matrix4(),target:Target|undefined
 function local(x:number,y:number,z:number,angle:number,fn:()=>void){
  const old=base;base=old.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z));fn();base=old
 }
 function part(x:number,y:number,z:number,w:number,h:number,d:number,c:string,g:T.BufferGeometry=cube,roll=0){
  const matrix=base.clone().multiply(new T.Matrix4().makeRotationZ(roll).scale(v.set(w,h,d)).setPosition(x,y,z))
  if(!batches.has(g))batches.set(g,[])
  batches.get(g)!.push({matrix,color:new T.Color(c),target})
 }
 const block=(x:number,z:number,w:number,d:number)=>walls.push([x-w/2-.27,x+w/2+.27,z-d/2-.27,z+d/2+.27])
 const printed=new Map<T.Texture,{matrix:T.Matrix4,color:T.Color,target?:Target}[]>()
 const textures=new Map<string,T.CanvasTexture>()
 function texture(text:string,bg:string,fg:string,aspect:number){
  const key=text+bg+fg+aspect
  if(!textures.has(key)){
   const el=document.createElement('canvas');el.width=768;el.height=Math.min(768,Math.round(768/aspect))
   const ctx=el.getContext('2d')!,h=el.height;ctx.fillStyle=bg;ctx.fillRect(0,0,768,h)
   ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
   const lines=text.split('|')
   lines.forEach((l,i)=>{ctx.font='900 '+h*.67/lines.length+'px sans-serif';ctx.fillText(l,384,h*(i+.54)/lines.length,712)})
   let map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.set(key,map)
  }
  return textures.get(key)!
 }
 function label(x:number,y:number,z:number,w:number,h:number,text:string,bg=green,fg=white){
  const mat=new T.MeshBasicMaterial({map:texture(text,bg,fg,w/h)})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  mesh.applyMatrix4(base.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)));mesh.userData.hit=target
  if(h<.2){
   const map=mat.map!
   if(!printed.has(map))printed.set(map,[])
   mesh.updateMatrix()
   printed.get(map)!.push({matrix:mesh.matrix.clone().scale(v.set(w,h,1)),color:new T.Color(),target})
   mesh.geometry.dispose();mat.dispose()
   return mesh
  }
  if(target?.name!=='Register')target?.parts.push(on=>mat.color.set(on?'#43ff74':'white'));group.add(mesh);return mesh
 }
 function item(name:string,action:string,use:()=>string,fn:()=>void){
  const prev=target;target={name,action,use,parts:[]};fn();target=prev
 }
 let open=false,drawer=false
 if(zone>=0){
  const color=['#21568a','#087967','#ab3222'][zone]
  part(0,-.1,0,12,.2,10,zone===2?wood:'#bbc8cf')
  for(let i=-5;i<=5;i++)part(i,.003,0,.012,.006,10,dark)
  for(const i of [-1,1]){
   part(i*6,2,0,.12,4,10,cream)
   part(i*5.9,1,0,.15,.15,10,color)
  }
  part(0,2,5,12,4,.1,cream);part(0,4,0,12,.12,10,cream)
  for(let i=-2;i<=2;i++)part(i*2,3.91,0,.24,.08,6,white)
  label(0,2.92,-2,4,.63,['出発　 /　 Departures   ✈','東京駅　 /　 Tokyo Station','木漏れ日　 /　 ラーメン'][zone],color)
  block(0,-1.9,4,.86)
  item('Practice '+zone,'Start conversation',()=>'',()=>{
   part(0,.52,-1.9,4,1.04,.86,color);part(0,1.05,-1.9,4.12,.12,.97,cream)
   label(0,.64,-1.458,2.2,.44,['搭乗手続き','きっぷうりば','ご注文はこちら'][zone],color)
   if(zone!==2){
    part(.88,1.36,-1.85,.82,.5,.11,dark)
    label(.88,1.37,-1.78,.73,.36,zone?'東京 → 京都':'HND   •   07',dark)
   }
  })
  block(0,-4.1,12,2)
  if(zone===0){
   for(let i=-3;i<=3;i++)part(i*2,2,-4.8,.09,4,.09,dark)
   part(0,-.04,-15,45,.08,24,'#626c76')
   part(0,1.6,-9,13,1.75,1.8,white,ball);part(-4.7,2.64,-9,1,2.9,.29,color,cube,.44)
   part(0,1.36,-9,3,.16,8,white)
   for(let i=-9;i<10;i++)part(i*.44,1.84,-8.09,.24,.23,.08,dark,ball)
   for(const x of [-4,4]){
    block(x,1,1,4)
    for(let i=0;i<4;i++){part(x,.49,i-1,.9,.16,.85,color);part(x+Math.sign(x)*.4,.84,i-1,.14,.8,.85,color);part(x,.25,i-1,.15,.5,.6,dark)}
   }
  }else if(zone===1){
   part(0,1.55,-4.58,16,3.1,1.45,white);part(0,.61,-3.83,16,.24,.06,color)
   for(let i=-3;i<=3;i++){
    part(i*2,1.79,-3.8,1.6,1.05,.08,'#243e56')
    if(i%2){part(i*2,1.35,-3.73,1.76,2.69,.1,'#a3adb5');for(const k of [-1,1])part(i*2+k*.43,1.8,-3.64,.66,.96,.08,dark)}
   }
   part(0,.01,-3,12,.02,.29,gold)
   for(const x of [-4,4]){
    block(x,1,1,2)
    part(x,.54,1,1,1.08,2,'#516679');part(x,1.09,1,1,.09,2,green)
    label(x,.65,2.01,.6,.4,'IC  ↑',green)
   }
  }else{
   part(0,2,-5,12,4,.12,wood)
   for(let i=-5;i<=5;i++){
    label(i,2,-4.9,.76,.98,['味噌|¥900','塩|¥800','醤油|¥850'][(i+6)%3],cream,dark)
    part(i,3.17,-3,.52,.75,.52,red,ball)
   }
   for(const x of [-1.5,0,1.5]){
    part(x,1.21,-1.87,.61,.29,.61,white,can);part(x,1.36,-1.87,.55,.02,.55,gold,can)
    part(x,1.38,-1.87,.23,.04,.16,white,ball)
    part(x,.42,-.6,.14,.84,.14,dark,can);part(x,.83,-.6,.65,.14,.65,red,can);block(x,-.6,.6,.6)
   }
  }
 }else{
 const wall='#f9dfb7'
 // Interior shell and staggered oak planks
 part(0,-.09,0,12,.15,10,wood)
 for(let i=0;i<40;i++)for(let j=0;j<6;j++){
  const x=-6+j*2.4-(i%3)*.8
  part(x+1.2,-.016,i*.25-4.875,2.393,.031,.246,['#d89f68','#ce905b','#e0a56c','#d69b62','#e7ae7c'][(j*7+i*13+i*j)%5])
 }
 part(0,1.8,5,12,3.6,.14,wall);part(0,3.63,0,12,.12,10,cream)
 for(const s of [-1,1]){
  part(s*6,1.8,0,.14,3.6,10,wall);part(s*5.9,.59,0,.12,1.18,10,wood)
  for(let z=-4;z<=4;z+=2){
   part(s*5.9,1.8,z,.17,3.6,.14,wood)
  }
 }
 for(let z=-4;z<=4;z+=2){
  part(0,3.44,z,12,.22,.14,wood)
  for(let x=-4;x<=4;x+=4){
   part(x,3.42,z+.55,2.2,.08,.38,dark)
   local(x,3.37,z+.55,0,()=>{let light=label(0,0,0,2.13,.32,' ',white);light.rotation.x=Math.PI/2})
  }
 }
 for(const x of [-5.9,-3.55,-1,1,3.55,5.9])part(x,1.6,-4.94,.09,3.2,.12,dark)
 for(const y of [.07,2.66,3.12])part(0,y,-4.94,12,.11,.14,dark)
 part(0,3.39,-4.94,12,.48,.16,wood)
 for(const [i,c] of [red,cream,green].entries())part(0,2.95-i*.105,-4.92,12,.105,.16,c)
 for(const x of [-3.5,3.5])part(x,.9,-4.94,4.94,.055,.06,green)
 const glass=new T.Mesh(new T.PlaneGeometry(12,3.14),new T.MeshPhysicalMaterial({color:'#c3efff',transparent:true,opacity:.09,depthWrite:false}))
 glass.position.set(0,1.57,-4.96);group.add(glass)
 part(.92,1.12,-4.81,.05,.57,.06,dark);part(0,.01,-4.19,2.1,.02,1.26,green)
 const glow=new T.PointLight('#ff4532',1,2);glow.position.set(0,1.98,-4.54);group.add(glow)
 item('Door sign','Switch sign',()=>{open=!open;sign.material.map=texture(open?signs.open||'OPEN':signs.closed||'CLOSED','#102932',open?'#55ffb1':'#ff6554',3);glow.color.set(open?'#27ffac':'#ff4532');return open?'Open for business':'Closed for the day'},()=>{
  for(const x of [-.39,.39])part(x,2.38,-4.82,.014,.55,.014,dark)
  part(0,1.93,-4.83,1.25,.47,.066,dark)
  sign=label(0,1.93,-4.79,1.2,.4,signs.closed||'CLOSED','#102932','#ff6554')
 })
 var sign:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
 // Street, shops, noren, pitched eaves, lamps, cherry trees and utility poles
 part(0,-.18,-12,60,.27,15,'#616d78')
 for(const z of [-6,-12])part(0,-.08,z,60,.17,2.3,'#c8bcb0')
 for(let x=-20;x<20;x+=3)part(x,-.038,-9,1.45,.01,.09,white)
 for(let z=-10.7;z<-7.1;z+=.56)part(2,-.035,z,2,.015,.26,white)
 for(let i=-4;i<5;i++){
  if(i===-1)continue; const x=i*4.7,c=[green,red,'#2d4062','#bc6438'][(i+5)%4],h=5.7+(i%3)*.56
  part(x,h/2,-15,4.64,h,4,i%2?wall:'#c5a285')
  part(x,2.93,-12.72,4.85,.22,1.17,dark)
  part(x,h,-15,4.93,.24,4.7,dark)
  for(let j=-1;j<=1;j++){
   part(x+j*1.32,1.1,-12.98,1.24,2.2,.14,'#443331')
   part(x+j*1.32,1.2,-12.89,1.09,1.86,.05,'#f6bf6c')
   part(x+j*1.32,3.98,-12.99,1.01,1.23,.09,'#50627b')
   for(let u=-1;u<=1;u++)part(x+j*1.32+u*.31,1.2,-12.84,.04,1.92,.05,wood)
   part(x+j*1.32,1.98,-12.7,1.28,.57,.08,c)
  }
  label(x,2.57,-12.61,3.96,.56,['茶房  •  TEA','らーめん','寿  司','花  屋'][(i+5)%4],c)
  part(x+2,1.91,-12.36,.42,.68,.42,red,can)
  part(x+2,2.36,-12.36,.09,.35,.09,dark)
  if(i%2){
   part(x,3.6,-11.35,.15,7.2,.15,dark);part(x,6.41,-11.35,1.7,.1,.12,dark)
   part(x+.85,1.25,-11,.24,2.5,.24,wood,can)
   for(let j=0;j<14;j++)part(x+.85+Math.cos(j*4)*1.2,2.98+Math.sin(j)*.7,-11+Math.sin(j*4),1.85,1.57,1.68,['#f694ad','#ffaac2','#ffe1de'][j%3],ball)
  }
 }
 for(let y=5.95;y<6.7;y+=.35)part(0,y,-11.4,55,.027,.027,dark)
 for(let i=0;i<6;i++){
  const x=-12+i*2.6,h=3.3+(i%3)*1.8
  part(x,h/2,-23,2.58,h,4,'#93a6ae')
  for(let y=1;y<h;y+=1.5)for(let dx of [-.6,.6])part(x+dx,y,-20.99,.8,.81,.05,'#556777')
 }
 part(-4.7,1.12,-12.9,1.13,2.24,.8,red)
 label(-4.7,1.92,-12.48,1,.35,'ドリンク',red)
 for(let y of [1.1,1.48]){
  part(-4.7,y,-12.48,1,.36,.04,cream)
  for(let j=-2;j<=2;j++)part(-4.7+j*.18,y,-12.43,.13,.28,.12,[green,gold,red][(j+3)%3],can)
 }
 // Merchandising
 const products=['Onigiri','Ramen','Matcha','Bento'],jp=['鮭','麺','茶','弁当'],price=[150,240,180,520]
 function product(x:number,y:number,z:number,t:number){
  let c=[green,red,'#558036','#ad3b2a'][t]
  item(products[t]+'  ·  ¥'+price[t],'Inspect',()=>['おにぎり   •   Salmon rice ball','ラーメン   •   Miso noodles','抹茶   •   Green tea','弁当   •   Lunch box'][t],()=>local(x,y,z,0,()=>{
   if(t===0){part(0,.113,0,.216,.21,.117,white,rice);part(0,.052,.011,.091,.11,.134,'#1c3732');part(0,.145,.067,.035,.035,.012,red,ball)}
   if(t===1){part(0,.116,0,.226,.23,.226,red,can);for(const h of [.03,.2,.235])part(0,h,0,.238,.018,.238,h>.21?gold:cream,can);label(0,.12,.115,.114,.112,jp[t],red)}
   if(t===2){part(0,.144,0,.142,.28,.142,'#89a841',can);part(0,.295,0,.134,.09,.134,'#95ae52',ball);part(0,.344,0,.08,.052,.08,green,can);part(0,.154,0,.146,.19,.146,cream,can);label(0,.155,.075,.089,.129,jp[t],cream,c)}
   if(t===3){for(let j=0;j<2;j++){part(0,.04+j*.091,0,.268,.072,.204,dark);part(0,.079+j*.091,0,.273,.022,.213,cream);part(0,.05+j*.091,0,.08,.093,.217,red)}part(-.065,.185,0,.099,.024,.16,white);part(-.065,.203,0,.038,.025,.038,red,ball);part(.08,.19,0,.065,.032,.17,gold)}
  }))
 }
 function rack(x:number,z:number,angle:number,idx:number){
  block(x,z,.88,3.18)
  local(x,0,z,angle,()=>{
   part(0,.84,-.31,3.14,1.68,.13,wood)
   for(const s of [-1,1])part(s*1.57,.88,0,.072,1.76,.83,wood)
   for(let r=0;r<4;r++){
    let y=.14+r*.4,t=(idx+r)%4
    part(0,y,0,3.14,.065,.8,cream);part(0,y,.405,3.16,.077,.025,green)
    for(let j=-5;j<=5;j++)if(!(idx<2&&idx>=restock&&r===2&&j*(idx?1:-1)>=2))product(j*.28,y+.033,.165,t)
    for(const j of [-1,0,1])label(j,y,.421,.21,.072,'¥'+price[t],white,dark)
   }
   part(0,1.8,0,3.25,.27,.82,wood)
   label(0,1.8,.415,3.16,.242,['01    おにぎり   /   RICE & TEA','02    ラーメン   /   NOODLES','03    弁当   /   LUNCH','04    抹茶   /   DRINKS'][idx],idx%2?red:green)
  })
 }
 rack(-1.95,.65,Math.PI/2,0);rack(1.95,.65,-Math.PI/2,1);rack(-5.38,.6,Math.PI/2,2);rack(5.38,.6,-Math.PI/2,3)
 // Checkout queue floor markers
 for(const z of [-1.57,-.22,1.13])part(-3.36,.006,z,.58,.006,.045,'#ccad72')
 // Register and counter
 block(-3.25,-2.56,3.65,1)
 let register:Target
 item('Register','Open register',()=>{drawer=!drawer;register.action=drawer?'Close register':'Open register';return drawer?'Drawer open':'Drawer closed'},()=>{
  register=target!
   const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.68,.105,1.05)),new T.LineBasicMaterial({color:'#92e4b8'}))
   outline.position.set(-3.25,.99,-2.56);outline.visible=false;outline.raycast=()=>{}
   group.add(outline);register.parts.push(on=>{outline.visible=on})
   local(-3.25,0,-2.56,0,()=>{
   part(0,.48,0,3.5,.96,.91,wood)
   for(let i=-16;i<=16;i++)part(i*.1,.48,.46,.077,.93,.022,'#c98250')
   part(0,.99,0,3.67,.1,1.04,cream);label(-.71,.55,.49,1.52,.34,'木漏れ日   KOMOREBI')
   const pos=new T.Group()
   pos.position.set(-2.47,1.57,-2.65)
   pos.rotation.y=Math.PI
   group.add(pos)
   const casing=new T.MeshStandardMaterial({color:dark})
   function hardware(w:number,h:number,d:number,y:number){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),casing)
    mesh.position.y=y;mesh.userData.hit=register;pos.add(mesh)
    return mesh
   }
   hardware(.84,.18,.53,-.44)
   hardware(.1,.4,.1,-.21)
   const bezel=hardware(.9,.59,.08,0)
   bezel.rotation.x=-.49
   const canvas=document.createElement('canvas')
   canvas.width=840;canvas.height=530
   const ctx=canvas.getContext('2d')!
   const map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace
   const screen=new T.Mesh(new T.PlaneGeometry(.84,.53),new T.MeshBasicMaterial({map,toneMapped:false}))
   screen.name='POS screen';screen.position.z=.041;screen.userData.hit=register;bezel.add(screen)
   let previous=''
   display=(total,paid,selected,cash)=>{
    const key=cash?[total,paid,selected].join('/'):'idle'
    if(previous===key)return
    previous=key
    ctx.fillStyle='#081827';ctx.fillRect(0,0,840,530)
    ctx.textAlign='left';ctx.font='bold 68px sans-serif';ctx.fillStyle='#6affd2'
    ctx.fillText(cash?'03 / GIVE CHANGE':'レジ  01    •    POS',36,86)
    if(cash){
     const due=paid-total
     const values=[total,paid,due,selected]
     const labels=['Total','Received','Due','Selected']
     ctx.font='bold 76px sans-serif'
     labels.forEach((label,i)=>{
      const y=193+i*100
      ctx.fillStyle=i===3?(selected===due?'#63ffab':'#ffcb55'):'#ffffff'
      ctx.textAlign='left';ctx.fillText(label,36,y)
      ctx.textAlign='right';ctx.fillText('¥'+values[i],804,y)
     })
    }else ctx.fillText('お会計',36,310)
    map.needsUpdate=true
   }
   display(0,0,0,false)
   part(-1.22,1.12,0,.48,.16,.42,dark);part(-1.22,1.32,0,.35,.25,.26,white)
   const t=target!
   function piece(x:number,y:number,z:number,w:number,h:number,d:number,c:string){
    const mat=new T.MeshStandardMaterial({color:c}),obj=new T.Mesh(cube,mat)
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.userData.hit=t;moving.add(obj);mat.emissiveIntensity=.12;t.parts.push(on=>mat.emissive.set(on?'#84c79d':0))
   }
   piece(0,0,0,.79,.048,.46,dark);piece(0,.048,-.232,.81,.15,.025,'#425157')
   for(let i=-1;i<=1;i++){piece(i*.25,.05,0,.226,.05,.333,i?'#b1cd94':'#c9b0e2');piece(i*.25,.078,0,.13,.01,.051,cream)}
   moving.name="Drawer";moving.position.set(-2.52,1.08,-2.51);group.add(moving)
  })
 })
 // Desk faces the interior
 block(3.53,4.24,2.62,1.1)
 local(3.53,0,4.24,Math.PI,()=>{
  part(0,.81,0,2.62,.095,1.07,wood)
  for(const x of [-1.15,1.15])part(x,.39,0,.12,.79,.96,dark)
  item("Office PC","Open terminal",()=>"Desktop",()=>{
   part(0,.88,0,.56,.045,.34,dark);part(0,1.14,0,.088,.54,.085,dark);part(0,1.4,0,1.15,.66,.09,dark)
   part(0,.89,.35,.7,.06,.22,dark)
   for(let i=-5;i<=5;i++)part(i*.059,.925,.35,.05,.01,.14,'#75858a')
   label(0,1.4,.05,1.065,.59,(signs.office||'事務室')+'|KOMOREBI   OS','#1d3048')
  })
 })
 
 local(0,0,4.89,Math.PI,()=>{
  label(0,2.35,5e-3,4.8,.89,'木漏れ日   •   KOMOREBI',green)
  for(let i=-2;i<=2;i++)label(i*.86,1.3,.01,.74,.78,['お茶','お米','弁当','麺','鮭'][i+2],i%2?red:cream,i%2?cream:green)
 })
 // Clerk with apron, collar, cap and name badge
 block(-4.79,-3.67,.61,.55)
 item('Aoi  ·  店員','Greet',()=> 'いらっしゃいませ！  •  Welcome to Komorebi!',()=>{
  const collider=new T.Mesh(new T.BoxGeometry(.57,1.72,.5),new T.MeshBasicMaterial({visible:false}))
  collider.position.set(-4.79,.86,-3.67);collider.userData.hit=target;group.add(collider)
 })
 // Suspended category signs and pendant lamps
 for(const s of [-1,1]){
  let x=s*2.63
  for(let dx of [-.78,.78])part(x+dx,3.14,-1.53,.02,.86,.02,dark)
  part(x,2.64,-1.53,2.13,.46,.07,wood)
  label(x,2.64,-1.49,2.06,.4,s<0?signs.checkout||'レジ':signs.drinks||'飲料',s<0?red:green)
  for(let z of [-3.4,1.5,3.7]){
   part(x,3.16,z,.025,.8,.025,dark);part(x,2.78,z,.45,.42,.45,gold,ball)
   part(x,2.92,z,.49,.22,.49,green,can)
  }
 }
 // Back wall coffee bar
 block(-3.78,4.36,3.15,.99)
 local(-3.78,0,4.36,Math.PI,()=>{
  part(0,.49,0,3.1,.98,.95,green)
  part(0,1,0,3.15,.09,1.03,cream)
  label(0,2.44,.07,2.87,.44,signs.coffee||'珈琲', '#533526')
  for(let x of [-.85,.05]){
   part(x,1.52,0,.71,.95,.56,dark)
   part(x,1.43,.29,.55,.5,.05,'#161819')
   part(x,1.62,.36,.19,.11,.16,'#999693')
   part(x,1.3,.36,.14,.19,.14,white,can)
   label(x,1.85,.29,.49,.17,'¥150',green)
  }
  for(let j=0;j<7;j++)part(.94,1.15+j*.037,0,.2,.19,.2,cream,can)
 })
 // Exposed wood beams, hanging flags and gold trim
 for(let x of [-4.9,-1.45,1.45,4.9])part(x,3.5,0,.15,.19,10,wood)
 for(const x of [-1.95,1.95]){
  part(x,1.8,2.264,.83,.265,.035,green)
  label(x,1.8,2.29,.77,.225,x<0?signs.lunch||'お弁当':signs.drinks||'抹茶',green)
  label(x,1.1,2.278,.69,.84,x<0?'本日|特売|SALE':'新茶|MATCHA',x<0?red:green)
  for(let y of [.31,1.61])part(x,y,2.271,.8,.04,.03,gold)
 }
 for(let x of [-5.42,5.43]){
  part(x,.33,-4.3,.61,.64,.61,cream,can)
  for(let i=-3;i<=3;i++)part(x+i*.084,.97-Math.abs(i)*.07,-4.3+.13*Math.sin(i),.21,1,.23,i%2?'#247857':'#80a14f',ball,-i*.25)
 }
 if(stock.some(Boolean)){
  block(5.43,3.3,.75,2.35)
  local(5.43,0,3.3,-Math.PI/2,()=>{
   part(0,1,-.3,2.35,2,.1,wood)
   label(0,2.14,0,2.32,.31,'日本語   /   Vocabulary')
   stock.forEach((word,i)=>{
    const y=1.74-i*.36
    part(0,y-.14,0,2.35,.055,.7,cream)
    if(word)for(let k=0;k<3;k++){
     const id=i+3+5*k,x=(k-1)*.76,title=words[id]||word
     item('Practice '+id,'Study '+title,()=>{
      return title
     },()=>{
      for(let j=-1;j<=1;j++){
       part(x+j*.22,y,.05,.195,.26,.33,[green,red,gold,dark,wood][(i+k)%5],i===0?can:cube)
       if(!i)part(x+j*.22,y+.15,.05,.09,.05,.09,white,can)
      }
      label(x,y,.36,.69,.23,title,dark)
     })
    }
   })
  })
 }
 }
 if(zone<0){
  for(let i=0;i<220;i++){
   const x=Math.sin(i*31.2)*5.85,z=Math.cos(i*13.7)*4.85
   part(x,.002,z,.1+.16*Math.abs(Math.sin(i)),.001,.003,'#c68f63')
  }
  for(let i=0;i<100;i++){
   part(-3.25+1.79*Math.sin(i*67),1.041,-2.56+.49*Math.cos(i*39),.012,.001,.006,'#ddcfad')
  }
 }
 const mat=new T.MeshLambertMaterial()
 for(const [geo,list] of [...batches,...printed]){
  const ink=geo instanceof T.Texture
  const obj=new T.InstancedMesh(ink?new T.PlaneGeometry():geo,ink?new T.MeshBasicMaterial({map:geo}):mat,list.length)
  obj.userData.targets=list.map(p=>p.target)
  list.forEach(({matrix,color,target},i)=>{
   obj.setMatrixAt(i,matrix);obj.setColorAt(i,color)
   if(target?.name!=='Register')target?.parts.push(on=>{obj.setColorAt(i,on?new T.Color(.05,3,.37):color);obj.instanceColor!.needsUpdate=true})
  })
  obj.castShadow=obj.receiveShadow=!ink;group.add(obj)
 }
 function dispose(){
  const geometries=new Set<T.BufferGeometry>()
  const materials=new Set<T.Material>()
  const maps=new Set<T.Texture>(textures.values())
  group.traverse(obj=>{
   if(!(obj instanceof T.Mesh || obj instanceof T.Line))return
   if(obj instanceof T.InstancedMesh)obj.dispose()
   if(![cube,ball,can,rice].some(shared=>shared===obj.geometry))geometries.add(obj.geometry)
   for(const material of Array.isArray(obj.material)?obj.material:[obj.material]){
    materials.add(material)
    if(material.map)maps.add(material.map)
   }
  })
  geometries.forEach(g=>g.dispose())
  materials.forEach(m=>m.dispose())
  maps.forEach(t=>t.dispose())
  textures.clear()
  group.clear()
 }
 return {dispose,group,walls,display,close:()=>{if(open)sign.userData.hit.use()},update:(dt:number,cash=false)=>{moving.visible=!cash;moving.position.z=T.MathUtils.damp(moving.position.z,drawer?-3.02:-2.51,12,dt)}}
}

export function blocked(x:number,z:number,walls:number[][]){
 return Math.abs(x)>5.59||Math.abs(z)>4.59||walls.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
}

export function workplaceSpawn(){
 return {x:.36,y:1.62,z:4.08,yaw:.065}
}
