import * as T from 'three'
export const roster=[
 {name:'RAAHI',title:'The rooftop rebel',place:'DELHI',style:'Kickboxing',main:0xda351f,accent:0xffb916,skin:0xb96940,hair:0x211921,alt:0x146b91},
 {name:'TARA',title:'The monsoon spark',place:'MUMBAI',style:'Taekwondo',main:0x008680,accent:0xffce39,skin:0xd48b5d,hair:0x201937,alt:0x993563},
 {name:'VEER',title:'The iron mountain',place:'AMRITSAR',style:'Kushti',main:0x2945a5,accent:0xff8f17,skin:0x9c5030,hair:0x1a1620,alt:0x952322},
 {name:'NOVA',title:'The night rider',place:'BENGALURU',style:'Capoeira',main:0x7534ca,accent:0x99f451,skin:0x8a452c,hair:0xe7dad1,alt:0x273347}
]
const ink=0x171822, black=0x0c0e16, chalk=0xffebcb, gold=0xffbb46
const PI=Math.PI,S=Math.sin,C=Math.cos
export function fighter(id,variant=false){
 const spec=roster[id],{skin,hair}=spec
 const main=variant===2?0x181429:variant?spec.alt:spec.main,accent=variant===2?0xffcb51:spec.accent
 const girl=id===1,big=id===2,neo=id===3
 const wide=big?1.27:girl?.87:1,bulk=big?1.2:girl?.87:1
 const root=new T.Group(),bones=[],pos=[],norm=[],colors=[],indices=[],weights=[],tri=[]
 const v=new T.Vector3(),c=new T.Color()
 function bone(parent,name,x=0,y=0,z=0){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z)
  b.userData.i=bones.length;bones.push(b)
  b.userData.rest=b.position.clone()
  if(parent){parent.add(b);b.userData.rest.add(parent.userData.rest)}
  return b
 }
 const hip=bone(null,'pelvis',0,1,0),spine=bone(hip,'spine',0,.12),neck=bone(spine,'neck',0,.5),head=bone(neck,'head',0,.15)
 const limbs=[],tails=[]
 function put(b,g,col,x,y,z,rx=0,ry=0,rz=0,blend){
  const start=pos.length/3
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz)
  const r=b.userData.rest;g.translate(r.x+x,r.y+y,r.z+z)
  const {position:P,normal:N}=g.attributes;c.setHex(col)
  for(let i=0;i<P.count;i++){
   v.fromBufferAttribute(P,i);pos.push(v.x,v.y,v.z)
   norm.push(N.getX(i),N.getY(i),N.getZ(i))
   colors.push(c.r,c.g,c.b)
   const w=blend?T.MathUtils.smoothstep(blend.userData.rest.y-v.y,-.075,.075):0
   indices.push(b.userData.i,blend?.userData.i||0,0,0);weights.push(1-w,w,0,0)
  }
  const ix=g.index
  for(let i=0;i<(ix?.count||P.count);i++)tri.push(start+(ix?ix.getX(i):i))
  g.dispose()
 }
 function oval(b,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const hi=w>.115?20:12
  put(b,new T.SphereGeometry(1,hi,hi/2).scale(w,h,d),col,x,y,z,rx,ry,rz)
 }
 // Elliptical sections from bottom to top. Each ring can shift in depth.
 function shell(b,col,rings,x=0,y=0,z=0,blend,n=20){
  const p=[],idx=[]
  rings.forEach(([Y,w,d,off=0],i)=>{
   for(let j=0;j<n;j++){
    const a=j*2*PI/n
    p.push(w*S(a),Y,d*C(a)+off)
    if(i){const k=(i-1)*n+j,m=(i-1)*n+(j+1)%n;idx.push(k,m,k+n,k+n,m,m+n)}
   }
  })
  const end=(rings.length-1)*n
  for(let j=1;j<n-1;j++)idx.push(0,j+1,j,end,end+j,end+j+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
  put(b,g,col,x,y,z,0,0,0,blend)
 }
 function band(b,col,y,w,h,d=w,x=0,z=0){
  shell(b,col,[[y-h/2,w*.97,d*.97],[y,w,d],[y+h/2,w*.97,d*.97]],x,0,z)
 }
 function line(b,col,pts,r){
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
  put(b,new T.TubeGeometry(curve,Math.max(6,pts.length*3),r,7,false),col,0,0,0)
 }
 const pants=neo?0x282332:big?0x282334:0x242938
 oval(hip,pants,0,.003,0,.204*wide,.154,.151)
 const jacket=girl||neo?main:big?skin:ink
 shell(spine,jacket,[[-.12,.17*wide,.129],[0,.174*wide,.13],[.09,.166*wide,.127],[.23,.215*wide,.154],[.32,.247*wide,.162],[.405,.239*wide,.143],[.45,.162,.102],[.46,.096,.085]])
 band(hip,black,.072,.206*wide,.09,.157)
 band(hip,main,.113,.209*wide,.046,.157)
 band(hip,accent,.09,.212*wide,.012,.16)
 oval(hip,gold,0,.073,.16,.052,.044,.011)
 oval(hip,ink,0,.073,.171,.029,.024,.005)
 band(neck,skin,-.013,.085,.23,.083)
 if(big){
  for(const s of [-1,1])oval(spine,skin,s*.122,.314,.099,.152,.086,.081)
  line(spine,main,[[-.21,.423,.078],[0,.25,.18],[.19,.08,.08]],.048)
  line(spine,main,[[-.21,.423,-.078],[0,.25,-.17],[.19,.08,-.08]],.048)
 }else{
  for(const s of [-1,1]){
   if(!girl)oval(spine,main,s*.145,.277,.004,.128,.213,.169,0,0,-s*.24)
   line(spine,accent,[[s*.093,.455,.092],[s*.057,.34,.17],[s*.061,.18,.149],[s*.082,.112,.125]],.009)
   line(spine,main,[[s*.18,.4,-.084],[s*.13,.3,-.143],[s*.115,.11,-.108]],.052)
  }
  band(neck,main,-.055,.149,.106,.141)
  band(neck,accent,-.014,.145,.018,.139)
 }
 // Back insignia, stitched piping and twin sash tails.
 for(const s of [-1,1]){
  line(spine,accent,[[0,.375,-.164],[s*.074,.297,-.176],[0,.201,-.152]],.012)
  const b=bone(hip,'sash'+s,s*.152,.09,-.106);tails.push(b)
  oval(b,s>0?main:accent,0,-.16,0,.042,s>0?.247:.186,.015,0,0,s*.26)
 }
 for(const s of [-1,1]){
  const thigh=bone(hip,'thigh'+s,.112*wide*s,-.016),shin=bone(thigh,'knee'+s,0,-.46),foot=bone(shin,'ankle'+s,0,-.424)
  const arm=bone(spine,'shoulder'+s,.267*wide*s,.364),fore=bone(arm,'elbow'+s,0,-.331),hand=bone(fore,'wrist'+s,0,-.29)
  limbs.push({s,thigh,shin,foot,arm,fore,hand})
  shell(thigh,pants,[[-.54,.087,.09],[-.467,.098,.105],[-.431,.116,.114],[-.414,.112,.112],[-.387,.129,.121],[-.336,.119,.12],[-.16,.135,.143],[-.047,.126,.133],[.054,.098,.09]].map(([y,w,d])=>[y,w*bulk,d*bulk]),0,0,0,shin)
  line(thigh,main,[[s*.112*bulk,.014,0],[s*.134*bulk,-.16,0],[s*.115*bulk,-.38,0]],.018)
  if(s===1||neo){band(thigh,main,-.251,.134*bulk,.064,.141*bulk);band(thigh,accent,-.227,.136*bulk,.012,.142*bulk)}
  shell(shin,pants,[[-.42,.066,.07],[-.307,.085,.088],[-.204,.114,.111,-.02],[-.147,.108,.115,-.02],[-.084,.126,.116],[0,.095,.1]])
  for(let j=0;j<4;j++)band(shin,j===1?accent:ink,-.26-j*.034,.098-j*.005,.04)
  oval(foot,ink,0,.028,.047,.09,.094,.153)
  oval(foot,main,0,-.005,.131,.094,.063,.107)
  oval(foot,chalk,0,-.066,.067,.103,.039,.187)
  for(let j=0;j<3;j++)oval(foot,accent,0,.086-j*.013,.076+j*.027,.059,.009,.01)
  const sleeve=girl?skin:main
  oval(arm,big?skin:sleeve,0,-.043,0,.119*bulk,.138,.125*bulk)
  shell(arm,big||girl?skin:sleeve,[[-.404,.067,.068],[-.33,.073,.077],[-.24,.089,.097],[-.171,.094,.104],[-.082,.095,.094],[0,.083,.083]].map(([y,w,d])=>[y,w*bulk,d*bulk]),0,0,0,fore)
  band(arm,accent,-.148,.107*bulk,.04,.112*bulk)
  if(!big)band(arm,ink,-.188,.104*bulk,.033,.11*bulk)
  shell(fore,skin,[[-.309,.054,.054],[-.21,.06,.069],[-.113,.089,.082],[-.06,.088,.082],[.015,.072,.068]])
  for(let j=0;j<6;j++)band(fore,j===4?accent:big?chalk:ink,-.128-j*.029,.088-j*.004,.035)
  oval(hand,ink,0,-.06,.01,.081,.091,.079)
  oval(hand,main,0,-.067,-.03,.082,.077,.059)
  for(let i=0;i<4;i++)oval(hand,big?skin:chalk,(i-1.5)*.031,-.106,.048,.02,.042,.037)
  oval(hand,skin,-s*.06,-.052,.065,.029,.052,.032,-.43)
 }
 // Sculpted jaw, cheeks, eyelids and brows.
 shell(head,skin,[[-.16,.053,.056,.059],[-.135,.093,.088,.039],[-.093,.128,.118,.019],[-.032,.148,.143,.01],[.044,.151,.151],[.11,.147,.145],[.174,.128,.129],[.21,.086,.084],[.225,.026,.03]],0,0,0,null,32)
 const lids=[],brows=[]
 for(const s of [-1,1]){
  oval(head,skin,s*.144,-.017,0,.032,.049,.026)
  if(girl||neo)oval(head,gold,s*.163,-.059,0,.014,.022,.012)
  const eye=bone(head,'eye'+s,.062*s,.006,.141);lids.push(eye)
  oval(eye,ink,0,.004,0,.048,.026,.014,0,s*.35,s*.17)
  oval(eye,0xfff4dc,0,0,.003,.044,.022,.014,0,s*.35,s*.17)
  oval(eye,0x412328,-s*.004,0,.016,.017,.021,.007)
  oval(eye,black,-s*.004,.002,.022,.011,.015,.005)
  oval(eye,0xffffff,-.006,.009,.027,.005,.005,.003)
  const brow=bone(head,'brow'+s,s*.066,.048,.143);brows.push(brow)
  line(brow,ink,[[-s*.044,-.01,.008],[s*.01,.005,0],[s*.045,0,-.023]],.011)
 }
 oval(head,skin,0,-.024,.147,.023,.047,.024,-.2)
 oval(head,skin,0,-.047,.166,.031,.021,.02)
 if(big||id===0){
  for(const s of [-1,1]){
   line(head,hair,[[s*.135,-.036,.038],[s*.107,-.096,.079],[s*.059,-.134,.108],[0,-.143,.111]],big?.033:.013)
   if(big)oval(head,hair,s*.036,-.075,.143,.048,.017,.02,0,0,-s*.23)
  }
  if(big)oval(head,hair,0,-.161,.087,.09,.067,.067)
 }
 line(head,girl?0x9e3337:0x5b2b25,[[-.046,-.088,.132],[0,-.09,.143],[.044,-.084,.132]],.0055)
 oval(head,hair,0,.097,-.043,.165,.157,.143)
 if(big){
  oval(head,main,0,.166,-.007,.194,.163,.2)
  for(let j=0;j<5;j++)oval(head,j===3?0x203485:main,0,.12+j*.023,.016,.201-j*.008,.054,.191-j*.009,0,0,(j%2?1:-1)*.24)
  oval(head,gold,0,.129,.208,.025,.034,.012)
 }else{
  for(let j=-4;j<=4;j++){
   const u=j/4
   oval(head,hair,u*.122,.165-.046*u*u,.068,.055,.108+(neo?.055:0),.108,.48,0,girl?.68:neo?-.45:-.72)
  }
  if(id===0||girl){
   band(head,main,.094,.166,.046,.169)
   band(head,accent,.102,.168,.009,.171)
   oval(head,accent,0,.092,.17,.022,.016,.007)
  }
  if(girl)oval(head,hair,0,.249,-.114,.119,.129,.12)
  if(neo)for(const s of [-1,1]){
   oval(head,black,s*.155,0,0,.04,.077,.078)
   oval(head,accent,s*.187,0,0,.016,.051,.052)
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,a,k] of [['position',pos,3],['normal',norm,3],['color',colors,3],['skinWeight',weights,4]])g.setAttribute(name,new T.Float32BufferAttribute(a,k))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setIndex(tri)
 const mesh=new T.SkinnedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.78}))
 mesh.add(hip);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
 root.scale.setScalar(big?1.085:girl?.95:1)
 return {id,root,mesh,hip,spine,neck,head,lids,brows,limbs,tails,dispose(){mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose()}}
}
