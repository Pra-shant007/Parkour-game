import {radius} from './motion.mjs'
export const venues=['SPICE MARKET','KITE TERRACE','MIDNIGHT BAZAAR']
export function layout(stage){
 const props=[]
 for(let i=0;i<8;i++){
  const angle=(i+.5)*Math.PI/4+stage*.23
  const stall=i%2===stage%2,r=stall?10.7:8.7
  props.push({x:r*Math.sin(angle),z:r*Math.cos(angle),angle,stall,r:stall?1.32:.84,h:stall?2.42:1.42,hp:stall?2:1,broken:null})
 }
 for(const s of [-1,1])props.push({x:s*[5.6,4,6][stage],z:s*[0,-3,3][stage],angle:0,stall:false,r:.84,h:1.42,hp:1,broken:null})
 return props
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function smash(m,o,n){
 if(!o.hp)return
 o.hp=Math.max(0,o.hp-n)
 if(!o.hp){
  o.broken=m.elapsed
  m.events.push({x:o.x,y:.78,z:o.z,type:'impact',name:o.stall?'STALL CRASH':'SMASH',color:0xffb53d,size:1.3})
 }
}
export function shotBlock(m,s){
 const o=m.props.find(o=>o.hp&&s.y<o.h&&s.y>0&&dist(s,o)<o.r+.12)
 if(o)smash(m,o,1)
 return !!o
}
export function wreck(m,a,b,k){
 const d=dist(a,b)||1
 for(const o of m.props){
  if(!o.hp)continue
  const along=((o.x-a.x)*(b.x-a.x)+(o.z-a.z)*(b.z-a.z))/d
  const side=Math.abs((o.x-a.x)*(b.z-a.z)-(o.z-a.z)*(b.x-a.x))/d
  if(k==='ultimate'&&along>=0&&along<=25&&side<o.r+.85&&a.y+1+(b.y-a.y)*along/d<o.h+.85)smash(m,o,2)
  else if(a.y<o.h&&dist(a,o)<o.r+({vortex:5,quake:5.6,rush:2.2}[k]||1.6)&&
   (['vortex','quake'].includes(k)||along>0&&side<o.r+.65)){
    smash(m,o,['jab','cross'].includes(k)?1:2)
    if(o.hp)return true
   }
 }
 return false
}
export function collide(m,a){
 if(a.push>.38&&Math.hypot(a.x,a.z)>=radius-.001&&a.x*Math.sin(a.dir)+a.z*Math.cos(a.dir)>0){
  a.dir+=Math.PI;a.push=1.7;a.stun=Math.max(a.stun,.37)
  a.hp=Math.max(0,a.hp-5)
  m.events.push({x:a.x,z:a.z,y:a.y+1,type:'impact',size:2,name:'WALL BOUNCE  −5',color:0xffbb23})
 }
 for(const o of m.props){
  const d=dist(a,o),gap=o.r+.36
  if(!o.hp||a.y>=o.h||d>=gap)continue
  if(a.push>.25||a.dash||a.action?.k==='rush'){
   smash(m,o,2)
   if(a.push>.25){a.hp=Math.max(0,a.hp-4);a.stun=Math.max(.36,a.stun)}
   continue
  }
  a.x=o.x+(d?(a.x-o.x)/d:1)*gap
  a.z=o.z+(d?(a.z-o.z)/d:0)*gap
 }
}
