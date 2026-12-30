import {step,bound,separate,clamp} from './motion.mjs'
export const powers=['SOLAR RUSH','MONSOON VORTEX','QUAKE SLAM','PHASE BARRAGE']
export const colors=[0xff6917,0x21efff,0x559aff,0xda65ff]
// windup, duration, damage, reach, knockback
const moves={
 jab:[.095,.255,6,1.85,.15],cross:[.12,.29,8,1.95,.22],kick:[.18,.44,13,2.3,2.3],
 heavy:[.32,.63,16,2.25,1.15],bolt:[.19,.43,12,24,1.6],counter:[0,.3,14,2.9,2],
 rush:[.23,.59,23,8,3],vortex:[.27,.72,21,5,1],quake:[.42,.82,27,5.6,3.8],
 barrage:[.22,.69,8,10,.1],echo:[0,0,7,2.75,.55],ultimate:[.54,1.04,38,25,5]
}
const specials=['rush','vortex','quake','barrage']
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const point=a=>({x:a.x,z:a.z,y:a.y+1})
function init(a,id){
 Object.assign(a,{id,hp:120,ki:100,fury:0,armor:100,guard:false,parry:0,guardCD:0,
 flying:false,alt:0,stun:0,inv:0,blinkCD:0,boltCD:0,specialCD:0,action:null,
 chain:0,window:0,hits:0,combo:0,push:0,queued:null})
}
export function match(p,q,id,bot=true){
 init(p,id);init(q,(id+1)%4)
 return {p,q,bot,time:90,freeze:0,events:[],shots:[],end:'',aiDelay:.95,cycle:0,elapsed:0}
}
function event(m,a,type,name='',b=null,size=1){
 m.events.push({...point(a),type,name,to:b&&point(b),color:colors[a.id],size,enemy:a===m.q})
}
function teleport(m,a,b){
 const old=point(a),dir=angle(a,b)
 a.x=b.x+1.26*Math.sin(dir);a.z=b.z+1.26*Math.cos(dir)
 if(Math.hypot(a.x,a.z)>13.3){a.x=b.x-1.26*Math.sin(dir);a.z=b.z-1.26*Math.cos(dir)}
 bound(a)
 a.y=b.y;a.vy=0;a.alt=a.y;a.grounded=a.y===0;a.flip=a.dash=a.vx=a.vz=0
 a.heading=angle(a,b);a.inv=.23
 m.events.push({...old,type:'blink',name:'BLINK',to:point(a),color:colors[a.id],size:1,enemy:a===m.q})
}
function strike(m,a,b,k){
 if(b.inv||b.dash>.035)return
 const [,,damage,,force]=moves[k],ranged=k==='bolt'||k==='ultimate'
 let amount=damage,push=force
 if(b.guard&&b.parry&&k!=='ultimate'){
  b.fury=Math.min(100,b.fury+20)
  event(m,b,'block','PERFECT GUARD')
  if(!ranged&&range(a,b)<3){b.guard=false;strike(m,b,a,'counter')}
  else if(ranged)m.shots.push(projectile(b,a))
  return
 }
 if(b.guard){
  b.armor=Math.max(0,b.armor-damage*(k==='heavy'?6:2.6))
  if(b.armor){
   amount=Math.floor(damage*.16);push*=.3;event(m,b,'block','BLOCK')
  }else{
   b.guard=false;b.stun=.8;b.guardCD=1.4;event(m,b,'block','GUARD BREAK')
  }
 }
 if(!b.guard){
  b.action=b.queued=null;b.gesture=b.flip=b.chain=b.jumpQueue=0
  b.stun=Math.max(b.stun,k==='heavy'||k==='vortex'?.54:k==='kick'?.34:.235)
  if(k==='heavy'||k==='vortex'||k==='quake'||k==='ultimate'){
   b.flying=false;b.grounded=false;b.vy=k==='quake'?6:9
  }
  a.hits=a.combo?a.hits+1:1;a.combo=1.15
  event(m,b,'impact',k==='counter'?'COUNTER':'−'+amount,null,damage/10)
 }
 b.hp=Math.max(0,b.hp-amount)
 b.push=push;b.dir=angle(a,b)
 a.fury=Math.min(100,a.fury+(k==='ultimate'?0:amount*1.5))
 b.fury=Math.min(100,b.fury+amount*.8)
 m.freeze=Math.min(.114,.025+amount*.003)
}
function projectile(a,b){
 const d=Math.hypot(range(a,b),b.y-a.y)||1
 return {...point(a),owner:a.id,vx:(b.x-a.x)*17/d,vy:(b.y-a.y)*17/d,vz:(b.z-a.z)*17/d,life:1.5}
}
function resolve(m,a,b,k){
 const dist=range(a,b),dy=Math.abs(a.y-b.y)
 if(k==='bolt'){m.shots.push(projectile(a,b));event(m,a,'cast');return}
 if(k==='ultimate'&&b.action?.k==='ultimate'&&!b.action.done){
  event(m,a,'beam','BEAM CLASH',b,3)
  event(m,b,'beam','BEAM CLASH',a,3)
  for(const [fighter,enemy] of [[a,b],[b,a]]){
   fighter.action=null;fighter.inv=0;fighter.stun=.4;fighter.push=3;fighter.dir=angle(enemy,fighter)
  }
  m.freeze=.13
  return
 }
 if(k==='ultimate')event(m,a,'beam','SKYBREAKER',b,3)
 else if(k==='quake'||k==='vortex')event(m,a,k,'',null,moves[k][3])
 else if(k==='barrage'&&dist<=10){
  teleport(m,a,b);a.action.echo=1;event(m,a,'barrage','',b,2)
 }
 else event(m,a,'slash','',null,k==='rush'?2:1)
 if(dist>moves[k][3]||dy>(k==='ultimate'||k==='barrage'?8:k==='vortex'?4:1.55))return
 strike(m,a,b,k)
}
function drive(m,a,b,input,dt){
 for(const key of ['stun','inv','guardCD','parry','blinkCD','specialCD','boltCD','combo','window'])
  a[key]=Math.max(0,a[key]-dt)
 if(!a.window)a.chain=0
 a.ki=clamp(a.ki+dt*(a.flying?-13:10),0,100)
 if(!a.ki)a.flying=false
 if(a.queued&&(a.queued.ttl-=dt)<=0)a.queued=null
 if(!a.stun){
  const key=['ult','power','bolt','heavy','light'].find(k=>input[k])
  if(key)a.queued={key,ttl:.23}
 }
 if(input.blink&&a.action?.k==='heavy'&&a.action.done&&b.y>0&&!a.blinkCD&&a.ki>=20)a.action=null
 const free=!a.stun&&!a.action&&!a.dash
 const guarding=free&&input.guard&&!a.guardCD
 if(guarding&&!a.guard){a.parry=.145}
 if(a.guard&&!guarding){a.guardCD=.22;a.parry=0}
 a.guard=!!guarding
 if(!a.guard&&!a.guardCD)a.armor=Math.min(100,a.armor+dt*17)
 if(free&&!a.guard){
  if(input.fly&&(a.flying||a.ki>=10)){
   a.flying=!a.flying;a.alt=Math.max(2,a.y);a.vy=a.flip=0
   event(m,a,'cast',a.flying?'FLIGHT':'DIVE')
  }
  if(input.blink&&!a.blinkCD&&a.ki>=20){
   a.ki-=20;a.blinkCD=2.6;teleport(m,a,b)
  }
  if(a.queued){
   const key=a.queued.key
   a.queued=null
   let k
   if(key==='light'){k=['jab','cross','kick'][a.chain];a.chain=(a.chain+1)%3;a.window=.72}
   if(key==='heavy')k='heavy'
   if(key==='power'&&a.ki>=35&&!a.specialCD){k=specials[a.id];a.ki-=35;a.specialCD=4.5;event(m,a,'charge',powers[a.id])}
   if(key==='bolt'&&a.ki>=15&&!a.boltCD){k='bolt';a.ki-=15;a.boltCD=.9}
   if(key==='ult'&&a.fury>=100){a.fury=0;k='ultimate';a.inv=.6;event(m,a,'charge','SKYBREAKER',null,2)}
   if(k){
    const [wind,duration]=moves[k]
    a.action={k,age:0,wind,duration,done:false};a.flip=a.gesture=0
    a.heading=angle(a,b)
   }
  }
 }
 const act=a.action,dir=angle(a,b)
 let move=a.stun||act?{}:{...input}
 if(a.guard)move={x:(input.x||0)*.3,z:(input.z||0)*.3}
 if(a.flying){
  a.alt=clamp(a.alt+((move.up?1:0)-(move.crouch?1:0))*dt*4,.4,6)
  move.jump=move.crouch=false;move.sprint=true;a.grounded=false;a.vy=0
 }
 if(act||a.guard)move.face=dir
 step(a,move,dt)
 if(a.flying){a.y+=(a.alt-a.y)*dt*9;a.grounded=false;a.vy=0}
 if(a.push>.001){
  const part=a.push*(1-Math.exp(-dt*10))
  a.x+=part*Math.sin(a.dir);a.z+=part*Math.cos(a.dir);a.push-=part
 }
 if(act){
  act.age+=dt
  if(!act.done){
   const gap=range(a,b),rush=act.k==='rush'
   const lunge=Math.min(Math.max(0,gap-1.15),dt*(rush?28:moves[act.k][3]<3?3:0))
   a.x+=lunge*Math.sin(dir);a.z+=lunge*Math.cos(dir)
   if(act.age>=act.wind){act.done=true;resolve(m,a,b,act.k)}
  }
  if(act.echo&&act.echo<=2&&act.age>=act.wind+.115*act.echo&&b.hp&&range(a,b)<2.75&&Math.abs(a.y-b.y)<1.6){
   act.echo++;strike(m,a,b,'echo')
  }
  if(act.age>=act.duration)a.action=null
 }
 bound(a)
}
function brain(m,dt){
 const {q,p}=m,dir=angle(q,p),d=range(p,q)
 const input={face:dir}
 m.aiDelay-=dt
 if(m.elapsed<.65)return input
 if(q.flying!==(p.y>1.8)&&!q.stun)input.fly=true
 if(q.flying){input.up=p.y>q.y+.4;input.crouch=p.y<q.y-.4}
 if(d>1.48){input.x=Math.sin(dir);input.z=Math.cos(dir);input.sprint=d>6}
 if(m.defend>m.elapsed)input.guard=true
 else if(m.aiDelay<=0&&!q.action&&!q.stun){
  const i=m.cycle++%9
  m.aiDelay=.62+(i%3)*.28
  if(q.fury>=100)input.ult=true
  else if(i===3){m.defend=m.elapsed+.54;input.guard=true}
  else if(i===6&&d>2)input.blink=true
  else if(i===4&&!q.specialCD&&q.ki>=35)input.power=true
  else if(d>2.25)input.bolt=true
  else if(i===2||i===7)input.heavy=true
  else input.light=true
 }
 return input
}
export function battle(m,input,dt,other){
 if(m.end)return
 if(m.freeze>0){m.freeze-=dt;m.buffer={...m.buffer,...input};return}
 input={...m.buffer,...input};m.buffer=null
 m.elapsed+=dt;m.time=Math.max(0,m.time-dt)
 const {p,q}=m
 drive(m,p,q,input,dt)
 if(q.hp)drive(m,q,p,other??(m.bot?brain(m,dt):{face:angle(q,p)}),dt)
 separate(p,q)
 const incoming=m.shots
 m.shots=[]
 const remaining=incoming.filter(s=>{
  const a=s.owner===p.id?p:q,b=a===q?p:q
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt
  if(range(s,b)<.68&&Math.abs(s.y-b.y-1)<.92){strike(m,a,b,'bolt');return false}
  return (s.life-=dt)>0
 })
 m.shots.push(...remaining)
 if(!p.hp||!q.hp||!m.time){
  m.end=p.hp===q.hp?'DRAW':p.hp>q.hp?'VICTORY':'DEFEAT'
  m.shots=[]
 }
}
