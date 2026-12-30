export const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
export const damp=(a,b,k,t)=>a+(b-a)*(1-Math.exp(-k*t))
export const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const radius=13.3
export function body(i=0){
 return {x:i?1.2:-1.2,z:i?-3.6:3.6,y:0,vx:0,vz:0,vy:0,heading:i?-.24:Math.PI-.24,
 grounded:true,phase:i*3,run:0,sprint:0,crouch:0,air:0,land:0,jumps:0,wind:0,
 dash:0,cool:0,turn:0,gesture:0,flip:0,jumpQueue:0,lean:0,fwd:0,side:0,lead:0,time:0}
}
export function step(p,input,dt){
 p.time+=dt
 let {x=0,z=0,sprint,crouch,face}=input
 const n=Math.hypot(x,z)
 if(n>1){x/=n;z/=n}
 const moving=n>.08,camLocked=Number.isFinite(face)
 p.cool=Math.max(0,p.cool-dt)
 p.gesture=Math.max(0,p.gesture-dt)
 if(input.emote&&p.grounded&&!moving&&!p.dash)p.gesture=2.1
 if(moving||input.jump||input.dash||crouch)p.gesture=0
 if(input.dash&&!p.cool&&(p.grounded||p.flying)){
  p.dash=.22;p.cool=.85
  const dir=moving?Math.atan2(x,z):p.heading
  p.dx=Math.sin(dir);p.dz=Math.cos(dir)
 }
 p.jumpQueue=input.jump?.14:Math.max(0,p.jumpQueue-dt)
 if(p.jumpQueue&&p.jumps<2&&!p.dash){
  p.jumpQueue=0;p.jumps++;p.grounded=false;p.vy=p.jumps===1?8.6:7.4
  p.flip=p.jumps===2?.56:0
  p.land=0
 }
 const speed=crouch?2.1:sprint?8:4.45
 const acc=p.grounded?(moving?15:21):5.2
 p.vx=damp(p.vx,x*speed,acc,dt);p.vz=damp(p.vz,z*speed,acc,dt)
 if(p.dash){
  const v=4+12*Math.sin(Math.PI*p.dash/.22)
  p.vx=p.dx*v;p.vz=p.dz*v;p.dash=Math.max(0,p.dash-dt)
 }
 p.x+=p.vx*dt;p.z+=p.vz*dt
 if(!p.grounded){
  p.vy-=22*dt;p.y+=p.vy*dt
  if(p.y<=0){p.y=0;p.grounded=true;p.land=clamp(-p.vy/10,.35,1);p.vy=p.jumps=p.flip=0}
 }
 const v=Math.hypot(p.vx,p.vz)
 const target=camLocked?face:v>.22?Math.atan2(p.vx,p.vz):p.heading
 const turn=delta(p.heading,target)
 p.heading+=turn*(1-Math.exp(-dt*18))
 p.lean=damp(p.lean,clamp(turn,-.8,.8)*v*.035,8,dt)
 p.phase+=dt*(v<.15?0:Math.min(15.8,4.5+v*1.46))
 p.run=damp(p.run,clamp(v/3.4,0,1),16,dt)
 p.sprint=damp(p.sprint,clamp((v-4)/4,0,1),12,dt)
 const a=Math.cos(p.heading),b=Math.sin(p.heading)
 p.fwd=damp(p.fwd,(p.vx*b+p.vz*a)/Math.max(1,v),16,dt)
 p.side=damp(p.side,(p.vx*a-p.vz*b)/Math.max(1,v),16,dt)
 p.crouch=damp(p.crouch,p.grounded&&crouch?1:0,16,dt)
 p.air=damp(p.air,p.grounded?0:1,22,dt)
 p.land*=Math.exp(-dt*9);p.flip=Math.max(0,p.flip-dt)
 p.wind=damp(p.wind,v*.09,6,dt)
 p.lead=damp(p.lead,p.dash?1:0,23,dt)
 bound(p)
}
export function bound(p){
 const d=Math.hypot(p.x,p.z)
 if(d>radius){
  const x=p.x/d,z=p.z/d
  p.x=x*radius;p.z=z*radius
  const vn=Math.max(0,x*p.vx+z*p.vz)
  p.vx-=x*vn;p.vz-=z*vn
 }
}
export function separate(a,b){
 if(Math.abs(a.y-b.y)>1.65)return
 let x=a.x-b.x,z=a.z-b.z,d=Math.hypot(x,z)
 if(d>=1.02)return
 if(!d){x=1;z=0;d=.0001}
 const k=(1.02-d)*.5
 x=x/(d===.0001?1:d)*k;z=z/(d===.0001?1:d)*k
 a.x+=x;a.z+=z;b.x-=x;b.z-=z
 bound(a);bound(b)
}
