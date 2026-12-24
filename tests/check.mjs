import {build} from '../src/game/world.ts'
import {Raycaster,Vector3} from 'three'
import assert from 'node:assert/strict'
global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
const {group,walls}=build()
group.updateMatrixWorld()
function test(from,to,expected){
 let a=new Vector3(...from),d=new Vector3(...to).sub(a).normalize()
 const hit=new Raycaster(a,d,0,2.65).intersectObject(group)[0]
 const t=hit?.object.userData.hit??hit?.object.userData.targets?.[hit.instanceId]
 console.log(expected,t?.name,t?.use(),t?.use())
 t?.parts.forEach(f=>{f(true);f(false)})
 assert.equal(t?.name.split(' ')[0],expected)
}
test([0,1.62,-3],[0,1.93,-4.8],'Door')
test([-2.52,1.62,-1.45],[-2.52,1.55,-2.56],'Register')
test([-4.79,1.62,-1.61],[-4.79,1.65,-3.67],'Aoi')
test([3.53,1.62,2.7],[3.53,1.4,4],'Office')
test([0,1.62,.65],[1.8,1.46,.65],'Onigiri')
test([0,1.62,.65],[-1.8,1.46,.65],'Bento')
test([0,1.62,0],[0,1.93,-4.8],undefined)
import {blocked} from '../src/game/world.ts'
for (const [x,z] of [[6,0],[0,-5],[0,5],[-6,0],[-3,-2.5],[3.5,4.2],[1.95,0],[-1.95,0]])assert(blocked(x,z,walls))
for(let z=-4.5;z<4.5;z+=.1)assert(!blocked(0,z,walls))
test([0,1.62,.65],[-1.8,1.06,.65],'Matcha')
test([0,1.62,.65],[-1.8,.66,.65],'Ramen')
for(let i=0;i<3;i++){
 const z=build(i);z.group.updateMatrixWorld()
 const hit=new Raycaster(new Vector3(0,1.4,.51),new Vector3(0,-.3,-1).normalize(),0,2.65).intersectObject(z.group,true)[0]
 assert.equal((hit.object.userData.hit??hit.object.userData.targets[hit.instanceId]).name,'Practice '+i)
}
const shelves=build(-1,['a','b','c','d','e'])
shelves.group.updateMatrixWorld()
for(let k=0;k<3;k++)for(let i=0;i<5;i++){
 const eye=new Vector3(4.52,1.62,3.12)
 const hit=new Raycaster(eye,new Vector3(5.07,1.74-i*.36,3.3+(k-1)*.76).sub(eye).normalize(),0,2.65).intersectObject(shelves.group,true)[0]
 assert.equal((hit.object.userData.hit??hit.object.userData.targets[hit.instanceId]).name,'Practice '+(i+3+k*5))
}
console.log('Three travel counters and five shelves passed')

import {workplaceSpawn,workplaceWalls} from '../src/game/world.ts'
for(const level of [5,4,3,2,1]){
 const spawn=workplaceSpawn(level),layout=level===5?walls:workplaceWalls(level)
 assert(!blocked(spawn.x,spawn.z,layout))
 assert(!blocked(spawn.x,spawn.z-.3,layout))
 if(level!==5){
  assert(blocked(0,-.4,layout))
  assert(blocked(-3,-2,layout))
  assert(!blocked(0,1.2,layout))
 }
}
