import * as T from 'three'
const P=Math.PI,S=Math.sin,C=Math.cos
function canvas(n,paint){
 const cv=document.createElement('canvas');cv.width=cv.height=n
 const c=cv.getContext('2d');paint(c,n)
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
function floorMap(random){
 return canvas(2048,(c,n)=>{
  const stone=['#be8160','#b97a5c','#c48764','#d1926a','#c7896b']
  c.fillStyle='#834e3e';c.fillRect(0,0,n,n)
  for(let y=0;y<n;y+=64)for(let x=y%128?0:-64;x<n;x+=128){
   c.fillStyle=stone[Math.floor(random()*5)];c.fillRect(x+1,y+1,126,62)
   c.fillStyle='#ffe3bc50';c.fillRect(x+2,y+1,124,2)
  }
  c.translate(n/2,n/2)
  function circle(r,color,w=0){
   c.beginPath();c.arc(0,0,r,0,2*P)
   if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.fillStyle=color;c.fill()}
  }
  const sand='#ffda89',wine='#922d24',navy='#174654',red='#de4322',blue='#31958f'
  circle(933,navy,84);circle(980,sand,7);circle(886,sand,6)
  circle(860,wine,8);circle(849,sand,4)
  c.fillStyle=sand
  for(let i=0;i<144;i++){
   c.rotate(2*P/144);c.save();c.translate(0,933);c.rotate(P/4)
   c.fillRect(-12,-12,24,24);c.restore()
  }
  for(const [r,count,w,h,col] of [[710,48,42,93,'#ffdaa276'],[350,24,35,110,navy],[347,24,26,93,sand],[311,24,30,68,red],[220,12,54,120,blue],[208,12,38,110,sand],[166,12,25,78,wine]]){
   if(r===350){circle(430,sand);circle(424,wine);circle(395,navy);circle(382,sand,6)}
   if(r===220)circle(294,wine)
   for(let i=0;i<count;i++){
    c.rotate(2*P/count);c.beginPath();c.moveTo(0,r-h)
    c.quadraticCurveTo(w*2,r,0,r+h);c.quadraticCurveTo(-w*2,r,0,r-h);c.fillStyle=col;c.fill()
   }
  }
  circle(119,navy);circle(108,sand,7);circle(87,red)
  for(let i=0;i<12;i++){c.rotate(P/6);c.beginPath();c.ellipse(0,48,11,32,0,0,2*P);c.fillStyle=sand;c.fill()}
  circle(26,navy)
  for(let i=0;i<150000;i++){c.fillStyle=i%2?'#391d1417':'#ffefcb1f';c.fillRect(random()*n-1024,random()*n-1024,random()*5,random()*3)}
 })
}
function facade(i,rand){
 return canvas(768,(c,n)=>{
  const paint=['#c96940','#d6a85e','#648b85','#bf624c','#947b67'][i],trim='#f9cc8a'
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  rect(0,0,n,n,paint)
  for(let y=0;y<n;y+=18)for(let x=0;x<n;x+=56)rect(x+(y%36?27:0),y,54,16,rand()>.5?'#1c120d0b':'#ffe5b00d')
  for(let y=0;y<n;y+=256){
   rect(0,y,n,14,trim);rect(0,y+14,n,17,'#5a2b29')
   for(let x=0;x<n;x+=192){
    rect(x+9,y+22,10,239,trim);rect(x+17,y+22,6,234,'#5c302f')
    const X=x+105,Y=y+69
    c.fillStyle='#422c36';c.beginPath();c.arc(X,Y+24,52,P,2*P);c.lineTo(X+52,Y+153);c.lineTo(X-52,Y+153);c.closePath();c.fill();c.strokeStyle=trim;c.lineWidth=9;c.stroke()
    rect(X-42,Y+27,84,121,rand()>.62?'#ffc362':'#39363f')
    for(let j=-35;j<42;j+=17)rect(X+j,Y+24,4,118,'#522d2a')
    rect(X-50,Y+64,100,6,'#844232')
    for(let j=-66;j<74;j+=13)rect(X+j,Y+105,7,59,trim)
    rect(X-74,Y+101,151,8,'#6e382c');rect(X-77,Y+159,154,9,trim)
   }
  }
 })
}
export function arena(scene){
 let seed=49
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const group=new T.Group();scene.add(group)
 scene.background=new T.Color(0xf9b27d)
 scene.fog=new T.FogExp2(0xf6a275,.021)
 const hemi=new T.HemisphereLight(0xffefe0,0xf8bbad,1.63);scene.add(hemi)
 const sun=new T.DirectionalLight(0xffddb1,2.22);sun.position.set(-16,21,-18);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:75})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.023;scene.add(sun)
 const fill=new T.DirectionalLight(0xe0efff,1.15);fill.position.set(3,6,9);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(110,44,24),new T.ShaderMaterial({
  uniforms:{theme:{value:0}},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float theme;varying vec3 v;void main(){
   vec3 d=normalize(v);float h=max(0.,d.y);
   vec3 color=mix(vec3(1.,.57,.28),vec3(.85,.23,.13),smoothstep(0.,.38,h));
   color=mix(color,vec3(.09,.11,.31),smoothstep(.22,.79,h));
   float dist=distance(d,normalize(vec3(.185,.179,-1.)));
   color+=vec3(1.,.64,.24)*.6*exp(-5.*dist);
   color=mix(color,vec3(1.,.97,.69),1.-smoothstep(.066,.069,dist));
   if(theme>0.5){
    color=mix(vec3(.6,.86,1.),vec3(.05,.32,.8),smoothstep(0.,.48,h));
    if(theme>1.5){
     color=mix(vec3(.27,.065,.21),vec3(.009,.009,.09),smoothstep(0.,.33,h));
     vec3 cell=floor(d*310.);
     color+=step(.998,fract(sin(dot(cell,vec3(37.,71.,42.)))*43758.54))*.7;
    }
    color+=vec3(.84,.9,1.)*(1.-smoothstep(.043,.047,dist));
   }
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
  }`}))
 group.add(sky)
 const floor=new T.Mesh(new T.CircleGeometry(14.9,128),new T.MeshStandardMaterial({map:floorMap(rand),roughness:.9}))
 floor.rotation.x=-P/2;floor.receiveShadow=true;group.add(floor)
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,18),sphere=new T.SphereGeometry(.5,16,10)
 const batches=new Map(),m=new T.Object3D(),q=new T.Quaternion(),up=new T.Vector3(0,1,0)
 function obj(x,y,z,w,h,d,color,geo=cube,rot=0,light=false){
  const key=geo.uuid+light
  if(!batches.has(key))batches.set(key,{geo,light,items:[]})
  m.position.set(x,y,z);m.scale.set(w,h,d)
  if(typeof rot==='number')m.rotation.set(0,rot,0);else m.quaternion.copy(rot)
  m.updateMatrix();batches.get(key).items.push([m.matrix.clone(),new T.Color(color)])
 }
 const vec=(x,y,z)=>new T.Vector3(x,y,z)
 function line(a,b,w,col){
  const mid=a.clone().lerp(b,.5)
  obj(...mid.toArray(),w,a.distanceTo(b),w,col,cyl,q.setFromUnitVectors(up,b.clone().sub(a).normalize()))
 }
 const cream=0xffcf8b,brick=0xaa472d,ink=0x352635,red=0xd52e22,teal=0x117c81
 const pop=[red,0xf38414,teal,0xffbe23,0x9a224f],wall=[0xb65b40,0xc4905a,0x477073,0x99463a,0x785a57]
 function dome(x,y,z,r){
  obj(x,y,z,2*r,.25*r,2*r,brick,cyl)
  for(let i=0;i<8;i++)obj(x+.74*r*S(i*P/4),y+.61*r,z+.74*r*C(i*P/4),.135*r,1.15*r,.135*r,cream,cyl)
  obj(x,y+1.2*r,z,2.27*r,.18*r,2.27*r,cream,cyl)
  obj(x,y+1.4*r,z,1.94*r,.26*r,1.94*r,brick,cyl)
  obj(x,y+1.54*r,z,1.7*r,1.68*r,1.7*r,cream,sphere)
  obj(x,y+2.46*r,z,.13*r,.92*r,.13*r,0xd89632,cyl)
  obj(x,y+2.58*r,z,.36*r,.32*r,.36*r,0xffad2f,sphere)
 }
 const fronts=wall.map((_,i)=>new T.MeshLambertMaterial({map:facade(i,rand)}))
 for(let i=0;i<100;i++){
  const a=rand()*P*2,r=35+rand()*32,h=rand()*5.4
  obj(r*S(a),h/2-5,r*C(a),4+rand()*5,h+10,7,0x594256,cube,a)
 }
 for(let i=0;i<20;i++){
  const a=i*P/10,sa=S(a),ca=C(a),h=i===9?1.35:1+Math.floor(rand()*4)*1.22,kind=i%5
  const loc=(u,y,r)=>vec(r*sa+u*ca,y,r*ca-u*sa)
  function block(u,y,r,w,H,d,col,g=cube){obj(...loc(u,y,r).toArray(),w,H,d,col,g,a)}
  block(0,h/2-5,25,7.55,h+10,6,wall[kind])
  const face=new T.Mesh(new T.PlaneGeometry(7.48,9.3),fronts[kind])
  face.rotation.y=a+P;face.position.copy(loc(0,h-4.65,21.97));group.add(face)
  for(let j=0;j<3;j++){
   block(0,h-3.1*j,21.9,7.76,.21,.73,cream)
   block(0,h-.17-3.1*j,21.95,7.7,.17,.52,brick)
   for(let u=-3;u<=3;u+=1.48)block(u,h-.39-3.1*j,21.86,.19,.66,.47,cream)
  }
  for(let u=-3.5;u<3.77;u+=.61)block(u,h+.24,22,.43,.53,.45,wall[kind])
  if(i%4===0||i===11)dome(sa*24,h+.15,ca*24,1.75)
  else{
   block(1,h+1.03,24,1.95,2.1,1.95,ink,cyl)
   for(let j=0;j<5;j++)block(1,h+.2+.44*j,24,2.05,.072,2.05,0x61525a,cyl)
   block(-2,h+1.59,23,.067,3.2,.067,ink)
   block(-2,h+3.05,23,1.9,.04,.05,ink)
   for(let k=-2;k<=2;k++)block(-2+k*.37,h+3.07,23,.04,.05,.58,ink)
  }
  for(let j=0;j<3;j++){
   const u=-2.55+j*2.55
   block(u,.07,16.75,2.4,.18,.55,brick)
   block(u,1.52,17.24,2.55,.19,1.16,pop[(j+i)%5])
   for(let k=0;k<6;k++)block(u-1.04+k*.43,1.38,16.68,.42,.27,.05,k%2?cream:pop[(j+i)%5])
   block(u,.78,17.58,.075,1.48,.08,ink)
  }
  if(i%3===1&&i!==10){
   for(let j=0;j<12;j++){
    const x=(rand()-.5)*4.4,z=18+rand()*2
    const col=[0x294838,0x40542d,0x746b2d,0x334632][j%4]
    block(x,2.6+rand()*2.16,z,2.64,2.4,2.6,col,sphere)
   }
   block(0,1.87,18.7,.45,4,.45,0x563730,cyl)
  }
 }
 const flags=[]
 for(let j=0;j<12;j++){
  const a=j*P/6,phi=a+P/6
  const at=(u,y,r)=>vec(S(a)*r+C(a)*u,y,C(a)*r-S(a)*u)
  const h=4.7+S(j*4)*.91
  obj(...at(0,h/2,15.2).toArray(),.11,h,.11,ink,cyl)
  obj(...at(0,h,15.2).toArray(),.3,.3,.3,cream,sphere)
  for(let k=0;k<3;k++){
   const pt=u=>at(0,h-k*.16,15.2).lerp(vec(15.2*S(phi),4.7+S((j+1)%12*4)*.91-k*.16,15.2*C(phi)),u).add(vec(0,-S(u*P)*(.48+.27*k),0))
   for(let i=0;i<16;i++){
    const A=pt(i/16),B=pt((i+1)/16)
    line(A,B,.025,ink)
    if(k===2&&i%2===0)obj(A.x,A.y-.1,A.z,.114,.19,.114,0xffef86,sphere,0,true)
    if(!k){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute([-.22,0,0,.22,0,0,0,-.42,0],3))
     const flag=new T.Mesh(g,new T.MeshBasicMaterial({color:pop[(i+j)%5],side:T.DoubleSide}))
     flag.rotation.order='YXZ';flag.rotation.y=a+P/12;flag.position.copy(A.lerp(B,.5));flags.push(flag);group.add(flag)
    }
   }
  }
 }
 for(let i=0;i<96;i++){
  const a=i*P/48
  obj(S(a)*14.67,.16,C(a)*14.67,.97,.32,.49,i%2?brick:cream,cube,a)
  if(i%4===0){
   const x=S(a)*14.68,z=C(a)*14.68
   obj(x,.54,z,.55,1,.55,brick)
   obj(x,1,z,.65,.15,.65,cream)
   obj(x,1.26,z,.29,.4,.29,0xffd976,cyl,0,true)
   obj(x,1.51,z,.42,.12,.42,ink,cyl)
  }
 }
 for(const {geo,light,items} of batches.values()){
  const mat=light?new T.MeshBasicMaterial():new T.MeshLambertMaterial()
  const mesh=new T.InstancedMesh(geo,mat,items.length)
  items.forEach(([mx,col],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,col)})
  group.add(mesh)
 }
 const dust=new T.BufferGeometry(),coords=new Float32Array(400*3)
 for(let i=0;i<400;i++)coords.set([rand()*32-16,rand()*7,rand()*32-16],i*3)
 dust.setAttribute('position',new T.BufferAttribute(coords,3))
 const specks=new T.Points(dust,new T.PointsMaterial({color:0xffed9e,size:.042,opacity:.76,transparent:true,depthWrite:false}));group.add(specks)
 // Merge the strings of pennants into one dynamic draw.
 const cloth=new T.BufferGeometry(),xyz=[],rgb=[]
 for(const f of flags){
  f.updateMatrix()
  for(let j=0;j<3;j++){xyz.push(...vec().fromBufferAttribute(f.geometry.attributes.position,j).applyMatrix4(f.matrix).toArray());rgb.push(...f.material.color.toArray())}
  group.remove(f);f.geometry.dispose();f.material.dispose()
 }
 cloth.setAttribute('position',new T.Float32BufferAttribute(xyz,3));cloth.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 group.add(new T.Mesh(cloth,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 const kites=new T.Group()
 group.add(kites)
 const paper=new T.PlaneGeometry(1.48,1.48)
 const tail=new T.PlaneGeometry(.085,1.23)
 const white=new T.MeshBasicMaterial({color:0xffedbc,side:T.DoubleSide})
 for(let i=0;i<17;i++){
  const kite=new T.Group(),tone=new T.MeshBasicMaterial({color:pop[i%5],side:T.DoubleSide})
  const sail=new T.Mesh(paper,tone);sail.rotation.z=P/4
  const stem=new T.Mesh(tail,white);stem.position.y=-1.45;stem.rotation.z=-.25
  const cross=new T.Mesh(tail,white);cross.position.z=.01;cross.scale.y=1.68
  kite.add(sail,stem,cross)
  for(let j=0;j<3;j++){
   const tie=new T.Mesh(paper,tone);tie.scale.set(.24,.07,1)
   tie.position.set(-.1*j,-1.1-.4*j,.01);tie.rotation.z=.28
   kite.add(tie)
  }
  kites.add(kite)
 }
 const clip=new T.Plane()
 group.traverse(o=>{if(o.material&&o!==sky&&o!==floor)o.material.clippingPlanes=[clip]})
 return {group,update(t,camera,distance=0,theme=0){
  kites.visible=theme===1
  if(kites.visible)kites.children.forEach((kite,i)=>{
   const a=i*2*P/17+.06*S(t*.45+i)
   kite.position.set(18*S(a),5.7+i%4+.86*S(t*1.3+i),18*C(a))
   kite.rotation.set(.14,a+P,.38*S(t*2+i),'YXZ')
  })
  sky.material.uniforms.theme.value=theme
  camera.getWorldDirection(clip.normal)
  clip.constant=-clip.normal.dot(camera.position)-Math.max(0,distance-1.2)
  sky.position.copy(camera.position);specks.rotation.y=t*.041
  const attr=cloth.attributes.position
  for(let j=2;j<attr.count;j+=3)attr.setXYZ(j,xyz[j*3]+.11*S(4*t+j*.5),xyz[j*3+1]+.045*S(8*t+j),xyz[j*3+2]+.12*C(t*5+j))
  attr.needsUpdate=true
 }}
}
