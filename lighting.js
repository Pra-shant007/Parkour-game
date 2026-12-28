// HDR image lighting and shared instanced architecture
function cityMaterials(T,scene,renderer,blocks){
const bytes=Uint8Array.from(atob(lightingData[0]),c=>c.charCodeAt(0))
const hdr=hdrReader(T).parse(bytes.buffer)
const light=new T.DataTexture(hdr.data,hdr.width,hdr.height,T.RGBAFormat,T.HalfFloatType)
light.colorSpace=T.LinearSRGBColorSpace
light.mapping=T.EquirectangularReflectionMapping
light.flipY=true;light.needsUpdate=true
scene.environment=light
scene.environmentIntensity=.52
scene.environmentRotation.y=.7
const loader=new T.TextureLoader(),clock={value:0},detail={value:true}
function material(offset){
const [map,height,normal,rough]=lightingData.slice(offset,offset+4).map((str,i)=>{
const tex=loader.load('data:image/jpeg;base64,'+str)
tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
if(!i)tex.colorSpace=T.SRGBColorSpace
return tex
})
const m=new T.MeshStandardMaterial({map,normalMap:normal,roughnessMap:rough,roughness:.94,displacementMap:height,
displacementScale:offset===5?.048:.014,displacementBias:offset===5?-.024:-.007})
m.onBeforeCompile=s=>{
s.uniforms.relief={value:height};s.uniforms.highDetail=detail
s.fragmentShader='uniform sampler2D relief; uniform bool highDetail;\n'+s.fragmentShader
s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
vec2 hitUV=vMapUv;
vec3 worldN=inverseTransformDirection(normalize(vNormal),viewMatrix);
float slope=smoothstep(.35,.91,worldN.y);
vec3 vd=normalize(vViewPosition);
vec3 normalV=normalize(vNormal);
vec2 gx=dFdx(vMapUv), gy=dFdy(vMapUv);
vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
if(highDetail && length(vViewPosition)<17.0){
  float orientation=sign(gx.x*gy.y-gx.y*gy.x);
  vec3 axisU=normalize(dx*gy.y-dy*gx.y)*orientation;
  vec3 axisV=normalize(dy*gx.x-dx*gy.x)*orientation;
  vec2 ray=vec2(dot(axisU,vd),dot(axisV,vd))/max(.24,dot(normalV,vd));
  vec2 delta=ray*.019*(1.-smoothstep(10.,17.,length(vViewPosition)))/14.;
  float t=0., gap=0., lastGap=0.;
  for(int i=0;i<15;i++){
    gap=1.-textureGrad(relief,hitUV,gx,gy).r-t;
    if(gap<=0.)break;
    lastGap=gap;
    hitUV-=delta;t+=1./14.;
  }
  hitUV+=delta*clamp(-gap/max(.0001,lastGap-gap),0.,1.);
}
float crevice=texture2D(relief,hitUV).r;
diffuseColor*=texture2D(map,hitUV);
diffuseColor.rgb*=mix(vec3(.84,.81,.79),vec3(1.08,1.,.92),slope)*(.74+.38*crevice);
`).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','hitUV'))
.replace('#include <roughnessmap_fragment>',T.ShaderChunk.roughnessmap_fragment.replaceAll('vRoughnessMapUv','hitUV')+'\nroughnessFactor=mix(roughnessFactor,0.34,slope*(1.-crevice)*.58);')
}
return m
}
const stone=material(5),brick=material(1)
const path=new T.PlaneGeometry(3.375,.76,20,6);path.rotateX(-Math.PI/2)
const wall=new T.BoxGeometry(2.35,.52,.25,16,5,2)
for(let i=0;i<wall.attributes.position.count;i++){
let a=wall.attributes.position,y=a.getY(i)
if(y>.18)a.setZ(i,a.getZ(i)*.85)
}
wall.computeVertexNormals()
function instances(geo,mat,items){
const mesh=new T.InstancedMesh(geo,mat,items.length),obj=new T.Object3D()
items.forEach(([x,y,z,a],i)=>{obj.position.set(x,y,z);obj.rotation.y=a;obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)})
mesh.receiveShadow=true;mesh.castShadow=mat===brick;scene.add(mesh)
}
const walks=[],walls=[]
for(const b of blocks)for(let q=0;q<4;q++){
const a=q*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
if(b.stall)continue
const spot=(u,v,y)=>[b.x+u*c+v*s,y,b.z-u*s+v*c,a]
if((q%2?b.rx:b.rz)===6)for(let j=0;j<4;j++)walks.push(spot((j-1.5)*3.375,6.37,.143))
for(let side of [-1,1])walls.push(spot(side*((q%2?b.rz:b.rx)-1.28),(q%2?b.rx:b.rz)-.18,b.h+.25))
}
instances(path,stone,walks);instances(wall,brick,walls)
// Wind ripples on shallow rainwater in street gutters.
const water=new T.MeshStandardMaterial({color:0x737a80,transparent:true,opacity:.64,roughness:.135,metalness:.24,depthWrite:false})
water.onBeforeCompile=s=>{
s.uniforms.wind=clock
s.fragmentShader='uniform float wind;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
vec3 loc=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
vec2 q=loc.xz;
float w=.038*sin(q.x*28.+q.y*12.+wind*2.7)+.024*cos(q.y*38.-wind*1.6);
normal=normalize(normal+mat3(viewMatrix)*vec3(w,0.,.04*cos(q.x*33.-wind*2.+q.y*18.)));
`)
}
const pond=new T.CircleGeometry(1,38)
for(let i=1;i<39;i++){let r=1+.15*Math.sin(i*3)+.1*Math.sin(i*7);let a=pond.attributes.position;a.setXY(i,a.getX(i)*r*.39,a.getY(i)*r*1.38)}
pond.rotateX(-Math.PI/2)
instances(pond,water,blocks.map((b,i)=>[b.x+7.4,.009,b.z+Math.sin(i*4)*3,.07*Math.sin(i)]))
return {clock,detail}
}

