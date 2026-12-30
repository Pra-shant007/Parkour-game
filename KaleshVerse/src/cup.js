export const levels=['ROOKIE','PRO','ELITE']
export function circuit(id,level=0){
 return {id,stage:0,level,score:0,order:[1,2,3].map(i=>(id+i)%4),complete:false,banked:false}
}
export function result(run,m){
 if(run.banked||m.end!=='VICTORY')return
 run.banked=true
 run.score+=Math.round(500+5*m.p.hp+3*m.time+100*m.stage)
 run.complete=run.stage===2
}
export function next(run){
 if(run.banked&&!run.complete){run.stage++;run.banked=false}
 else if(run.complete)Object.assign(run,circuit(run.id,run.level))
}
// Decisions are sampled on a reaction timer. The CPU responds to visible attacks and shots.
export function tactics(m,dt){
 const {p,q,elapsed:t,level:l}=m
 const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz),face=Math.atan2(dx,dz)
 const input={face}
 if(t<1.25-.31*l)return input
 const reach=[7.8,5,5.6,9.8][q.id]
 const threat=m.shots.some(s=>s.owner!==q.id&&Math.hypot(s.x-q.x,s.z-q.z)<4.4)
 const attack=p.action&&!p.action.done&&(d<2.65||['ultimate','rush','barrage'].includes(p.action.k))
 const airborne=p.y>1.6&&p.flying
 if(airborne!==q.flying&&(!airborne||q.ki>27))input.fly=true
 if(q.flying){input.up=p.y>q.y+.4;input.crouch=p.y<q.y-.4}
 const side=Math.sin(t*1.9)>0?1:-1
 let forward=d>1.52?1:0,strafe=d>2&&d<6?side*.27*l:0
 if(q.id===3&&q.ki>35&&d<3&&!q.blinkCD)forward=-.6
 for(const o of m.props){
  if(!o.hp||q.y>o.h)continue
  const x=o.x-q.x,z=o.z-q.z
  if(x*Math.sin(face)+z*Math.cos(face)>0&&Math.hypot(x,z)<o.r+1.14){
   strafe=x*Math.cos(face)-z*Math.sin(face)>0?-1:1
   forward=.27
  }
 }
 input.x=Math.sin(face)*forward+Math.cos(face)*strafe
 input.z=Math.cos(face)*forward-Math.sin(face)*strafe
 input.sprint=d>5
 if(q.stun||q.action||q.dash)return input
 if(t<m.defend)return {...input,guard:true}
 if((attack||threat)&&t>(m.reactAt||0)&&l>0){
  m.reactAt=t+(l===1?2.3:1.28)
  if((p.action?.k==='ultimate'||p.action?.k==='heavy'||q.armor<24)&&!q.cool){
   input.x=Math.cos(face)*side;input.z=-Math.sin(face)*side;input.dash=true
  }else if(!q.guardCD){input.guard=true;m.defend=t+.4}
  return input
 }
 if(t<m.aiDelay)return input
 const beat=m.cycle++%6
 m.aiDelay=t+[1.12,.77,.55][l]+.07*(beat%3)
 if(q.fury>=100&&(!p.guard||beat===3))input.ult=true
 else if(q.ki>=20&&!q.blinkCD&&(p.y>1.1||d>8||p.guard&&d>3))input.blink=true
 else if(d<reach&&q.ki>=35&&!q.specialCD&&(beat!==0||l===2))input.power=true
 else if(d>2.35){
  if(q.ki>=15&&!q.boltCD)input.bolt=true
  else m.aiDelay=t+.22
 }else if(p.guard||beat===2||beat===5)input.heavy=true
 else{input.light=true;if(l&&beat<2)m.aiDelay=t+.31}
 return input
}
