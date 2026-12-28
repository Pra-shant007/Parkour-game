const ui=id=>document.getElementById(id)
engine.then(play).catch(e=>ui('error').textContent='3D startup failed: '+e.message)
function play(T){
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.05,215),renderer=new T.WebGLRenderer({antialias:true}),V=T.Vector3
document.body.append(renderer.domElement)
onresize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,ui('quality').textContent?.startsWith('Lite') ? .82 : 1.25));renderer.setSize(innerWidth,innerHeight)}
onresize()
scene.background=new T.Color(0xbcd2dc);scene.fog=new T.FogExp2(0xf7dec4,.017)
scene.add(new T.HemisphereLight(0xd9eaff,0xffd6b0,1.22))
let sun=new T.DirectionalLight(0xffe3bc,3.05);sun.position.set(-52,110,73);scene.add(sun)
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:1,far:240})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;sun.shadow.bias=-.0002
scene.add(sun.target)
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03
const sky=new T.Mesh(new T.SphereGeometry(175,40,24),new T.ShaderMaterial({
side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 d;
void main(){
vec3 n=normalize(d);
float glow=max(0.,dot(n,normalize(vec3(-52.,110.,73.))));
vec3 col=mix(vec3(1.,.768,.56),vec3(.19,.46,.84),smoothstep(-.06,.75,n.y));
gl_FragColor=vec4(col+vec3(1.,.75,.44)*(pow(glow,15.)*.68+pow(glow,600.)*3.),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}))
scene.add(sky)
function surface(road=false){
let c=document.createElement('canvas');c.width=c.height=512
let pen=c.getContext('2d'),state=17,random=()=> (state=state*16807%2147483647)/2147483647
pen.fillStyle='#f4eee6';pen.fillRect(0,0,512,512)
for(let j=0;j<35000;j++){
let k=j<450?45:j<2200?9:1.8
pen.fillStyle='rgba(61,40,20,'+(j<450?.022:j<2200?.06:random()*.25)+')'
pen.fillRect(random()*512,random()*512,random()*k+1,random()*k+1)}
if(!road)for(let j=0;j<160;j++){pen.fillStyle='#47271e0a';pen.fillRect(random()*512,0,random()*7,random()*180)}
let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
if(road)t.repeat.set(28,28)
return t}

const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,9),tube=new T.CylinderGeometry(.5,.5,1,10),mat=new T.MeshLambertMaterial({map:surface()}),dummy=new T.Object3D(),color=new T.Color()
let seed=81
const rnd=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)],sin=Math.sin,cos=Math.cos,clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const dark=0x302638,cream=0xffe2a4,red=0xdb3723,gold=0xffb421,green=0x098473,cloth=[red,green,0x663793,0xfb8b23,0x334b91,0xfde3ae,0xd52c69]
let batches=new Map(),dynamic=false,actorDX=0,actorDZ=0
function part(x,y,z,w,h,d,f,geo=cube,ry=0,rz=0,rx=0){
dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
if(dynamic){let people=pool.get(geo);let i=people.count++;people.setMatrixAt(i,dummy.matrix);people.userData.velocity?.setXY(i,actorDX,actorDZ);people.setColorAt(i,color.setHex(f));return}
if(!batches.has(geo))batches.set(geo,[])
batches.get(geo).push([dummy.matrix.clone(),f])
}
function beam(a,b,r,f){
let v=b.clone().sub(a),m=a.clone().lerp(b,.5)
dummy.position.copy(m);dummy.scale.set(r,v.length(),r);dummy.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());dummy.updateMatrix()
batches.get(cube).push([dummy.matrix.clone(),f])
}
// Direct file launches use embedded atlas data, avoiding cross-origin image loads.
function tile(sheet,index,low=0,high=1){
if(typeof atlases==='undefined')return new T.Texture()
let tex=new T.TextureLoader().load(atlases[sheet])
tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
tex.repeat.set(.494,.494*(high-low))
tex.offset.set(index%2*.5+.003,index<2?.503+.494*low:.003+.494*low)
return tex
}
const facade=[]
for(let i=0;i<4;i++){
let pair=[]
for(let [lo,hi] of [[0,.38],[.38,1],[.38,.69]]){
let map=tile(0,i,lo,hi)
let m=new T.MeshStandardMaterial({map,roughness:.91,bumpMap:map,bumpScale:.045})
batches.set(m,[]);pair.push(m)
}
facade.push(pair)
}
const cotton=[0,1,2,3].map(i=>tile(1,i))
let blocks=[],wires=[],tokens=[]
const paving=[0,2].map(idx=>{
let map=tile(3,idx);map.repeat.x=.994
let m=new T.MeshStandardMaterial({map,roughness:.93,bumpMap:map,bumpScale:.034})
batches.set(m,[]);return m
})
for(let x=-84;x<=84;x+=7)for(let z=-84;z<=84;z+=3.5)
part(x,-.088,z,7,.16,3.5,0xffffff,paving[0])
for(let j=-4;j<=3;j++){
let v=j*18+9
for(let k=-80;k<=80;k+=4){
part(k,0,v,1.85,.02,.12,cream);part(v,0,k,.12,.02,1.85,cream)
}}
const poles=[],links=[]
const route={'0,0':[6,6,6],'-1,0':[6,6,6],'-1,-1':[7,5,5],'0,-1':[6,5,4],'1,-1':[14,6,6],'1,-2':[13,5,6],'2,-2':[21,6,5],'2,-1':[9,5,4]}
const plazas=['-2,-2','2,1','-1,2','3,-3']
for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
let x=i*18,z=j*18,h=6+2*Math.floor(rnd()*4),f=pick([0xc37551,0xd69255,0xa55140,0x488c89,0xc47368,0xe2b073,0xb55e42])
if(plazas.includes(i+','+j)){
for(let k=0;k<3;k++){
let X=x-4+k*4,H=2.6+k*1.35
part(X,H/2,z,3.7,H,7,k%2?0x854530:0xa36c45)
part(X,H,z,3.8,.13,7.1,cream)
blocks.push({x:X,z,h:H,rx:1.85,rz:3.5,stall:true,box:new T.Box3(new V(X-1.85,0,z-3.5),new V(X+1.85,H,z+3.5))})
}
continue}
let [high,rx,rz]=route[i+','+j]||[pick([5,6,7,8,9,11,12,15,17,19]),pick([4,4.8,5.6,6]),pick([4,5,6])]
h=high
let b={x,z,h,rx,rz,box:new T.Box3(new V(x-rx,0,z-rz),new V(x+rx,h,z+rz))};blocks.push(b)
let before=new Map([...batches].map(([g,l])=>[g,l.length]))
part(x,h/2,z,12,h,12,f)
for(let u of [-3,3])for(let v of [-4,-1,2,5])
part(x+u,h-.008,z+v-.5,6,.028,3,0xffffff,paving[1])
if(i%3===0&&j%3===0){
part(x+3,h+1.5,z-3,.08,3,.08,dark)
part(x+3.75,h+2.56,z-3,1.47,.84,.05,green)
part(x+3.75,h+2.7,z-3,1.47,.56,.06,0xffffff)
part(x+3.75,h+2.84,z-3,1.47,.28,.07,0xff8116)
part(x+3.75,h+2.56,z-3,.21,.21,.09,0x243383,ball)
}part(x,h-.18,z,12.22,.3,12.22,cream)
part(x,.06,z,13.5,.12,13.5,0xb79c87)
for(let q=0;q<4;q++){
let a=q*Math.PI/2,S=sin(a),C=cos(a)
function wall(u,y,v,w,H,d,col,geo=cube){part(x+C*u+S*v,y,z-S*u+C*v,w,H,d,col,geo,a)}
// Keep the original map seed independent of the facade design.
for(let k=0;k<14+4*Math.ceil((h-5.05)/2.35);k++)rnd()
let type=(i*7+j*13+q*3+100)%4,shop=(type+Math.abs(j+q))%4
let base=3.58,stone=[0xdcc3a2,0x60958b,0xb97154,0xa67458][type]
wall(0,base/2,6.014,12,base,.02,0xffffff,facade[shop][0])
let floors=Math.max(1,Math.round((h-base)/3.25)),rise=(h-base)/floors
for(let floor=0;floor<floors;floor++){
wall(0,base+(floor+.5)*rise,6.014,12,rise,.02,0xffffff,facade[type][2])
if(floor)wall(0,base+floor*rise,6.095,12,.1,.21,stone)
}
wall(0,base,6.16,12,.13,.36,stone)
for(let v of [-5.86,5.86]){
wall(v,h/2,6.12,.113,h,.113,0x67594b,tube)
for(let k=1;k<h;k+=2)wall(v,k,6.12,.168,.059,.17,0x403939,tube)
}
if(type===0||type===2){
for(let y of Array.from({length:floors},(_,level)=>base+level*rise)){
wall(0,y,6.35,11.6,.14,.77,stone)
wall(0,y+.69,6.71,11.64,.05,.066,0x48342a)
for(let k=-24;k<=24;k++){
wall(k*.24,y+.35,6.71,.038,.65,.038,0x503932)
if(k%6===0)wall(k*.24,y-.16,6.27,.19,.29,.47,stone)}
}
}else{
for(let u of [-3.05,3.05]){
wall(u,base+.48,6.26,.96,.59,.47,0xa69e8e)
for(let k=0;k<7;k++)wall(u,base+.3+k*.057,6.51,.8,.024,.03,0x514e48)
}
}
for(let u of [-2.83,2.83]){
let shade=[0x803122,0x736846,0x85442e,0x405851][shop]
if(u>0||type!==3){
part(x+C*u+S*6.48,2.39,z-S*u+C*6.48,5.39,.045,1.06,shade,cube,a,0,.205)
wall(u,2.2,6.98,5.4,.186,.037,shade)
wall(u,2.145,7.008,5.4,.025,.026,0xd4af74)
for(let n of [-2,0,2])wall(u+n,2.23,6.38,.11,.16,.11,0xffcd77,ball)
}
if(shop===1||shop===3)for(let k=-2;k<=2;k++){
let Y=.56+.08*cos(k+q)
wall(u+k,Y/2,6.35,.72,Y,.72,0xa78258,tube)
wall(u+k,Y,6.35,.69,.34,.69,[0xb53c16,0xc9871a,0xa3833d,0x93863c,0x893725][k+2],ball)
}
}
}
const variant=(i*19+j*31+407)%7
if(rnd()<.63){
const r=1.6+variant*.115,tank=variant%3?0x242431:0x9aabac
part(x-4,h+.13,z-4,r+.25,.26,r+.25,0x8b7e71)
part(x-4,h+1.14,z-4,r,1.78,r,tank,tube)
for(let y of [.38,.48,1,1.55,1.85])part(x-4,h+y,z-4,r+.052,.06,r+.052,0x484751,tube)
part(x-4,h+2,z-4,r,.31,r,tank,ball)
part(x-4,h+2.16,z-4,.76,.13,.76,tank,tube)
part(x-2.52,h+1,z-4,.08,2,.08,0x797e75,tube)
beam(new V(x-2.52,h+1.96,z-4),new V(x-4,h+1.96,z-4),.08,0x797e75)
}
if(variant<3){
for(let k of [-1,1])part(x+4,h+1.18,z+3.3+k*2,.065,2.36,.065,0x55453d)
beam(new V(x+4,h+2.26,z+1.3),new V(x+4,h+2.26,z+5.3),.024,dark)
for(let k=0;k<4;k++){
let len=.89+.31*sin(i+j+k)
part(x+4,h+2.24-len/2,z+1.9+k*.91,.027,len,.74,cloth[(variant+k*2)%7])
}
}else if(variant<6){
for(let k=0;k<variant-1;k++){
let X=x+3.55+.44*sin(i+k),Z=z+2.24+k*.91
part(X,h+.215,Z,.55,.43,.55,0x9e4b31,tube)
part(X,h+.41,Z,.596,.09,.596,0x783825,tube)
for(let n=0;n<9;n++){
let a=n*2.4+k,d=.12+.17*sin(n+i)
part(X+d*cos(a),h+.64+.21*cos(n*1.2),Z-d*sin(a),.18,.61,.086,[0x405c28,0x5c7932,0x748343][n%3],ball,a,.94*sin(n))}
}
}else{
part(x+4,h+.52,z+4,.081,1.04,.081,0x707172,tube)
part(x+4,h+1.16,z+4,1.43,.2,1.43,0xbeb9ae,ball,.4,.7)
beam(new V(x+4,h+1.1,z+4),new V(x+3.5,h+1.74,z+4),.045,dark)
}
if((i+j)%3===0)tokens.push({x,z,h})
const scale=new T.Matrix4().makeScale(rx/6,1,rz/6).setPosition(x*(1-rx/6),0,z*(1-rz/6))
for(let [g,list] of batches)for(let k=before.get(g)||0;k<list.length;k++)list[k][0].premultiply(scale)
}
for(let b of blocks.filter(o=>!o.stall))for(let axis of ['x','z']){
let other=axis==='x'?'z':'x',n=blocks.find(t=>!t.stall&&t[axis]===b[axis]+18&&t[other]===b[other])
if(!n)continue
let start=b[axis]+b['r'+axis],len=n[axis]-n['r'+axis]-start
let w={axis,other,start,len,c:b[other],a:b.h,b:n.h}
let first=axis==='x'&&b.x===-18&&b.z===0
let special=axis==='z'&&b.x===18&&b.z===-36
if(first||(!special&&!(b.x===-18&&b.z===-18)&&Math.abs(b.h-n.h)<=4&&rnd()<.43)){
let X=axis==='x'?start+len/2:b.x,Z=axis==='z'?start+len/2:b.z,H=Math.min(b.h,n.h),width=first?7.6:pick([1.45,2.6,5.8])
let rx=axis==='x'?len/2:width/2,rz=axis==='z'?len/2:width/2
let link={x:X,z:Z,h:H,rx,rz,link:true,box:new T.Box3(new V(X-rx,H-.55,Z-rz),new V(X+rx,H,Z+rz))}
if(b.x===0&&b.z===0&&axis==='x')continue
links.push(link)
part(X,H-.29,Z,rx*2,.56,rz*2,width>4?0xa26648:0x624332)
part(X,H-.055,Z,rx*2,.11,rz*2,cream)
for(let side of [-1,1])part(X+(axis==='z'?side*(rx-.07):0),H+.012,Z+(axis==='x'?side*(rz-.07):0),axis==='x'?len:.1,.03,axis==='z'?len:.1,0xef762d)
continue}
if(b.x===-18&&b.z===-18&&axis==='z')continue
if(!special&&(Math.abs(b.h-n.h)>6||rnd()>.24||b.z===-18&&b.x===0||b.z===-18&&b.x===18))continue
wires.push(w)
for(let end of [0,1])for(let k=0;k<4;k++){
let u=w.start+end*len+(end?1:-1)*(.12+k*.38),d=.85-k*.16
part(axis==='x'?u:w.c,(end?w.b:w.a)+.025,axis==='z'?u:w.c,axis==='x'?.21:d,.045,axis==='z'?.21:d,gold)
}
for(let j=0;j<=6;j++){
let pt=t=>new V().setComponent(axis==='x'?0:2,w.start+t*len).setComponent(axis==='x'?2:0,w.c+(j?2+j*.27:0)).setY(height(w,t)-(j?1.5+j*.3+.55*sin(t*Math.PI)*j*.3:0))
for(let k=0;k<8;k++)beam(pt(k/8),pt((k+1)/8),j?.045:.19,j?dark:0x542c23)
if(!j)for(let t of [.02,.17,.33,.5,.67,.83,.98]){let p=pt(t);part(p.x,p.y,p.z,.27,.24,.27,gold)}
if(j===2)for(let k=1;k<10;k++){let p=pt(k/10);part(p.x,p.y-.23,p.z,axis==='x'?.38:.04,.46,axis==='z'?.38:.04,pick(cloth))}
}}
function height(w,t){return w.a+(w.b-w.a)*t-.65*sin(Math.PI*t)}
for(let j=0;j<4;j++){
let a=j*Math.PI/2
for(let i=-8;i<=8;i++){
let x=sin(a)*94+cos(a)*i*11,z=cos(a)*94-sin(a)*i*11,h=9+rnd()*10
part(x,h/2,z,11,h,11,0xa45643)
if(Math.abs(i)<3){part(x,11,z,11,22,11,0xbe684b);part(x,22,z,10,13,10,cream,ball);part(x,29,z,.4,6,.4,gold)}
if(Math.abs(i)===3){part(x,17,z,4,34,4,0xbb5342,tube);for(let y of [20,26,32])part(x,y,z,5,.6,5,cream,tube);part(x,35,z,5,7,5,cream,ball)}
}}
for(let j=-4;j<4;j++)for(let axis of [0,1])for(let k=-4;k<4;k++){
let v=j*18+7.4,u=k*18
let X=axis?u:v,Z=axis?v:u
if(!links.some(l=>Math.abs(l.x-X)<l.rx+.25&&Math.abs(l.z-Z)<l.rz+.25)){
poles.push({x:X,z:Z,h:7})
part(X,3.5,Z,.22,7,.22,dark,tube)
for(let y of [.6,1.1,1.6,5.9,6.4,6.9])part(X,y,Z,.255,.18,.255,0xffad25,tube)
part(X,7,Z,.62,.1,.62,0x27c8bc,tube)
}
if((j*11+k*3+axis+96)%4!==0)continue
for(let i=0;i<5;i++){
function point(t){
let x=v+.23*i+.27*sin(6*t+i),y=6.8-i*.25-(1+i*.14)*sin(Math.PI*t),z=u+18*t
return new V(axis?z:x,y,axis?x:z)}
for(let l=0;l<8;l++)beam(point(l/8),point((l+1)/8),.042,dark)
}}
for(let [geo,all] of batches){
let tiles=new Map()
for(let entry of all){
let v=entry[0].elements,key=all.length<9000?0:Math.floor(v[12]/36)*20+Math.floor(v[14]/36)
if(!tiles.has(key))tiles.set(key,[])
tiles.get(key).push(entry)}
for(let list of tiles.values()){
let sign=geo.isMaterial,m=new T.InstancedMesh(sign?cube:geo,sign?geo:mat,list.length)
list.forEach(([matrix,f],i)=>{m.setMatrixAt(i,matrix);if(!sign)m.setColorAt(i,color.setHex(f))});m.castShadow=!sign;m.receiveShadow=true;scene.add(m)}}
batches.clear()
const oval=new T.SphereGeometry(.5,8,6)
const pool=new Map()
for(let geo of [cube,oval]){
let m=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),6500)
m.frustumCulled=false;m.receiveShadow=true;pool.set(geo,m);scene.add(m)}
dynamic=true
const shadow=new T.Mesh(new T.CircleGeometry(.46,20),new T.MeshBasicMaterial({color:0x1d1120,transparent:true,opacity:.29,depthWrite:false}))
shadow.rotation.x=-Math.PI/2;shadow.scale.set(.82,1.4,1);shadow.rotation.z=-.59;scene.add(shadow)
const actors=[]
for(let j=-4;j<4;j++)for(let axis of [0,1])for(let k=0;k<234;k++){
let car=k<10,d=k%2?1:-1
actors.push({axis,car,base:j*18+9+d*(car?1.13:1.57+rnd()*1.03),d,start:car?k*16+rnd()*4:rnd()*160,speed:car?5: .55+rnd(),f:pick(cloth),skin:pick([0x874226,0xb56639,0xcd8352]),hair:rnd()<.18?pick(cloth):dark})}
function street(){
for(let m of pool.values())m.count=0
for(let a of actors){
actorDX=a.axis?a.d*a.speed:0;actorDZ=a.axis?0:a.d*a.speed
let u=(a.start+time*a.d*a.speed+160000)%160-80,x=a.axis?u:a.base,z=a.axis?a.base:u
if((x-p.x)**2+(z-p.z)**2>35**2||(x-p.x)*sin(yaw)-(z-p.z)*cos(yaw)<-8)continue
if(p.y<2.7){
let dx=x-p.x,dz=z-p.z,behind=-dx*sin(yaw)+dz*cos(yaw)
if(behind>-.5&&behind<5.5&&Math.abs(dx*cos(yaw)+dz*sin(yaw))<(a.car?1.18:.69))continue
}
let put=(X,y,Z,w,h,d,c)=>part(x+(a.axis?Z:X),y,z+(a.axis?X:Z),a.axis?d:w,h,a.axis?w:d,c)
part(x+.09,.025,z-.08,a.car?1.55:.59,.01,a.car?2.7:.65,0x493f3c,oval,a.axis?Math.PI/2:0)
if(a.car){
put(0,.65,0,1.43,.69,2.55,green);put(0,1.32,0,1.32,.78,2.21,0x223039);put(0,1.76,0,1.5,.19,2.53,gold)
part(x,1.83,z,1.51,.34,2.52,gold,oval,a.axis?Math.PI/2:0)
for(let k of [-1,1]){
put(k*.659,1.34,.97*a.d,.072,.75,.08,gold)
put(k*.675,1.33,-.35*a.d,.067,.74,.076,gold)
put(k*.674,1.4,.94*a.d,.32,.05,.09,dark)
put(k*.811,1.41,.94*a.d,.075,.18,.167,dark)
put(k*.58,.81,-1.29*a.d,.12,.19,.04,red)}
put(0,.64,-1.29*a.d,.48,.18,.037,gold)
put(0,.98,1.27*a.d,1.33,.042,.05,cream)
put(0,1.38,-a.d*1.08,1.4,.7,.18,gold)
for(let i of [-1,1]){part(x+(a.axis?-.8*a.d:.69*i),.294,z+(a.axis?.69*i:-.8*a.d),.29,.61,.61,0x1e1d20,oval,a.axis?Math.PI/2:0);put(.45*i,.78,a.d*1.29,.28,.19,.06,cream)}
put(0,.3,.97*a.d,.35,.56,.56,dark)
}else{
let female=a.start%2<1,H=.93+(a.start%1)*.126
let frame=Math.floor(((time*a.speed*.83+a.start)%1)*20)
let geo=humans.groups[+female][frame]
part(x,0,z,H,H,H,a.f,geo,(a.axis?Math.PI/2:0)+(a.d<0?Math.PI:0))
}}
for(let m of pool.values())if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
}
const hero=new T.Group();scene.add(hero)
let spring=0,turnLean=0,style=0,runBlend=0,lift=0,balance=0,pose=0,land=0,heading=0
let mantle=new V()
const humans=humanCast(T,cast,cotton,pool,scene)
hero.add(humans.body)
function outfit(i){
style=i;humans.change(i)
ui('dress').textContent=['Dhoti kurta','Kurta pajama','Shirt & pants','Shadow hood','Coat & suit'][i]+'   › C'
}
function animate(dt,move,speed){
let ease=1-Math.exp(-dt*13)
runBlend+=((ground?move.length():0)-runBlend)*ease
lift+=((!ground&&!climb&&!pole?1:0)-lift)*ease
balance+=((wire?1:0)-balance)*ease
pose+=(((climb||(pole&&p.y<7))?1:0)-pose)*ease
// Compress after contact, then release like a damped spring.
spring+=(-250*land-24*spring)*dt
land=Math.max(0,land+spring*dt)

let delta=Math.atan2(sin(hero.rotation.y-heading),cos(hero.rotation.y-heading))
turnLean+=(clamp(delta,-.7,.7)-turnLean)*ease
heading+=Math.atan2(sin(hero.rotation.y-heading),cos(hero.rotation.y-heading))*ease
hero.rotation.y=heading
mantle.multiplyScalar(Math.exp(-dt*10));hero.position.copy(p).add(mantle)
if(ground||climb||pole){airTrick='';spin=0}
if(airTrick)spin=Math.min(1,spin+dt/.53)
let angle=(spin-Math.sin(spin*Math.PI*2)*.77/(Math.PI*2))*2*Math.PI
let twist=airTrick==='Corkscrew'
humans.body.rotation.set(airTrick==='Front flip'?angle:-angle,Math.PI+(twist?angle:0),twist?.46*Math.sin(spin*Math.PI):0,'YXZ')
humans.body.position.set(0,-.92,0).applyQuaternion(humans.body.quaternion);humans.body.position.y+=.92
humans.update(dt,{pole:!!pole,spin,trick:airTrick,vault:Math.min(1,mantle.length()*.8),phase,run:runBlend,lift,climb:pose,balance,land,vy,time,speed,turn:turnLean,heading})
}
outfit(0)
for(let t of tokens){
let mesh=new T.Mesh(new T.OctahedronGeometry(.64),new T.MeshBasicMaterial({color:gold}));scene.add(mesh);mesh.position.set(t.x,t.h+1.3,t.z);t.mesh=mesh
}
// Two launch strips face across the market gap.
for(let [x,z,h] of [[-18,-4.6,6],[-18,-14.3,7]]){
for(let k=0;k<3;k++)for(let side of [-1,1]){
let marker=new T.Mesh(new T.BoxGeometry(.84,.036,.14),new T.MeshBasicMaterial({color:0xff9737}))
marker.rotation.y=-side*.52;marker.position.set(x+side*.35,h+.04,z+.46*k);scene.add(marker)
}}
const surfaces=blocks.concat(links)
const p=new V(9,0,5),keys=new Set(),save=p.clone()
let time=0,yaw=0,pitch=.32,vy=0,ground=true,extra=true,wire=null,climb=null,jump=false,paused=false,phase=0,count=0,notice=0,grace=.1
let hp=100,pole=null,stage=0,airTrick='',spin=0,scoreXP=0,toast='',goalTimer=0,lastRoof=null,launch=null,escaped=0
const jobs=[
['01   Pole launch','Hold E on the striped pole',7.4,0,7],
['02   Haveli crossing','Cross the joined roofs',-18,0,6],
['03   Market gap','Sprint + double jump from west roof',-18,-18,7],
['04   Spice tower','Hold E on the marked tower',18,-18,14],
['05   High wire','Cross the gold cable north',18,-36,13],
['06   Sky king','Reach the tallest terrace',36,-36,21],
['07   Freestyle','Jump, press F, B or X and land']]
const ring=new T.Mesh(new T.TorusGeometry(.94,.072,8,36),new T.MeshBasicMaterial({color:0x40ffe0}))
ring.rotation.x=Math.PI/2;scene.add(ring)
const beamMark=new T.Mesh(new T.CylinderGeometry(.12,.85,6,16),new T.MeshBasicMaterial({color:0x35ffe4,transparent:true,opacity:.28,depthWrite:false}));scene.add(beamMark)
function say(t){toast=t;goalTimer=time+2.2}
function complete(){
stage++;hp=100;save.copy(p);scoreXP+=500
if(stage===1)save.set(7.4,7,0)
say(stage===jobs.length?'All missions complete  •  Free roam':'Checkpoint saved  +500  •  HP restored')
}
let west=false,gap=false,ridden=false,scaled=false
function damage(hit){
if(hit<15)return
hp-=Math.ceil((hit-15)*8)
if(hp<=0){reset();say('Knocked out  •  Back at checkpoint')}
else say('Hard landing  •  '+hp+' HP')
}
function reset(){pole=null;airTrick='';spin=0;hp=100;escaped=0;launch=null;lastRoof=null;gap=ridden=scaled=west=false;mantle.set(0,0,0);p.copy(save);if(stage===1)pole=poles.find(o=>o.x===7.4&&o.z===0);vy=0;ground=extra=true;wire=climb=null;jump=false}
function toggle(){paused=!paused;keys.clear();jump=false;ui('help').hidden=!paused;ui('help').innerHTML='<b>OLD DELHI · FREE ROAM</b><br>Hold E beside any wall to climb.<br>Run onto gold-banded wires to cross. Jump to leave.<br>Follow the mint marker for mission checkpoints.<br>Diamonds heal 25 HP. Falls cost health.<br>Jump then F, B or X for a stunt. Land cleanly for XP.<br>Press P to resume.';ui('pause').textContent=paused?'▶ P':'Ⅱ P'}
ui('pause').onclick=toggle;ui('dress').onclick=()=>outfit((style+1)%5)
onkeydown=e=>{
let k=e.code;if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
if(e.repeat)return
if(k==='KeyG'&&activeGPU)return qualitySwitch()
if(k==='KeyP'||k==='Escape')return toggle()
if(paused)return
keys.add(k)
if(k==='KeyR')reset()
if(k==='KeyC')outfit((style+1)%5)
if(/^Digit[1-5]$/.test(k))outfit(+k[5]-1)
if(k==='Space')jump=true
if((k==='KeyF'||k==='KeyB'||k==='KeyX')&&!ground&&!climb&&!pole&&!airTrick){
airTrick=k==='KeyF'?'Front flip':k==='KeyB'?'Backflip':'Corkscrew';spin=0
}
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();jump=false}
renderer.domElement.onpointermove=e=>{if(e.buttons&&!paused){yaw+=e.movementX*.005;pitch=clamp(pitch+e.movementY*.005,-.35,1.25)}}
const held=k=>Number(keys.has(k)),inside=(b,r)=>Math.abs(b.x-p.x)<b.rx+r&&Math.abs(b.z-p.z)<b.rz+r
function tick(dt){
time+=dt;yaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*2.3;pitch=clamp(pitch+(held('ArrowDown')-held('ArrowUp'))*dt*1.6,-.35,1.25)
let right=held('KeyD')-held('KeyA'),forward=held('KeyW')-held('KeyS'),speed=held('ShiftLeft')||held('ShiftRight')?10:6
let move=new V(right*cos(yaw)+forward*sin(yaw),0,right*sin(yaw)-forward*cos(yaw)).normalize()
if(move.length())hero.rotation.y=Math.atan2(-move.x,-move.z)
let near=blocks.find(b=>inside(b,.88)&&p.y<b.h-.01)
let post=poles.find(o=>Math.hypot(o.x-p.x,o.z-p.z)<1.08&&p.y<=7.12)
escaped-=dt
if(held('KeyE')&&post&&!climb&&!wire&&escaped<=0&&(!near||Math.hypot(p.x-post.x,p.z-post.z)<.65))pole=post
if(pole){
hero.rotation.y=-yaw
p.x=pole.x;p.z=pole.z;vy=0;ground=false;extra=true
if(jump||(!held('KeyE')&&(p.y<7||move.length()))){
if(jump){vy=10.5;jump=false;escaped=.45;grace=0;lastRoof=launch=null}
pole=null
}else{
p.y=Math.min(7,p.y+dt*5.3);phase+=dt*10
if(p.y===7&&stage===0&&pole.x===7.4&&pole.z===0)complete()
animate(dt,move,speed)
if(p.y<7){hero.position.x-=sin(yaw)*.36;hero.position.z+=cos(yaw)*.36}
ui('status').textContent=p.y<7?'Pole climb':'Aim with WASD  •  Space to launch'
return
}}
if(!held('KeyE')||escaped>0)climb=null
else if(near&&!wire&&!climb){
let axis=Math.abs(p.x-near.x)-near.rx>Math.abs(p.z-near.z)-near.rz?'x':'z',s=Math.sign(p[axis]-near[axis])
climb={b:near,axis,s}
}
if(climb){
let {b,axis,s}=climb,other=axis==='x'?'z':'x'
p[axis]=b[axis]+s*(b['r'+axis]+.42+.37*sin(Math.PI*clamp(p.y/b.h,0,1)));p[other]=clamp(p[other],b[other]-b['r'+other]+.4,b[other]+b['r'+other]-.4)
hero.rotation.y=axis==='x'?s*Math.PI/2:s===1?0:Math.PI
p.y+=dt*(5.8-.86*cos(2*phase));vy=0;ground=false;jump=false;phase+=dt*11
if(p.y>=b.h){if(stage===3&&b.x===18&&b.z===-18)scaled=true;p.y=b.h;p[axis]-=s*1.25;mantle[axis]=s*1.25;ground=extra=true;climb=null}
}else{
if(jump&&(ground||extra||grace>0)){
if(!ground&&grace<=0)extra=false
if(ground||grace>0)launch=lastRoof;vy=9.8;ground=false;wire=null;grace=0
}
jump=false;grace-=dt
if(wire&&Math.abs(move[wire.other])>.89){wire=null;ground=false;grace=0}
let old=p.clone(),was=ground
for(let axis of ['x','z']){
if(wire&&axis===wire.other)continue
p[axis]=clamp(p[axis]+move[axis]*dt*speed,-81,81)
if(!wire&&blocks.some(b=>inside(b,.32)&&p.y<b.h-.01&&Math.abs(p[axis]-b[axis])<Math.abs(old[axis]-b[axis])))p[axis]=old[axis]
}
if(!wire&&vy<=0){
wire=wires.find(w=>{
let t=(p[w.axis]-w.start)/w.len
if(t<0||t>1||Math.abs(p[w.other]-w.c)>.58)return false
let delta=p.y-height(w,t)
return was?Math.abs(delta)<.22&&Math.abs(move[w.axis])>.35:delta>=-.12&&delta<.16
})||null
}
if(wire){
let w=wire,t=(p[w.axis]-w.start)/w.len;p[w.other]=w.c;p.y=height(w,clamp(t,0,1))
if(stage===4&&w.axis==='z'&&w.c===18&&w.start===-30&&t<0&&old.z>=w.start)ridden=true
if(t<0||t>1)wire=null
ground=extra=true;vy=0
}else{
vy-=24*dt;p.y+=vy*dt;ground=false
let floor=0,roof=null
for(let b of surfaces)if(inside(b,0)&&old.y>=b.h-.01&&b.h>floor){floor=b.h;roof=b}
if(p.y<=floor){
if(stage===2&&launch?.x===-18&&launch.z===0&&roof?.x===-18&&roof.z===-18)gap=true
lastRoof=roof;launch=null
if(stage===1&&roof?.link&&roof.z===0&&roof.x===-9)west=true
let impact=-vy
if(vy<-3)spring=clamp(-vy*.38,2,6.2);p.y=floor;ground=extra=true;vy=0
if(airTrick&&spin>=1&&impact<22){scoreXP+=250;say(airTrick+' landed  +250');impact*=.62;if(stage===6)complete()}
damage(impact)}
}
if(ground)grace=.095
phase+=dt*(speed===10?14:11)*move.length()
}
for(let t of tokens)if(t.mesh.visible&&Math.hypot(t.x-p.x,t.z-p.z)<1.2&&Math.abs(p.y-t.h)<2){
t.mesh.visible=false;count++;hp=Math.min(100,hp+25);scoreXP+=100;say("Diamond  +100  •  +25 HP")
}
if(stage>0&&stage<6&&ground&&!wire){
let job=jobs[stage]
if(Math.hypot(p.x-job[2],p.z-job[3])<1.6&&Math.abs(p.y-job[4])<.3&&[false,west,gap,scaled,ridden,true][stage])complete()
}
animate(dt,move,speed)
let msg=goalTimer>time?toast:stage===0&&!post?'Move forward and left to the striped pole':post?'Hold E to climb pole':airTrick?airTrick:!ground&&!climb?'F  Front   •   B  Back   •   X  Corkscrew':wire?'Wire run  ·  Space to leap':climb?'Climbing':notice>time?'Diamond collected  ·  Return point saved':near?'Hold E to climb':stage===2?'Shift + Space, then Space again over the gap':stage===4?'Walk north onto the gold bands':stage===6?'Jump, then press F, B or X':p.y<.2?'Hold E beside a wall or striped pole':'Follow the mint marker · R to retry'
if(stage===7&&ground&&time>goalTimer)msg='Free roam  ·  Collect diamonds and land stunts'
if(ui('status').textContent!==msg)ui('status').textContent=msg
}
let ctx=ui('map').getContext('2d')
function map(){
ctx.fillStyle='#332536';ctx.fillRect(0,0,240,240)
ctx.save();ctx.translate(120,120);ctx.scale(3,3);ctx.rotate(-yaw);ctx.translate(-p.x,-p.z)
ctx.strokeStyle='#fdb635';ctx.lineWidth=.5
for(let w of wires){let x=w.axis==='x'?w.start:w.c,z=w.axis==='z'?w.start:w.c;ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+(w.axis==='x'?w.len:0),z+(w.axis==='z'?w.len:0));ctx.stroke()}
for(let b of surfaces){ctx.fillStyle=b.link?'#ffc776':b.h>13?'#cb895a':b.h>8?'#996c5d':'#795663';ctx.fillRect(b.x-b.rx,b.z-b.rz,2*b.rx,2*b.rz)}
for(let b of poles){ctx.fillStyle='#55c1c5';ctx.fillRect(b.x-.4,b.z-.4,.8,.8)}
for(let t of tokens)if(t.mesh.visible){ctx.fillStyle='#ffce47';ctx.fillRect(t.x-1,t.z-1,2,2)}
let target=jobs[stage]
if(target?.length>2){let x=target[2]-p.x,z=target[3]-p.z,r=Math.max(1,Math.hypot(x,z)/35)
ctx.fillStyle='#33ffbf';ctx.beginPath();ctx.arc(p.x+x/r,p.z+z/r,2.4,0,7);ctx.fill()}
ctx.restore();ctx.fillStyle='#59ffdd';ctx.beginPath();ctx.moveTo(120,108);ctx.lineTo(129,129);ctx.lineTo(120,125);ctx.lineTo(111,129);ctx.fill()
}
const activeGPU=typeof cityMaterials==='function'
const extras=activeGPU?cityMaterials(T,scene,renderer,blocks):null
const drawFX=activeGPU&&renderer.extensions.has('EXT_color_buffer_float')?cityPost(T,renderer,scene,camera,blocks,hero,tokens,sun,pool):null
let quality=!!drawFX
function qualitySwitch(){
quality=!quality&&!!drawFX
extras.detail.value=quality
ui('quality').textContent=quality?'High · G':'Lite · G'
onresize()
}
if(activeGPU){
ui('quality').onclick=qualitySwitch
ui('quality').textContent=quality?'High · G':'Lite · G'
extras.detail.value=quality
renderer.debug.onShaderError=(gl,program,vs,fs)=>{ui('error').textContent=(gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs)).slice(0,420)}
}
function render(){
let focus=p.clone().add(mantle);focus.y+=1.35
let tilt=pitch+clamp(1.25-pitch,0,.21)*clamp((p.y-2)/5,0,1)
let dir=new V(-sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)),ray=new T.Ray(focus,dir),hit=new V(),dist=4.55
for(let b of surfaces)if(ray.intersectBox(b.box,hit))dist=Math.min(dist,focus.distanceTo(hit)-.36)
camera.position.copy(focus).addScaledVector(dir,Math.max(.16,dist));camera.position.y=Math.max(camera.position.y,.35)
hero.visible=dist>.85;camera.lookAt(focus)
for(let t of tokens){t.mesh.rotation.y=time*2;t.mesh.position.y=t.h+1.35+.22*sin(time*3)}
shadow.visible=!wire&&!climb
let under=surfaces.find(b=>inside(b,0)&&b.h<=p.y+.01)
shadow.position.set(p.x+.12,under?under.h+.018:.012,p.z-.16);shadow.material.opacity=.34/(1+Math.max(0,p.y-(under?.h||0)))
if(Math.abs(p.x-sun.target.position.x)>10||Math.abs(p.z-sun.target.position.z)>10){sun.target.position.set(p.x,0,p.z);sun.position.set(p.x-52,110,p.z+73);renderer.shadowMap.needsUpdate=true}
let task=jobs[stage]?.slice()
if(stage===1&&!west)task=['02   Haveli crossing','Run across the wide bridge',-9,0,6]
if(stage===2&&!gap&&ground&&p.z< -7)task=['03   Market gap','Return to west roof · R to retry',-18,0,6]
if(stage===4&&!ridden&&p.z< -31)task=['05   High wire','Retry from Spice tower · R',18,-18,14]
ring.visible=beamMark.visible=!!(task?.length>2)
let distance=''
if(ring.visible){
ring.position.set(task[2],task[4]+.24+.095*sin(time*3),task[3])
beamMark.position.copy(ring.position);beamMark.position.y+=3
distance=' · '+Math.ceil(ring.position.distanceTo(p))+' m'}
ui('job').innerHTML=task?'<b>'+task[0]+distance+'</b><br>'+task[1]:'<b>All 7 missions complete</b><br>Free roam'
street();map()
let score='♥ '+hp+' HP  ·  '+scoreXP+' XP  ·  ◆ '+count+' / '+tokens.length+'　·　'+Math.round(p.y)+' m above street'
if(ui('score').textContent!==score)ui('score').textContent=score
sky.position.copy(camera.position)
if(extras)extras.clock.value=time
if(quality)drawFX(time);else renderer.render(scene,camera)
}
let last=performance.now()
function frame(now){
let dt=Math.min(.1,(now-last)/1000);last=now
if(!paused){while(dt>0){let slice=Math.min(dt,1/90);tick(slice);dt-=slice}render()}
requestAnimationFrame(frame)}
requestAnimationFrame(frame)
}




