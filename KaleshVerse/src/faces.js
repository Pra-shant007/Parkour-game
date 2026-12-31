import {creatorPhotos,creatorFit} from './creator-data'
// Coordinates in metres, eye line at zero. The fitted face and the nape
// share a continuous boundary. Interpolate normals across the jaw and temples.
export function creatorHeads(T,parent,textures){
 const {fits,tris,loops,mirror}=creatorFit, V=T.Vector3
 const files=['carry.jpg','TechnoGamerz_front.webp','GamerFleet_front.avif','Mythpat_front.jpg']
 return fits.map((data,id)=>{
 const head=new T.Group();parent.add(head)
 const skin=new T.MeshStandardMaterial({color:[0x995f42,0xb67550,0xb47451,0xc88763][id],roughness:.77})
 const tex=textures[files[id]]
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const face=new T.MeshStandardMaterial({map:tex,roughness:.76,side:T.DoubleSide})
 function part(g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);head.add(o);o.receiveShadow=true;return o}
 function oval(m,x,y,z,a,b,c){let o=part(new T.SphereGeometry(1,24,16),m,x,y,z);o.scale.set(a,b,c);return o}
 const pos=[],uv=[],fade=[],idx=tris.flat(),rim=loops[0]
 const width=[.0109,.0108,.0107,.0104][id]
 const smooth=T.MathUtils.smoothstep
 function vertex(x,y,z,u,v,f){pos.push(new V(x,y,z));uv.push(u,v);fade.push(f)}
 data.forEach(([x,y,z,u,v],i)=>{
   if(id===2){
     const edge=smooth(-y,3,8)*smooth(Math.abs(x),1.8,5)
     u+=(.5-u)*.30*edge
     v+=.044*edge
   }
   if(id===1&&x<0){u=data[mirror[i]][3];v=data[mirror[i]][4]}
   vertex(x*width,(y-2.4)*.01055,z*(id===2?.0094:.01035)+.034,u,v,
     Math.max(rim.includes(i)?1:0,smooth(Math.abs(x),id===2?4.4:5.5,7.26),smooth(y,6.8,8.4),(id===2?.97:.64)*smooth(-y,id===2?7.9:8.65,9.5)))
 })
 // Extend the face oval around the cranium, with a recessed underside at the chin.
 let last=rim
 for(let j=1;j<=14;j++){
   let t=j/14,a=t*Math.PI/2,ring=[]
   for(let k of rim){
     let p=pos[k],top=smooth(p.y,-.035,.052)
     ring.push(pos.length)
     vertex(p.x*Math.cos(a),p.y*Math.cos(a)+.008*t+(.037*top+.008)*Math.sin(2*a),
       p.z*(1-t)-.103*Math.sin(a)+.028*(1-top)*Math.sin(a*2),uv[k*2],uv[k*2+1],Math.min(1,Math.max(fade[k],.59)+t*6))
   }
   ring.forEach((k,i)=>{let n=(i+1)%ring.length;idx.push(last[n],last[i],k,k,ring[n],last[n])})
   last=ring
 }
 // Split and relax edges once for rounded silhouettes while preserving UV landmarks.
 const cache=new Map(),out=[]
 function mid(a,b){
   let key=Math.min(a,b)*10000+Math.max(a,b)
   if(cache.has(key))return cache.get(key)
   const i=pos.length;cache.set(key,i)
   pos.push(pos[a].clone().lerp(pos[b],.5));fade.push((fade[a]+fade[b])*.5)
   uv.push((uv[2*a]+uv[2*b])*.5,(uv[2*a+1]+uv[2*b+1])*.5);return i
 }
 for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2],d=mid(a,b),e=mid(b,c),f=mid(c,a)
   out.push(a,d,f,d,b,e,f,e,c,d,e,f)
 }
 const near=pos.map(()=>new Set())
 out.forEach((k,i)=>near[k].add(out[i%3===2?i-2:i+1]))
 const xyz=pos.flatMap((p,i)=>{
   let avg=new V();near[i].forEach(j=>avg.add(pos[j]))
   return p.clone().lerp(avg.divideScalar(near[i].size||1),i<468?.16:.36).toArray()
 })
 const attr=(g,n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k))
 const g=new T.BufferGeometry();attr(g,'position',xyz,3);attr(g,'uv',uv,2);attr(g,'fade',fade,1)
 g.setIndex(out);g.computeVertexNormals()
 facialRig(T,g,id,mirror,cache)
 head.userData.expression={value:new T.Vector2()}
 head.userData.sheen={value:0}
 face.onBeforeCompile=shader=>{
   shader.uniforms.sheenAmount=head.userData.sheen
   shader.uniforms.tone={value:skin.color}
   shader.uniforms.pose=head.userData.expression
   shader.vertexShader='attribute float fade; attribute vec2 features; varying vec2 region; varying float vFade; varying vec3 restFace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade=fade;region=features;restFace=position;')
   shader.fragmentShader='uniform float sheenAmount;uniform vec3 tone; uniform vec2 pose; varying vec2 region; varying float vFade; varying vec3 restFace;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
