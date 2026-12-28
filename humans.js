// The GLB and captured BVH takes are converted once by build-cast.mjs.
function humanCast(T,cast,cotton,pool,scene){
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp
function geometry(data){
const g=new T.BufferGeometry()
data.forEach((s,i)=>{
let a=new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
if(i===5)g.setIndex(new T.BufferAttribute(new Uint16Array(a),1))
else g.setAttribute(['position','normal','uv','skinIndex','skinWeight'][i],new T.BufferAttribute(a,[3,3,2,4,4][i]))
})
return g
}
function skeleton(data){
const bones=[]
data.rest.forEach((rest,i)=>{
let b=new T.Bone();b.name=data.names[i];b.position.fromArray(rest);b.quaternion.fromArray(rest,3);bones.push(b)
if(i)bones[data.parents[i]].add(b)})
bones[0].updateMatrixWorld(true)
return new T.Skeleton(bones)
}
const maps=cast.map(data=>data.photos.map((s,i)=>{
let t=typeof document!=='undefined'&&document.createElementNS?new T.TextureLoader().load('data:image/jpeg;base64,'+s):new T.Texture()
t.flipY=false;if(i===1)t.colorSpace=T.SRGBColorSpace;return t
}))
const outfit={value:0}
function costume(id,player){
const [normalMap,map,roughnessMap]=maps[id]
const m=new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.86,side:T.DoubleSide})
m.normalScale.setScalar(player?.66:.24)
m.customProgramCacheKey=()=>player?'runner':'pedestrian'
m.onBeforeCompile=s=>{
if(!player)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')
s.uniforms.look=outfit
s.uniforms.cotton={value:cotton[0]};s.uniforms.suiting={value:cotton[2]};s.uniforms.pleats={value:cotton[3]}
s.vertexShader='attribute vec3 dressPoint;varying vec3 restP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestP=dressPoint;')
s.fragmentShader='uniform float look;uniform sampler2D cotton,suiting,pleats; varying vec3 restP;\n'+s.fragmentShader
s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
#include <map_fragment>
float y=restP.y,x=abs(restP.x);
vec2 fabric=vec2(fract(.5+restP.x*1.55+restP.z*.33),fract(y*1.36));
float face=smoothstep(1.434,1.47,y)*(1.-smoothstep(.084,.143,x));
float hand=smoothstep(.405,.44,x);
float skin=max(face,hand);
`+(player?`
if(y<.776&&x<.31)discard;
vec3 base=diffuseColor.rgb;
vec3 top=texture2D(cotton,fabric*.487+vec2(.006,.506)).rgb;
vec3 pants=texture2D(pleats,fabric*.486+vec2(.506,.006)).rgb;
vec3 wool=texture2D(suiting,fabric*.486+vec2(.006,.006)).rgb;
if(look==1.)top*=vec3(.045,.43,.45);
if(look==2.){top*=vec3(.64,.09,.043);pants=wool*vec3(1.4,1.6,2.2);}
if(look>=3.){top=wool*vec3(.92,1.,1.34);pants=wool;}
if(look==4.&&restP.z>0.&&x<(y-1.14)*.24)top=x<.017?vec3(.29,.019,.007):vec3(.88);
vec3 cloth=mix(pants,top,smoothstep(.915,.935,y));
float front=step(.045,restP.z);
if(look<3.&&front>.5&&x<.016&&y>1.155&&y<1.446){
 cloth*=.68;
 if(length(vec2(restP.x,mod(y,.056)-.028))<.008)cloth=vec3(.65,.44,.16);
}
if(look==4.&&front>.5&&y>1.05&&x<(y-1.03)*.42&&x>(y-1.14)*.24)cloth*=.44;
if(look==4.&&restP.z>0.&&y>1.14&&abs(x-(y-1.14)*.36)<.022)cloth*=.44;
if(y<.121)cloth=vec3(.052,.026,.015);
if(look==3.&&y>1.48&&y<1.61)skin=0.;
diffuseColor.rgb=mix(cloth,base*vec3(.82,.57,.43),skin);
`:`
float garment=(1.-smoothstep(1.355,1.41,y))*(1.-smoothstep(.32,.385,x))*smoothstep(.824,.841,y);
diffuseColor.rgb*=mix(vec3(.59,.35,.21),vec3(1.),garment);
#ifdef USE_COLOR
diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*texture2D(cotton,fabric*.487+vec2(.006,.506)).rgb*(.65+.57*sampledDiffuseColor.g),garment);
if(y<.835&&x<.33)diffuseColor.rgb=y<.117?vec3(.031,.018,.011):texture2D(suiting,fabric*.486+.006).rgb*(1.2+vColor.rgb*2.);
#endif
`))
}
return m
}
const q=new Q(),r=new Q()
function sample(arr,t,i,out){
let f=clamp(t,0,1)*(arr.length-1),a=Math.floor(f),b=Math.min(a+1,arr.length-1)
return out.fromArray(arr[a],1+i*4).normalize().slerp(r.fromArray(arr[b],1+i*4).normalize(),f-a)
}
// Bake shared walking poses for the instanced street population.
const groups=cast.map((data,id)=>{
let base=geometry(data.street),rig=skeleton(data),material=costume(id,false)
const phases=[]
for(let j=0;j<20;j++){
let t=j/20,geo=base.clone()
geo.setAttribute('dressPoint',base.attributes.position)
rig.bones.forEach((b,i)=>sample(data.clips.walk,t,i,b.quaternion))
rig.bones[0].position.y=data.clips.walk[Math.floor(t*(data.clips.walk.length-1))][0]
rig.bones[0].updateMatrixWorld(true);rig.update()
let mats=rig.bones.map((_,i)=>new T.Matrix4().fromArray(rig.boneMatrices,i*16))
let {position,normal,skinIndex,skinWeight}=geo.attributes,min=10
let v=new V(),n=new V(),a=new V(),b=new V(),tmp=new V()
for(let k=0;k<position.count;k++){
v.fromBufferAttribute(position,k);n.fromBufferAttribute(normal,k);a.setScalar(0);b.setScalar(0)
for(let l=0;l<4;l++){
let w=skinWeight.getComponent(k,l);if(!w)continue
let matrix=mats[skinIndex.getComponent(k,l)]
a.addScaledVector(tmp.copy(v).applyMatrix4(matrix),w);b.addScaledVector(tmp.copy(n).transformDirection(matrix),w)}
min=Math.min(min,a.y);position.setXYZ(k,a.x,a.y,a.z);normal.setXYZ(k,b.x,b.y,b.z)
}
geo.translate(0,-min,0)
let mesh=new T.InstancedMesh(geo,material,192);mesh.frustumCulled=false;mesh.receiveShadow=true
mesh.setColorAt(0,new T.Color(1,1,1));mesh.count=0;pool.set(geo,mesh);scene.add(mesh);phases.push(geo)
}
return phases
})
const data=cast[0],rig=skeleton(data),bones=rig.bones,clips=data.clips
let geo=geometry(data.near);geo.setAttribute('dressPoint',geo.attributes.position.clone())
const model=new T.SkinnedMesh(geo,costume(0,true))
model.add(bones[0]);model.bind(rig,new T.Matrix4());model.frustumCulled=false;model.receiveShadow=true
const body=new T.Group();body.add(model);body.rotation.y=Math.PI
// The hood and kurta hem follow the head and pelvic joints independently.
const fit=tailor(T,rig,model,cotton)
const hood=new T.Mesh(new T.SphereGeometry(.166,36,26,2.28,Math.PI*2-1.42,0,2.61),new T.MeshStandardMaterial({map:cotton[2],side:T.DoubleSide}))
hood.scale.set(.95,1.24,1.07);body.add(hood);const crown=new T.Mesh(new T.SphereGeometry(.166,32,14,0,Math.PI*2,0,1.16),hood.material);hood.add(crown)


const belt=new T.Mesh(new T.CylinderGeometry(.223,.228,.06,36,1,true),new T.MeshStandardMaterial({map:cotton[1],side:T.DoubleSide}))
belt.scale.z=.974;body.add(belt)
const scarf=clothRibbon(T,cotton[1]);body.add(scarf.mesh)
let current=-1
function change(i){
if(current===i)return
fit(i);current=outfit.value=i;hood.visible=i===3;belt.visible=scarf.mesh.visible=i===0||i===3

let a=geo.attributes.position,rest=geo.attributes.dressPoint,n=geo.attributes.normal
for(let k=0;k<a.count;k++){
let y=rest.getY(k),wide=(i===0?.042:.011)*clamp((.77-y)*7,0,1)*clamp((y-.13)*8,0,1)
if(y<.12)wide=.009
let x=rest.getX(k),z=rest.getZ(k),center=x>0?.12:-.12
let taper=1-.22*clamp(1-Math.abs(y-.657)*7,0,1)
a.setXYZ(k,center+(x-center)*taper+wide*n.getX(k),y,z*taper+wide*n.getZ(k))}
a.needsUpdate=true
}
const anchor=new V(),v=new V(),inv=new T.Matrix4(),delta=new Q(),standing=new Q()
let clock=0,footY=0,pace=1.55,lead=1,wasUp=false
// Two-link inverse kinematics, solved in world space with an elbow guide.
function reach(first,target,guide,strength){
 const a=bones[first],b=bones[first+1],c=bones[first+2]
 const shoulder=a.getWorldPosition(new V()),elbow=b.getWorldPosition(new V()),hand=c.getWorldPosition(new V())
 const u=elbow.distanceTo(shoulder),l=hand.distanceTo(elbow)
 const ray=target.clone().sub(shoulder),d=clamp(ray.length(),Math.abs(u-l)+.001,u+l-.001)
 ray.normalize()
 const along=(u*u-l*l+d*d)/(2*d)
 guide.addScaledVector(ray,-guide.dot(ray)).normalize()
 const bend=shoulder.clone().addScaledVector(ray,along).addScaledVector(guide,Math.sqrt(Math.max(0,u*u-along*along)))
 function align(joint,child,destination){
  const base=joint.getWorldPosition(new V()),origin=child.getWorldPosition(new V()).sub(base).normalize()
  const adjust=new Q().setFromUnitVectors(origin,destination.clone().sub(base).normalize())
  const parent=joint.parent.getWorldQuaternion(new Q())
  adjust.multiply(parent).premultiply(parent.invert())
  joint.quaternion.premultiply(new Q().slerp(adjust,strength))
 }
 align(a,b,bend);align(b,c,target)
}
function update(dt,state){
let {phase,run,lift,climb,balance,land,vy,time,speed,turn,heading}=state
const {spin=0,trick='',vault=0}=state
let tuck=Math.sin(Math.PI*spin)**.72
pace+=((speed>6?2.13:1.67)-pace)*(1-Math.exp(-dt*8))
clock+=dt*pace*run
let airborne=clamp((9.8-vy)/19.6,0,1)
let ladder=(phase/9.4)%1,blend=clamp((ladder-.8)/.2,0,1)
bones.forEach((b,i)=>{
sample(clips.idle,0,i,standing)
let a=sample(clips.run,clock%1,i,q)
standing.slerp(a,run)
standing.slerp(sample(clips.jump,.25+.46*airborne,i,q),lift)
if(land>.001)standing.slerp(sample(clips.jump,.78,i,q),Math.min(.85,land*5))
if(climb>.001){
sample(clips.climb,ladder,i,q)
if(blend)q.slerp(sample(clips.climb,0,i,delta),blend)
standing.slerp(q,climb)}
if(i&&tuck>.001){
 let f=trick==='Front flip'?1-spin:spin
 standing.slerp(sample(clips.flip,.05+.86*f,i,q),Math.min(1,tuck*1.39))
}
if(vault>.001&&i)standing.slerp(sample(clips.climb,.54,i,q),vault)
b.quaternion.copy(standing)
})
// The source hand markers use a different wrist axis. Keep the palms aligned to the forearms.
for(let i of [15,23])bones[i].quaternion.slerp(q.fromArray(data.rest[i],3),1-run)
for(let [i,side] of [[13,1],[21,-1]]){
 let stride=.5+.5*Math.sin(phase*1.25+side*Math.PI/2)
 bones[i].quaternion.premultiply(q.setFromAxisAngle(new V(1,0,0),-climb*(.65+stride*.91)))
}
if(vy>5&&!wasUp)lead=Math.sin(clock*2*Math.PI)>0?1:-1
wasUp=vy>5
let airborneKnee=lift*(1-tuck)*Math.sin(Math.PI*airborne)
for(let [i,side] of [[1,1],[5,-1]]){
 let forward=side===lead
 bones[i].quaternion.premultiply(q.setFromAxisAngle(new V(1,0,0),(forward?-.93:.32)*airborneKnee))
 bones[i+1].quaternion.premultiply(q.setFromAxisAngle(new V(1,0,0),(forward?.74:.43)*airborneKnee))
}
const sprint=run*clamp((pace-1.6)*2,0,1)
bones[10].rotateX(.11*sprint+.17*land+.42*vault+.18*tuck+.18*airborneKnee)
bones[16].rotateX(-.078*sprint+.17*tuck)
if(trick==='Corkscrew')bones[11].rotateY(.57*tuck)
let root=bones[0]
let f=(clock%1)*(clips.run.length-1),j=Math.floor(f)
let height=T.MathUtils.lerp(clips.run[j][0],clips.run[j+1][0],f-j)
root.position.y=.925+.003*Math.sin(time*3)+run*(height-.925)+.05*lift-land-.13*vault
root.position.x=data.rest[0][0]+.019*Math.sin(clock*Math.PI*2)*run
bones[11].rotateZ(-turn*.16)
model.updateWorldMatrix(true,true);inv.copy(model.matrixWorld).invert()
function local(i,out){return out.setFromMatrixPosition(bones[i].matrixWorld).applyMatrix4(inv)}
// Keep planted shoes level in idle, then release the ankle into the captured stride.
for(let foot of [3,7]){
let parent=bones[foot].parent.getWorldQuaternion(q).invert()
let bind=standing.setFromRotationMatrix(new T.Matrix4().extractRotation(rig.boneInverses[foot].clone().invert()))
delta.copy(parent).multiply(model.getWorldQuaternion(r)).multiply(bind)
bones[foot].quaternion.slerp(delta,(1-run)*(1-lift)*(1-climb))
}
model.updateMatrixWorld(true)
// Follow the lower shoe through stance, retaining the flight phase of each stride.
let low=Math.min(local(3,v).y-.11,local(7,v).y-.11,local(4,v).y-.025,local(8,v).y-.025)
let groundWeight=(1-lift)*(1-climb)*(1-vault)
let correction=clamp(-low,-.09*(1-run),.11)*groundWeight
footY+=(correction-footY)*(1-Math.exp(-dt*33))
root.position.y+=footY
model.updateMatrixWorld(true)
if(climb>.005){
 for(let [arm,side] of [[13,1],[21,-1]]){
 let cycle=phase*1.25+(side<0?Math.PI:0)
 let y=1.48+.295*Math.sin(cycle)
 let target=new V(side*(state.pole?.068:.235),y,.38-.12*Math.max(0,Math.cos(cycle))).applyMatrix4(model.matrixWorld)
 reach(arm,target,new V(side*.72,-1,-.55).transformDirection(model.matrixWorld),climb*.94)
 }
 model.updateMatrixWorld(true)
}
if(balance>.001){
for(let [id,sign] of [[13,1],[21,-1]]){
let arm=bones[id],axis=new V(sign,-.1,.02).transformDirection(model.matrixWorld)
let aim=new V().setFromMatrixPosition(bones[id+1].matrixWorld).sub(v.setFromMatrixPosition(arm.matrixWorld)).normalize()
let parent=arm.parent.getWorldQuaternion(q)
delta.setFromUnitVectors(aim,axis).multiply(parent).premultiply(parent.invert())
arm.quaternion.premultiply(standing.identity().slerp(delta,balance))
}}
local(17,hood.position).lerp(local(18,v),.53);hood.position.z-=.024
local(0,belt.position);belt.position.y+=.01
local(11,anchor);anchor.add(new V(.112,.092,-.199))
if(scarf.mesh.visible)scarf.step(dt,anchor,run,lift,turn,time,heading)
}
return {groups,body,rig,change,update,scarf}
}
// Position based cloth. Structural, shear and bend constraints share a pinned upper edge.
function clothRibbon(T,map){
const cols=6,rows=17,dx=.029,dy=.046
let geo=new T.PlaneGeometry(dx*cols,dy*rows,cols,rows)
let mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.74}))
mesh.frustumCulled=false;mesh.receiveShadow=true
const cur=[],prev=[],links=[],temp=new T.Vector3(),vec=new T.Vector3()
for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
let n=cur.length
cur.push(new T.Vector3());prev.push(new T.Vector3())
for(let [i,j] of [[1,0],[0,1],[1,1],[-1,1],[0,2],[2,0]])if(y>=j&&x>=i&&x-i<=cols)
links.push([n,n-j*(cols+1)-i,Math.hypot(i*dx,j*dy)])
}
let fresh=true,lastRun=0,lastHeading=0
function step(dt,anchor,run,lift,turn,time,heading){
const inertia=(run-lastRun)*.038,spin=Math.sin(heading-lastHeading)
lastHeading=heading;lastRun=run
for(let i=0;i<cur.length;i++){
let x=i%(cols+1),y=Math.floor(i/(cols+1)),a=cur[i]
if(!y||fresh){
a.copy(anchor).add(temp.set((x-cols*.5)*dx,-y*dy,-y*.005));prev[i].copy(a)
}else{
temp.copy(a);a.addScaledVector(vec.subVectors(a,prev[i]),.965);prev[i].copy(temp)
a.y-=dt*dt*(9.81-lift*4)
a.z-=dt*dt*(run*15+lift*8+1.2*Math.sin(8*time-y*.39))+inertia
a.x+=dt*dt*(turn*8+Math.sin(time*6+y*.23))-.024*spin*y/rows
}}
fresh=false
for(let pass=0;pass<6;pass++){
for(let [i,j,d] of links){
let a=cur[i],b=cur[j];vec.subVectors(a,b);let k=1-d/Math.max(.00001,vec.length())
if(i>cols)a.addScaledVector(vec,j>cols?-.5*k:-k)
if(j>cols)b.addScaledVector(vec,.5*k)
}
for(let i=cols+1;i<cur.length;i++){
let a=cur[i];if(Math.abs(a.x)<.26)a.z=Math.min(a.z,anchor.z-.006-(i/cur.length)*.055);a.y=Math.min(a.y,anchor.y+.025)
}}
cur.forEach((p,i)=>geo.attributes.position.setXYZ(i,p.x,p.y,p.z))
geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()
}
return {mesh,step}
}
// Garment sections are authored in the skeleton's bind space. Each ring
// blends adjacent joints, keeping the folds attached through flexion.
function tailor(T,rig,model,cotton){
const trousers=[],uppers=[],boots=[],mats=new Map()
function fabric(key,tint,texture){
if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color:tint,map:texture,bumpMap:texture,bumpScale:.0025,roughness:.81,side:T.DoubleSide}))
return mats.get(key)
}
function loft(rows,material,folds=0){
let points=[],uv=[],ids=[],wt=[],index=[],N=40
rows.forEach(([y,x,z,w,d,a,b=a,t=0],r)=>{
for(let k=0;k<=N;k++){
let u=k/N,angle=u*Math.PI*2,pleat=1+folds*(.69*Math.cos(angle*9+y*3)+.31*Math.sin(angle*16-y*4))
points.push(x+w*Math.sin(angle)*pleat,y,z-d*Math.cos(angle)*pleat)
uv.push(u,1-r/(rows.length-1));ids.push(a,b,0,0);wt.push(1-t,t,0,0)
let j=r*(N+1)+k
if(k<N&&r)index.push(j-N-1,j-N,j,j-N,j+1,j)
}})
let g=new T.BufferGeometry()
for(let [name,array,n] of [['position',points,3],['uv',uv,2],['skinIndex',ids,4],['skinWeight',wt,4]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
g.setIndex(index);g.computeVertexNormals()
let m=new T.SkinnedMesh(g,material);m.bind(rig,new T.Matrix4());model.add(m);m.frustumCulled=false;m.receiveShadow=true
return m
}
let dark=fabric('denim',0xadafc6,cotton[2]),white=fabric('ivory',0xffeed4,cotton[3]),leather=fabric('leather',0x47271e,null),sole=fabric('sole',0x19161b,null)
for(let side of [1,-1]){
let a=side>0?1:5,b=a+1,c=a+2
const point=i=>new T.Vector3().setFromMatrixPosition(rig.boneInverses[i].clone().invert())
let hip=point(a),knee=point(b),foot=point(c)
for(let loose of [false,true]){
let shape=[[.891,.084,.095],[.859,.098,.111],[.79,.11,.127],[.72,.111,.124],[.645,.109,.124],[.57,.094,.103],[.535,.099,.099],[.49,.085,.092],[.464,.087,.094],[.39,.085,.091],[.31,.076,.081],[.208,.067,.073],[.175,.07,.074],[.152,.065,.071],[.13,.067,.073]]
let rows=shape.map(([y,w,d])=>{
let p=y>knee.y?hip.clone().lerp(knee,T.MathUtils.clamp((hip.y-y)/(hip.y-knee.y),0,1)):knee.clone().lerp(foot,(knee.y-y)/(knee.y-foot.y))
let extra=loose?.035*Math.sin(Math.PI*T.MathUtils.clamp((y-.19)/.67,0,1)):0
let bend=T.MathUtils.smoothstep(y,.415,.6)
return [y,p.x,p.z,w+extra*.61,d+extra,b,a,bend]})
let item=loft(rows,loose?white:dark,loose?.093:.023)
trousers.push({item,loose})
}
let x=foot.x,z=foot.z
let shoe=loft([[.147,x,z,.051,.059,c],[.125,x,z,.059,.072,c],[.101,x,z+.016,.062,.088,c],[.079,x,z+.04,.067,.114,c],[.064,x,z+.061,.071,.136,c],[.052,x,z+.065,.072,.142,c],[.026,x,z+.065,.072,.142,c]],leather)
boots.push(shoe)
loft([[.034,x,z+.065,.073,.143,c],[.014,x,z+.065,.073,.142,c],[.012,x,z+.065,.002,.002,c]],sole)
}
let kurta=fabric('kurta',0xffefd5,cotton[0])
for(let side of [1,-1]){
let a=side>0?1:5
let panel=new T.PlaneGeometry(.44,.39,24,12),p=panel.attributes.position,ids=[],wt=[]
for(let k=0;k<p.count;k++){
let x=p.getX(k),u=x/.22,t=.5-p.getY(k)/.39
let z=.204*Math.sqrt(1-u*u)+.01*Math.sin(u*15+t*3)
p.setXYZ(k,x*(.925+.34*t),1.001-.39*t+.033*t*Math.abs(u),side*(z+.029*t)-.015)
let l=x>0?1:5,w=t*t*(.34+.48*Math.abs(u))
ids.push(0,l,0,0);wt.push(1-w,w,0,0)}
panel.setAttribute('skinIndex',new T.Float32BufferAttribute(ids,4));panel.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
panel.computeVertexNormals()
let m=new T.SkinnedMesh(panel,kurta);m.bind(rig,new T.Matrix4());model.add(m);m.frustumCulled=false;m.receiveShadow=true;uppers.push(m)
}
const collar=loft([[1.488,0,-.015,.091,.092,16],[1.465,0,-.015,.098,.096,16],[1.446,0,-.015,.127,.106,11]],kurta)
return i=>{
for(let {item,loose} of trousers){item.visible=loose===(i===0);item.material=i<2?white:dark}
for(let item of uppers)item.visible=i===0||i===1||i===3
kurta.color.setHex([0xffefd5,0x228385,0xbc4222,0x26222d,0xededec][i])
collar.visible=false
leather.color.setHex(i<2?0x503021:0x201e24)
}
}

