import {body} from './src/motion.mjs'
import {match,battle} from './src/fight.js'
import assert from 'node:assert/strict'
const create=(id=0,d=1.25,bot=false)=>{
 const m=match(body(),body(1),id,bot,0,0)
 m.p.x=m.q.x=m.p.z=0;m.q.z=d
 return m
}
function advance(m,t,key={},other={},hold=false){
 for(let i=0;i<Math.round(t*120);i++)
  battle(m,hold||!i?key:{},1/120,m.bot?undefined:other)
}
for(let i=0;i<4;i++){
 let m=create(i,3.5)
 advance(m,.95,{power:true})
 assert.equal(m.q.hp,120-[23,21,27,22][i])
 assert(m.p.specialCD>3)
 advance(m,.6,{power:true});assert(!m.p.action)
 m=create(i,6,true)
 advance(m,45)
 assert.equal(m.end,'DEFEAT')
 console.log('CPU KO',i,m.elapsed.toFixed(2))
 m=create(i,6,true)
 for(let t=0;t<100&&!m.end;t++){
  const a=m.p
  advance(m,.34,a.fury===100?{ult:true}:!a.specialCD&&a.ki>=35?{power:true}:!a.blinkCD&&a.ki>=20?{blink:true}:{light:true})
 }
 console.log('Duel',i,m.end,m.p.hp,m.q.hp)
 assert.equal(m.end,'VICTORY')
}
let m=create()
for(let i=0;i<3;i++)advance(m,.39,{light:true})
assert.equal(m.q.hp,93);assert.equal(m.p.hits,3)
m=create()
advance(m,.5,{heavy:true})
assert(m.q.y>.5)
advance(m,.02,{blink:true});assert(m.p.y>.5)
m=create()
advance(m,.42,{light:true},{guard:true});assert.equal(m.p.hp,106);assert.equal(m.q.hp,120)
m=create()
advance(m,.22,{},{guard:true})
advance(m,.4,{heavy:true},{guard:true});assert.equal(m.q.armor,4)
m=create(0,6)
advance(m,1,{bolt:true});assert.equal(m.q.hp,108)
m=create(0,6);advance(m,.46,{bolt:true});advance(m,.8,{},{guard:true})
assert.equal(m.p.hp,108);assert.equal(m.q.hp,120)
m=create(0,6);advance(m,.8,{ult:true});assert.equal(m.q.hp,120)
m.p.fury=100;advance(m,1.5,{ult:true});assert.equal(m.q.hp,82)
m=create()
advance(m,.4,{light:true},{dash:true});assert.equal(m.q.hp,120)
m=create()
advance(m,1,{fly:true});assert(m.p.flying&&m.p.y>1.9)
advance(m,2,{up:true},{},true);assert(m.p.y<=6&&m.p.y>5.8)
advance(m,9);assert(m.p.grounded&&!m.p.flying)
m=create()
advance(m,91);assert.equal(m.end,'DRAW')
m=create()
m.q.hp=5;advance(m,1,{light:true});assert.equal(m.end,'VICTORY')
m=create(0,6);m.p.fury=m.q.fury=100
battle(m,{ult:true},1/120,{ult:true});advance(m,1)
assert(m.events.some(e=>e.name==='BEAM CLASH'))
assert.equal(m.p.hp+m.q.hp,240)
m=create()
advance(m,.3,{},{guard:true})
advance(m,.8,{heavy:true},{guard:true});advance(m,.4,{heavy:true},{guard:true})
assert(!m.q.armor&&m.q.stun)
m=create(3,4);advance(m,1,{power:true});assert.equal(m.p.hits,3)
console.log('Combat checks passed')