#include <map_fragment>
float pore=fract(sin(dot(floor(restFace*1900.),vec3(33.31,17.37,59.11)))*4387.);
vec3 skinBase=mix(pow(diffuseColor.rgb,vec3(.904)),tone,.12+.88*vFade);
float blush=exp(-pow(abs(abs(restFace.x)-.045)*64.,2.)-pow(abs(restFace.y+.019)*67.,2.));
skinBase*=vec3(1.+.075*blush,1.-.038*blush,1.-.021*blush)*(.973+.054*pore);
skinBase=mix(skinBase,tone*.79,pose.x*smoothstep(.28,.81,region.x));
skinBase*=1.-.56*pose.x*smoothstep(.83,1.,region.x);
skinBase=mix(skinBase,vec3(.039,.007,.008),max(0.,pose.y)*smoothstep(.26,.78,region.y));
float cheekRim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
diffuseColor.rgb=skinBase*(1.+vec3(.18,.044,.02)*cheekRim);
`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(.65+.12*pore-.12*region.x-sheenAmount*(.19+.18*smoothstep(.71,1.,pore)),.26,.84);')
 }
 head.userData.face=part(g,face)
 const neck=new T.CylinderGeometry(.049,.065,.134,32,10)
 const np=neck.attributes.position
 for(let i=0;i<np.count;i++){
   const y=np.getY(i)
   np.setXYZ(i,np.getX(i)*(1-.09*Math.cos(y*33)),y,np.getZ(i)+y*.105)
 }
 neck.computeVertexNormals()
 part(neck,skin,0,-.098,-.004)
 for(let s of [-1,1]){
   oval(skin,s*.081,-.022,.003,.013,.029,.016).rotation.z=-s*.16
   oval(new T.MeshStandardMaterial({color:skin.color.clone().multiplyScalar(.48)}),s*.091,-.02,.008,.004,.017,.009)
 }
 hairStyle(T,id,part,attr)
 if(id===0){
  const gold=new T.MeshStandardMaterial({color:0xb69360,metalness:.65,roughness:.32})
  for(let s of [-1,1]){
   const path=[new V(s*.069,.002,.077),new V(s*.079,.005,.054),new V(s*.086,.004,.006),new V(s*.085,-.007,-.009)]
   part(new T.TubeGeometry(new T.CatmullRomCurve3(path),16,.00145,6),gold)
  }
 }
 if(id===1){
 const metal=new T.MeshStandardMaterial({color:0x242125}),rim=new T.MeshStandardMaterial({color:0xb92217})
 part(new T.TorusGeometry(.114,.009,10,36,Math.PI),metal,0,.018,-.004)
 for(let sign of [-1,1]){
 oval(metal,sign*.101,-.013,0,.027,.054,.048)
 oval(rim,sign*.122,-.013,0,.01,.046,.039)
 oval(metal,sign*.129,-.013,0,.009,.041,.035)
 }}
 return head
 })
}

// A fitted scalp and swept, tapered locks batched into one draw per haircut.
function hairStyle(T,id,part,attr){
 let seed=312+id,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {sin,cos,PI}=Math,V=T.Vector3,xyz=[],idx=[],rgb=[]
 function add(p,c){xyz.push(...p.toArray());rgb.push(c*.93,c*.78,c*.73)}
 function quad(a,b,c,d){idx.push(a,b,c,c,d,a)}
 function scalp(a,t){
   const front=Math.max(0,cos(a)),back=Math.max(0,-cos(a))
   const base=-.004+[.064,.065,.058,.046][id]*Math.min(1,front*1.29)**1.42-.051*back+.003*sin(8*a+id)*front
   const phi=Math.asin((base-.014)/.112)
   const p=phi+t*(PI*.5-phi)
   return new V(.083*sin(a)*cos(p)*(1-.11*back*(1-t)),.014+.112*sin(p),-.005+(.108-.017*back*(1-t))*cos(a)*cos(p))
 }
 for(let i=0;i<=96;i++)for(let j=0;j<=24;j++){
   let k=xyz.length/3
   add(scalp(i*PI/48,j/24),.009+rand()*.005)
   if(i&&j)quad(k-26,k-25,k,k-1)
 }
 function lock(curve,r,c){
   let path=new T.CatmullRomCurve3(curve),up=new V(0,1,0)
   for(let j=0;j<=12;j++){
     let t=j/12,p=path.getPoint(t),dir=path.getTangent(t)
     let side=new V().crossVectors(dir,up).normalize()
     up.crossVectors(side,dir).normalize()
     let w=r*(.06+.94*Math.pow(sin(t*PI),.64))
     for(let n=0;n<5;n++){
       let a=n*PI*.4,k=xyz.length/3
       add(p.clone().addScaledVector(side,w*cos(a)).addScaledVector(up,w*.57*sin(a)),c)
       if(j){let prev=n===0?k+4:k-1;quad(prev-5,k-5,k,prev)}
     }
   }
 }
 const sign=[1,-1,-1,-1][id]
 for(let j=0;j<425;j++){
   let u=rand()*2-1,x=u*.080,z=Math.sqrt(1-u*u),f=rand(),lift=[.018,.036,.027,.013][id]*z
   let y=[.061,.061,.045,.030][id]+.011*z-.025*u*u+rand()*.009+.009*sin(5*u+id),depth=.086*z-.043*f
   if(id===3)y-=.012*f
   let off=sign*(.014+.023*f+.011*rand())
   lock([new V(x*.77,y-.004,depth-.028),new V(x*.93,y+.002,depth+.005+rand()*.009),
     new V(x*.75+off*.87,.078+lift+.018*f-.042*u*u+.009*sin(6*u+id),depth-.007),
     new V(x*.64+off,.108+lift*.51-.026*u*u+.01*rand(),.007-.038*f),
     new V(x*.58,.064,-.064)],.00034+rand()**1.6*.0041,.004+rand()**3*.022)
 }
 for(let j=0;j<220;j++){
   let a=rand()*PI*2
   let curve=[0,.15,.35,.54,.73].map(t=>{
     let p=scalp(a+.38*sign*t+.023*sin(7*t+a),t)
     return p.multiplyScalar(1.012+rand()*.025)
   })
   lock(curve,.0007+rand()*.0027,.006+rand()*.012)
 }
 for(let i=0;i<100;i++){
   let a=rand()*PI*2
   let curve=[.04,.24,.45,.65,.83].map(t=>scalp(a+sign*t*.39,t).multiplyScalar(1.023+.035*rand()))
   lock(curve,.00042+rand()*.00048,.01+rand()*.021)
 }
 const g=new T.BufferGeometry();attr(g,'position',xyz,3);attr(g,'color',rgb,3)
 g.setIndex(idx);g.computeVertexNormals()
 part(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.49,side:T.DoubleSide})).userData.windHair=true
}

// Relative morph targets are generated once in face-local space. Both sides
// of each lid converge on the same crease, even for asymmetric portraits.
function facialRig(T,g,id,mirror,cache){
 const p=g.attributes.position,n=p.count
 const targets=Array.from({length:6},()=>new Float32Array(n*3))
 const [blink,jaw,round,brow,smile,squint]=targets
 const smooth=T.MathUtils.smoothstep
 const lidTop=[246,161,160,159,158,157,173],lidBottom=[7,163,144,145,153,154,155]
 const mouthTop=[191,80,81,82,13,312,311,310,415],mouthBottom=[95,88,178,87,14,317,402,318,324]
 const mask=new Float32Array(n*2)
 function pair(a,b,eye,strength){
   const h=p.getY(a)-p.getY(b)
   if(eye){
     blink[a*3+1]=-h*.77;blink[b*3+1]=h*.23
     blink[a*3+2]=.0015;blink[b*3+2]=.0015
     mask[a*2]=mask[b*2]=1
   }else{
     jaw[a*3+1]=.0018*strength;jaw[b*3+1]=-.010*strength
     mask[a*2+1]=.25;mask[b*2+1]=1
   }
 }
 const mouthY=(p.getY(13)+p.getY(14))*.5
 for(let i=0;i<468;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const cheek=1-smooth(Math.abs(x),.021,.068)
   const lips=(1-smooth(Math.abs(y-mouthY),.01,.036))*cheek
   const front=smooth(z,.013,.059)
   const corner=Math.exp(-(((Math.abs(x)-.031)/.017)**2)-(((y-mouthY-.006)/.018)**2))*front
   smile[3*i]=Math.sign(x)*corner*.005
   smile[3*i+1]=corner*(x>0?.0055:.004)
   const cheekLift=Math.exp(-(((Math.abs(x)-.033)/.018)**2)-(((y+.009)/.009)**2))*front
   squint[3*i+1]=cheekLift*.0028
   squint[3*i+2]=cheekLift*.0012
   jaw[3*i+1]=-.008*front*smooth(mouthY-y,-.002,.015)*(.45+.55*cheek)
   jaw[3*i+2]=-.003*front*smooth(mouthY-y,.009,.045)
   round[3*i]=-x*.28*lips;round[3*i+2]=.005*lips
   brow[3*i+1]=front*.005*Math.exp(-(((y-.023)/.011)**2)-(((Math.abs(x)-.032)/.022)**2))
   if(Math.abs(x)>.012&&Math.abs(x)<.05&&y>0&&y<.014)blink[3*i+1]=-.002
 }
 lidTop.forEach((a,i)=>{let b=lidBottom[i];pair(a,b,true);pair(mirror[a],mirror[b],true)})
 mouthTop.forEach((a,i)=>pair(a,mouthBottom[i],false,1-((i-4)/5)**2))
 for(let [code,i] of cache){
   const a=Math.floor(code/10000),b=code%10000
   for(let arr of targets)for(let j=0;j<3;j++)arr[3*i+j]=(arr[3*a+j]+arr[3*b+j])*.5
   for(let j=0;j<2;j++)mask[2*i+j]=(mask[2*a+j]+mask[2*b+j])*.5
 }
 g.setAttribute('features',new T.BufferAttribute(mask,2))
 g.morphTargetsRelative=true
 g.morphAttributes.position=targets.map(a=>new T.BufferAttribute(a,3))
}
export function animateFace(head,id,time,dt,speech,effort=0){
 const w=head.userData.face.morphTargetInfluences
 const cycle=3.46+.23*id,phase=(time+.79*id+cycle)%cycle
 const pulse=t=>{
   const v=Math.max(0,1-Math.abs(t-.083)/(t<.083?.083:.133))
   return v*v*(3-2*v)
 }
 const drift=.42*Math.sin(Math.floor((time+.79*id)/cycle)*2.38)
 w[0]=Math.max(pulse(phase-1.1-drift),id%2?pulse(phase-1.39-drift)*.78:0)
 const [open,round,raise,spread=0]=speech||[0,0,0]
 const speed=1-Math.exp(-dt*22)
 w[1]+=(Math.max(id===1?-.08:-.56,open)+.09*effort-w[1])*speed
 w[2]+=(round-w[2])*speed
 w[3]+=(raise+.11*Math.sin(time*1.83+id)-.26*effort-w[3])*speed
 const calm=1-Math.exp(-dt*10)
 w[4]+=(spread+.08*Math.sin(time*1.47+id)-round*.2-w[4])*calm
 w[5]+=(Math.min(.75,.46*effort+.39*spread+.13*raise)-w[5])*calm
 head.rotation.x+=(.022*raise+.024*open-.012*Math.sin(time*1.6+id)-head.rotation.x)*calm
 head.rotation.z+=(.025*raise*Math.sin(time*2.27+id)-head.rotation.z)*calm
 head.userData.expression.value.set(w[0],w[1])
}
