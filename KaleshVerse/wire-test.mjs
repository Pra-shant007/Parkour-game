import assert from 'node:assert/strict'
import {body} from './src/motion.mjs'
import {match,battle} from './src/fight.js'
import {parseCode,roomCode,validPick,applyFrame,packet,readInput,takeInput} from './src/wire.js'
import {recordScore} from './src/highlights.js'
const codes=new Set(Array.from({length:100},roomCode))
assert.equal(codes.size,100)
for(const c of codes)assert.equal(parseCode(c.toLowerCase()),c)
assert(!parseCode('wrong'))
assert(!validPick({id:4,skin:0}))
const keys=readInput({hp:500,x:-5,z:NaN},readInput({light:true}))
assert.deepEqual([keys.x,keys.z,keys.hp],[-1,0,undefined])
assert(takeInput(keys).light)
assert(!takeInput(keys).light)
for(let id=0;id<4;id++)for(let rival=0;rival<4;rival++){
 const h=match(body(),body(1),id,false),g=match(body(),body(1),rival,false)
 h.q.id=rival;g.q.id=id;g.online=true
 const frames=()=>JSON.parse(JSON.stringify(packet(h,h.events)))
 assert(!applyFrame(g,{...frames(),end:'bad'}))
 for(let i=0;i<1440&&!h.end;i++){
  const one=i%149===0?{bolt:true}:i%61===0?{light:true}:{}
  const two=i%420===0?{power:true}:i%77===0?{heavy:true}:{}
  battle(h,one,1/120,two)
  if(i%4===3||h.end){
   assert(applyFrame(g,frames()))
   h.events=[]
   assert.deepEqual([g.q.hp,g.p.hp,g.time,g.p.y,g.q.x],[h.p.hp,h.q.hp,h.time,h.q.y,h.p.x])
   g.events=[]
  }
 }
 if(!h.end){h.p.hp=0;battle(h,{},1/120,{});while(!h.end)battle(h,{},1/120,{});assert(applyFrame(g,frames()))}
 const records=[]
 recordScore(records,g);recordScore(records,g)
 assert.equal(Object.keys(records).length,1)
 assert.equal(records[rival].wins+records[rival].draws+records[rival].losses,1)
}
console.log('16 online fighter pairings, input filtering, mirrored results, timing and stats passed')
