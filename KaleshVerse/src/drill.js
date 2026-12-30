import * as T from 'three'
const route=[[0,0,'SPRINT'],[-5,-5,'JUMP'],[-9,2,'DODGE'],[0,9,'FLIP'],[8,3,'CROUCH'],[6,-7,'SPRINT'],[0,0,'FINISH']]
export function drill(scene,readout){
 const target=new T.Group()
 const mat=new T.MeshBasicMaterial({color:0xffed74})
 const ring=new T.Mesh(new T.TorusGeometry(1.55,.06,8,56),mat)
 ring.rotation.x=Math.PI/2;ring.position.y=.07;target.add(ring)
 const gem=new T.Mesh(new T.OctahedronGeometry(.31),mat)
 target.add(gem)
 const beam=new T.Mesh(new T.CylinderGeometry(.05,.18,2.8,12),new T.MeshBasicMaterial({color:0xffdb30,transparent:true,opacity:.62}))
 beam.position.y=1.4;target.add(beam)
 scene.add(target)
 let i,time,best=Infinity
 try{best=Number(localStorage.getItem('kv-trail'))||Infinity}catch{}
 function stop(){target.visible=false;readout.hidden=true}
 stop()
 function start(){
  i=time=0;target.visible=true;readout.hidden=false
  target.position.set(0,0,0)
 }
 function update(p,dt,yaw){
  if(!target.visible)return
  time+=dt
  const [x,z,goal]=route[i],dx=x-p.x,dz=z-p.z
  const valid={SPRINT:p.sprint>.45,JUMP:p.y>.36,DODGE:p.dash>0,FLIP:p.flip>0,CROUCH:p.crouch>.45,FINISH:true}
  const d=Math.hypot(dx,dz)
  gem.rotation.y=time*3;gem.position.y=2.75+Math.sin(time*4)*.14
  const angle=Math.atan2(dx,-dz)-yaw
  const dir='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8]
  readout.textContent=(i+1)+' / 7　'+goal+'　'+dir+' '+Math.ceil(d)+' m　'+time.toFixed(2)+' s'
  if(d>1.55||!valid[goal])return
  if(++i===route.length){
   target.visible=false;best=Math.min(best,time)
   try{localStorage.setItem('kv-trail',best)}catch{}
   readout.textContent='FINISH　'+time.toFixed(2)+' s　 BEST　'+best.toFixed(2)+' s'
  }else target.position.set(route[i][0],0,route[i][1])
 }
 return {start,stop,update,target}
}
