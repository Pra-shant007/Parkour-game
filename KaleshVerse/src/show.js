import * as T from 'three'
import {colors} from './fight'
let ctx
export function soundOn(){
 if(!window.AudioContext)return
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
}
function effect(type){
 if(!ctx)return
 const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain()
 const hit=type==='impact'||type==='beam'
 o.type=hit?'triangle':'sine'
 o.frequency.setValueAtTime(hit?180:type==='block'?950:460,t)
 o.frequency.exponentialRampToValueAtTime(type==='charge'?940:hit?32:100,t+.16)
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(hit?.36:.085,t+.008)
 g.gain.exponentialRampToValueAtTime(.001,t+.22)
 o.connect(g).connect(ctx.destination);o.start();o.stop(t+.23)
}
export function animate(r,a){
 const {hip,spine,head,limbs}=r
 const act=a.action
 if(!a.hp){hip.rotation.x=-1.5;hip.position.y=.23;return}
 if(a.stun){spine.rotation.x=-.49;head.rotation.x=-.35;hip.position.y-=.12}
 if(a.flying){hip.rotation.x=.37;spine.rotation.x=.18;head.rotation.x=-.38}
 for(const {arm,fore,s,thigh,shin} of limbs){
  if(a.flying){thigh.rotation.x=.1;shin.rotation.x=.48;arm.rotation.x=.52;fore.rotation.x=-.14}
  if(a.guard){arm.rotation.set(-.93,-s*.34,.07*s);fore.rotation.set(-1.96,0,0);spine.rotation.set(.21,0,0)}
 }
 if(!act)return
 const {age,wind,duration,k}=act
 const w=age<wind?(age/wind)**2:Math.max(0,1-(age-wind)/(duration-wind))**.65
 const side=k==='cross'?-1:1
 hip.rotation.y*=1-w
 spine.rotation.y+=(side*-.48-spine.rotation.y)*w
 head.rotation.y=.41*w
 spine.rotation.x+=(k==='kick'?-.36:k==='quake'?.86:.31)*w
 if(k==='vortex'||k==='kick')hip.rotation.y+=Math.PI*2*Math.min(1,age/wind)
 for(const {arm,fore,s,thigh,shin} of limbs){
  if(k==='kick'){
   if(s===1){thigh.rotation.x+=(-2.08-thigh.rotation.x)*w;shin.rotation.x*=1-w}
  }else if(s===side||!['jab','cross','rush','heavy'].includes(k)){
   arm.rotation.x+=((k==='heavy'?-2.7:k==='quake'?-.34:-1.86)-arm.rotation.x)*w
   arm.rotation.y+=(-s*.23-arm.rotation.y)*w
   fore.rotation.x*=1-w
  }
 }
}
export function effects(scene){
 const root=new T.Group();scene.add(root)
 const ball=new T.SphereGeometry(1,14,10),ring=new T.TorusGeometry(1,.038,6,48),rod=new T.CylinderGeometry(1,1,1,10)
 const up=new T.Vector3(0,1,0)
 const pools=new Map()
 function make(geo,color,pos){
  if(!pools.has(geo))pools.set(geo,[])
  const o=pools.get(geo).pop()??new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  o.material.color.set(color);o.material.opacity=1;o.quaternion.identity();o.scale.setScalar(1)
  o.position.copy(pos);root.add(o);return o
 }
 function clear(){
  for(const o of root.children)pools.get(o.geometry).push(o)
  root.clear()
 }
 let live=[],shake=0
 function reset(){clear();live=[];shake=0}
 function update(m,dt,cam){
  clear()
  for(const e of m.events){
   effect(e.type)
   if(e.type==='impact'||e.type==='beam')shake=.032*e.size
   live.push({...e,life:0,duration:['charge','beam','vortex','quake'].includes(e.type)?.54:.29})
  }
  m.events.length=0
  shake*=Math.exp(-dt*14)
  cam.position.x+=Math.sin(m.elapsed*180)*shake
  cam.position.y+=Math.cos(m.elapsed*200)*shake
  for(const s of m.shots){
   make(ball,colors[s.owner],s).scale.setScalar(.33)
   make(ball,0xffffcc,s).scale.setScalar(.19)
   for(let i=1;i<=5;i++)make(ball,colors[s.owner],s).translateOnAxis(new T.Vector3(s.vx,s.vy,s.vz),-.017*i).scale.setScalar(.25-i*.035)
  }
  for(const a of [m.p,m.q]){
   if(!a.hp)continue
   if(a.flying||a.guard){
    const o=make(a.guard?ball:ring,a.guard?0x47cbff:colors[a.id],a)
    o.rotation.x=Math.PI/2;o.scale.setScalar(a.guard?1.17:.62)
    o.position.y+=a.guard?1:.05;o.material.opacity=a.guard?.25:.78
   }
  }
  live=live.filter(e=>(e.life+=dt)<e.duration)
  for(const e of live){
   const u=e.life/e.duration,{type,size,color}=e
   const first=root.children.length
   if(e.to){
    const dest=new T.Vector3().copy(e.to),dir=dest.clone().sub(e)
    for(let i=0;i<2;i++){
     const o=make(rod,i?0xfff4c4:color,e)
     o.position.lerp(dest,.5);o.quaternion.setFromUnitVectors(up,dir.clone().normalize())
     const w=(i?.105:.27)*size*(1-u*.76)
     o.scale.set(w,dir.length,w)
    }
   }
   const horizontal=['quake','vortex','charge','cast'].includes(type)
   for(let i=0;i<(horizontal?4:1);i++){
    const o=make(ring,color,e)
    if(horizontal){o.rotation.x=Math.PI/2;o.position.y+=-.92+i*(type==='vortex'?.61:.16)}
    else o.quaternion.copy(cam.quaternion)
    o.scale.setScalar(.1+size*(type==='charge'?1-u:u)*(1-i*.124))
   }
   if(type==='impact'||type==='block'||type==='barrage'||type==='quake'){
    for(let j=0;j<16;j++){
     const o=make(rod,j%2?0xffbf3a:0xfffadb,e)
     const v=new T.Vector3(Math.sin(2.4*j),Math.cos(2.4*j),Math.sin(j)).normalize()
     o.position.addScaledVector(v,(.2+u)*Math.sqrt(size))
     o.scale.set(.027,.2+.24*u,.027);o.quaternion.setFromUnitVectors(up,v)
    }
   }
   for(let i=first;i<root.children.length;i++)root.children[i].material.opacity=1-u*u
  }
 }
 return {reset,update}
}