// Directional light visibility in the air between the buildings.
// Store maximum occluder height projected onto a plane normal to the vertical axis.
function cityPost(T,renderer,scene,camera,blocks,hero,tokens,sun,pool){
const n=768,data=new Uint8Array(n*n),direction=sun.position.clone().normalize()
for(const b of blocks){
for(let y=0;y<=b.h;y+=.2){
let x=Math.round((b.x-y*direction.x/direction.y+96)*4)
let z=Math.round((b.z-y*direction.z/direction.y+96)*4)
for(let j=z-Math.round(b.rz*4);j<z+Math.round(b.rz*4);j++)for(let i=x-Math.round(b.rx*4);i<x+Math.round(b.rx*4);i++){
let k=j*n+i;data[k]=Math.max(data[k],Math.round(y*16))
}
}}
const visibility=new T.DataTexture(data,n,n,T.RedFormat)
visibility.magFilter=visibility.minFilter=T.LinearFilter;visibility.needsUpdate=true
const main=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)})
const motion=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
const vectors=new T.Scene(),screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const shader=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{
beauty:{value:main.texture},depthImage:{value:main.depthTexture},velocity:{value:motion.texture},
sunMask:{value:visibility},sunDir:{value:direction},origin:{value:camera.position},
invProjection:{value:camera.projectionMatrixInverse},camWorld:{value:camera.matrixWorld}
},vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`varying vec2 st;
uniform sampler2D beauty,depthImage,velocity,sunMask;
uniform mat4 invProjection,camWorld;
uniform vec3 origin,sunDir;
void main(){
float z=texture2D(depthImage,st).r;
vec3 col=texture2D(beauty,st).rgb;
vec3 speed=texture2D(velocity,st).xyz;
if(speed.z>0. && abs(speed.z-z)<.00064 && dot(speed.xy,speed.xy)>.0000003){
  vec2 d=clamp(speed.xy,vec2(-.013),vec2(.013));
  float weight=1.;
  for(int k=1;k<=6;k++){
    vec2 at=st-d*float(k)/6.;
    float a=1.-smoothstep(.0006,.004,abs(z-texture2D(depthImage,at).r));
    col+=a*texture2D(beauty,at).rgb;weight+=a;
  }
  col/=weight;
}
vec4 v=invProjection*vec4(st*2.-1.,z*2.-1.,1.);
vec3 delta=mat3(camWorld)*(v.xyz/v.w);
float len=min(length(delta),48.);
vec3 ray=normalize(delta);
float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
float lights=0.;
for(int i=0;i<16;i++){
  float t=(float(i)+seed)*len/16.;
  vec3 point=origin+ray*t;
  vec2 uv=(point.xz-point.y*sunDir.xz/sunDir.y)/192.+.5;
  float roof=texture2D(sunMask,uv).r*15.9375;
  lights+=smoothstep(-.28,.28,point.y-roof)*exp(-.029*t-.067*max(point.y,0.));
}
float phase=.55+2.9*pow(max(dot(ray,sunDir),0.),5.);
col+=vec3(1.,.78,.49)*lights*len*.00045*phase;
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
const current=new T.Matrix4(),clip=new T.Matrix4(),cache=new Map(),size=new T.Vector2()
const shutter={value:.35}
function track(obj){
if(!obj.isMesh)return
let item=cache.get(obj)
clip.multiplyMatrices(current,obj.matrixWorld)
if(!item){
let previous=clip.clone()
let material=new T.ShaderMaterial({uniforms:{previous:{value:previous},shutter},
vertexShader:`uniform mat4 previous;varying vec4 prior,now;
void main(){prior=previous*vec4(position,1.);now=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=now;}`,
fragmentShader:`varying vec4 prior,now;uniform float shutter;
void main(){vec2 vel=(now.xy/now.w-prior.xy/max(prior.w,.01))*.5;
gl_FragColor=vec4(vel*shutter,gl_FragCoord.z,1.);}`})
let proxy
if(obj.isSkinnedMesh){
  material.vertexShader=`uniform mat4 previous;varying vec4 prior,now;
  #include <skinning_pars_vertex>
  void main(){
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  prior=previous*vec4(transformed,1.);now=projectionMatrix*modelViewMatrix*vec4(transformed,1.);gl_Position=now;}`
  proxy=new T.SkinnedMesh(obj.geometry,material);proxy.bind(obj.skeleton,obj.bindMatrix);proxy.frustumCulled=false
}else proxy=new T.Mesh(obj.geometry,material)
proxy.matrixAutoUpdate=false;vectors.add(proxy)
item={proxy,previous,next:clip.clone()};cache.set(obj,item)
}
item.proxy.visible=true;item.proxy.matrix.copy(obj.matrixWorld);item.proxy.matrixWorldNeedsUpdate=true
item.next.copy(clip)
}
// Draw crowds and traffic using the same instance transforms. Actor speed,
 // rather than instance index, survives reordering as objects enter the view.
const oldCamera={value:new T.Matrix4()},elapsed={value:0}
const instancedVelocity=new T.ShaderMaterial({
uniforms:{oldCamera,elapsed,shutter},
vertexShader:`attribute vec2 actorSpeed;
uniform mat4 oldCamera;uniform float elapsed;
varying vec4 prior,now;
void main(){
 vec4 world=instanceMatrix*vec4(position,1.);
 now=projectionMatrix*viewMatrix*world;
 world.xz-=actorSpeed*elapsed;
 prior=oldCamera*world;
 gl_Position=now;
}`,
fragmentShader:`varying vec4 prior,now;uniform float shutter;
void main(){
 vec2 vel=(now.xy/now.w-prior.xy/max(prior.w,.01))*.5;
 gl_FragColor=vec4(vel*shutter,gl_FragCoord.z,1.);
}`})
const agents=[]
for(const src of pool.values()){
 const geo=src.geometry.clone()
 const vel=new T.InstancedBufferAttribute(new Float32Array(src.instanceMatrix.count*2),2).setUsage(T.DynamicDrawUsage)
 src.userData.velocity=vel;geo.setAttribute('actorSpeed',vel)
 const mesh=new T.InstancedMesh(geo,instancedVelocity,1)
 mesh.instanceMatrix=src.instanceMatrix;mesh.frustumCulled=false
 vectors.add(mesh);agents.push({mesh,src,vel})
}
let last=0
return function draw(t){
renderer.getDrawingBufferSize(size)
if(main.width!==size.x||main.height!==size.y){main.setSize(size.x,size.y);motion.setSize(size.x,size.y)}
renderer.setRenderTarget(main);renderer.render(scene,camera)
current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
elapsed.value=t-last
if(!last)oldCamera.value.copy(current)
for(const {mesh,src,vel} of agents){mesh.count=src.count;vel.needsUpdate=true}
shutter.value=t-last>.13?0:Math.min(.56,.008/Math.max(.001,t-last));last=t
for(let item of cache.values())item.proxy.visible=false
hero.traverseVisible(track)
for(let token of tokens)if(token.mesh.visible)track(token.mesh)
renderer.setRenderTarget(motion);renderer.render(vectors,camera);oldCamera.value.copy(current)
for(let [obj,item] of cache){
if(!item.proxy.visible){vectors.remove(item.proxy);item.proxy.material.dispose();cache.delete(obj)}
else item.previous.copy(item.next)
}
renderer.setRenderTarget(null);renderer.render(screen,ortho)
}
}

