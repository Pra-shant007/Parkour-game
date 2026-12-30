import assert from 'node:assert/strict'
import {body,radius} from './src/motion.mjs'
import {match,battle} from './src/fight.js'
import {collide,shotBlock,wreck} from './src/damage.js'
import {tactics,circuit,result,next} from './src/cup.js'
const make=(stage=0,l=1,id=0)=>match(body(),body(1),id,true,stage,l)
const dt=1/120
for(let stage=0;stage<3;stage++){
 const m=make(stage),o=m.props.find(o=>o.stall)
 assert(shotBlock(m,{...o,y:1}));assert.equal(o.hp,1)
 assert(!shotBlock(m,{...o,y:3}))
 assert(shotBlock(m,{...o,y:1}));assert.equal(o.hp,0)
 assert(!shotBlock(m,{...o,y:1}))
 const crate=m.props.find(o=>!o.stall)
 Object.assign(m.p,{x:crate.x,z:crate.z})
 collide(m,m.p);assert(Math.hypot(m.p.x-crate.x,m.p.z-crate.z)>1)
 Object.assign(m.p,{x:crate.x,z:crate.z,push:2,dir:0})
 collide(m,m.p);assert.equal(m.p.hp,116);assert.equal(crate.hp,0)
 Object.assign(m.p,{x:radius,z:0,push:2,dir:Math.PI/2})
 collide(m,m.p);collide(m,m.p);assert.equal(m.p.hp,111)
 const target=m.props.at(-1)
 Object.assign(m.p,{x:target.x-3,z:target.z,push:0})
 wreck(m,m.p,m.q,'quake');assert.equal(target.hp,0)
 assert(make(stage).props.every(p=>p.hp>0))
}
const run=circuit(1)
for(let i=0;i<3;i++){
 const m=make(i,i,1)
 assert.equal(m.q.id,run.order[i])
 const before=run.score
 result(run,{...m,end:'DEFEAT'});next(run)
 assert.equal(run.stage,i);assert.equal(run.score,before)
 result(run,{...m,end:'VICTORY'});const score=run.score
 result(run,{...m,end:'VICTORY'});assert.equal(run.score,score);assert(score>before)
 if(i<2)next(run)
}
assert(run.complete);next(run);assert.equal(run.score,0)
const m=make(0,2)
m.elapsed=2;m.p.action={k:'ultimate',done:false}
assert(tactics(m,dt).dash)
m.elapsed=4;m.p.action=null;m.shots=[{owner:m.p.id,x:m.q.x,z:m.q.z+2}]
assert(tactics(m,dt).guard)
for(let id=0;id<4;id++)for(let stage=0;stage<3;stage++)for(let l=0;l<3;l++){
 const m=make(stage,l,id)
 for(let i=0;i<11000&&!m.end;i++){
  battle(m,{x:Math.cos(i/230),z:Math.sin(i/230),power:i%620===0,light:i%41===0,bolt:i%122===0,blink:i%440===0,ult:i%125===0},dt)
  for(const a of [m.p,m.q])assert(Math.hypot(a.x,a.z)<=radius+.0001&&a.hp>=0&&Number.isFinite(a.y))
  m.events.length=0
 }
 assert(m.end)
}
// Win a complete cup through ordinary controls, including the Elite final.
const full=circuit(0)
for(const interval of [23,24,24]){
 const fight=make(full.stage,full.stage)
 for(let frame=0;frame<11000&&!fight.end;frame++){
  const {p,q}=fight,d=Math.hypot(p.x-q.x,p.z-q.z)
  let keys={}
  if(q.action&&!q.action.done&&d<2.6)keys.guard=true
  else if(frame%interval===0){
   if(p.fury===100)keys.ult=true
   else if(!p.specialCD&&p.ki>=35&&d<5)keys.power=true
   else if(!p.blinkCD&&p.ki>=20&&d>2)keys.blink=true
   else if(d>3)keys.bolt=true
   else keys.light=true
  }
  battle(fight,keys,dt)
 }
 assert.equal(fight.end,'VICTORY')
 result(full,fight)
 if(!full.complete)next(full)
}
assert(full.complete)
console.log('Full cup won with simulated controls, score',full.score)
console.log('Cover, crashes, wall bounce, CPU reactions, cup progression and 36 match simulations passed')
