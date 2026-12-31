import assert from 'node:assert/strict'
import {body} from './src/motion.mjs'
import {match,battle} from './src/fight.js'
import {controls,bindings} from './src/versus.js'
import {playback,recorder,recordScore} from './src/highlights.js'
import {pulse,storyMatch,narrative} from './src/story.js'
const dt=1/120
assert.equal(new Set(bindings.flat()).size,32)
const local=match(body(),body(1),0,false)
const {p,q}=local
const input=controls(0,{KeyW:true},{KeyF:true},p,q)
const input2=controls(1,{ArrowUp:true},{KeyJ:true},q,p)
assert(input.light&&input2.light&&input.z<0&&input2.z>0)
local.freeze=.03
battle(local,input,dt,input2)
for(let i=0;i<6;i++)battle(local,{},dt,{})
assert(p.action&&q.action)
const tape=recorder()
for(let i=0;i<960;i++){
 battle(local,{},dt,{})
 tape.capture(local,dt);local.events=[];tape.rendered()
}
assert(tape.frames.length<=361)
const clip=playback(tape.frames)
let count=0
while(!clip.done&&count++<1100)clip.update(dt)
assert(clip.done)
assert.notEqual(tape.frames.at(-1).p,p)
const records=[]
local.end='VICTORY';q.hp=0
recordScore(records,local);recordScore(records,local)
assert.equal(records[0].wins,1);assert.equal(records[1].losses,1)
for(let id=0;id<4;id++){
 for(let n=0;n<4;n++)assert(narrative(id,n,'opponent').length>40)
 const boss=match(body(),body(1),id,true,2,0)
 storyMatch(boss);assert.equal(boss.q.hp,160)
 boss.pulse=0;pulse(boss,dt);assert.equal(boss.p.hp,108)
 boss.q.hp=78;boss.pulse=0;boss.p.y=1
 pulse(boss,dt);assert.equal(boss.p.hp,108);assert(boss.enraged)
 for(let stage=0;stage<3;stage++){
  let won=false
  for(let gap=22;gap<59&&!won;gap++){
   const m=match(body(),body(1),id,true,stage,0)
   storyMatch(m)
   for(let i=0;i<11000&&!m.end;i++){
    const {p,q}=m,d=Math.hypot(p.x-q.x,p.z-q.z)
    const keys={}
    if(m.pulse<.32&&p.grounded)keys.jump=true
    else if(q.action&&!q.action.done&&d<2.6)keys.guard=true
    else if(i%gap===0){
     if(p.fury===100)keys.ult=true
     else if(!p.specialCD&&p.ki>=35&&d<5)keys.power=true
     else if(!p.blinkCD&&p.ki>=20&&d>2)keys.blink=true
     else if(d>3)keys.bolt=true
     else keys.light=true
    }
    battle(m,keys,dt)
   }
   won=m.end==='VICTORY'
  }
  assert(won,'Campaign '+id+' stage '+stage)
 }
}
console.log('Both control sets, replay, records, pulse and all twelve Rookie story fights passed')
