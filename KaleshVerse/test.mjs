import assert from 'node:assert/strict'
import {step,body,separate,radius} from './src/motion.mjs'
import {fighter} from './src/rig.js'
import {pose} from './src/pose.js'
const advance=(p,input,n=1)=>{for(let i=0;i<n;i++)step(p,input,1/120)}
const distance=input=>{
 let p=body();advance(p,input,120)
 return Math.hypot(p.x+1.2,p.z-3.6)
}
assert(Math.abs(distance({x:1})-distance({x:1,z:1}))<1e-6)
assert(distance({z:-1,sprint:true})>7)
assert(distance({z:1,crouch:true})<2.2)
let p=body()
advance(p,{jump:true});advance(p,{},33);assert(p.y>1.2)
advance(p,{jump:true});assert.equal(p.jumps,2);assert(p.flip>0)
advance(p,{jump:true});assert.equal(p.jumps,2);assert(p.vy<7.1)
advance(p,{},150);assert.equal(p.y,0);assert(p.grounded)
advance(p,{dash:true,x:1});advance(p,{},30);assert(p.x>1)
advance(p,{dash:true});assert(!p.dash&&p.cool)
advance(p,{x:1,sprint:true},480);assert(Math.hypot(p.x,p.z)<=radius+.00001)
let a=body(),b=body();separate(a,b);assert(Math.abs(a.x-b.x)>1)
advance(a,{emote:true});assert(a.gesture>0);advance(a,{z:1});assert.equal(a.gesture,0)
advance(a,{face:0,x:1},80);assert(Math.cos(a.heading)>.99)
for(let i=0;i<4;i++)for(let alt of [true,false,2]){
 const model=fighter(i,alt),p=body(),{skinWeight:w,skinIndex:idx}=model.mesh.geometry.attributes
 const bones=model.mesh.skeleton.bones
 assert(bones.length>=18&&bones.includes(model.head)) // Facial animation now uses morph targets.
 for(let j=0;j<w.count;j++){
  assert(Math.abs(w.getX(j)+w.getY(j)-1)<1e-5)
  assert(idx.getX(j)<bones.length&&idx.getY(j)<bones.length)
 }
 for(let j=0;j<550;j++){
  advance(p,{x:j<200?1:0,jump:j===44||j===75,sprint:true,dash:j===244,emote:j===311})
  pose(model,p,j<10);model.root.updateMatrixWorld(true)
  for(let b of bones)assert(b.matrixWorld.elements.every(Number.isFinite))
 }
 model.dispose()
}
import {drill} from './src/drill.js'
import {Scene} from 'three'
const ui={},course=drill(new Scene(),ui)
course.start()
for(const [i,input] of [{x:1,sprint:true},{jump:true},{dash:true},{jump:true},{crouch:true},{z:-1,sprint:true},{}].entries()){
 const p=body(),center=course.target.position.clone()
 Object.assign(p,{x:center.x,z:center.z})
 course.update(p,.01,0)
 if(i===6)break
 assert.equal(course.target.position.distanceTo(center),0)
 advance(p,input,1)
 if(i===3)advance(p,{jump:true})

 for(let j=0;j<26;j++){
  advance(p,{...input,jump:false,dash:false})
  course.update(p,1/120,0)
 }
 assert(course.target.position.distanceTo(center)>1,ui.textContent)
}
assert(ui.textContent.includes('BEST'))
course.stop();assert(ui.hidden)
console.log('Movement, collision, pose transitions, twelve rig variants and seven drill gates passed')
