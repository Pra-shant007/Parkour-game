import * as T from 'three'
export function market(scene){
 const box=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.84}),550)
 const fruit=new T.InstancedMesh(new T.IcosahedronGeometry(.5,1),new T.MeshLambertMaterial(),180)
 const temp=new T.Object3D(),color=new T.Color()
 const lights=scene.children.filter(c=>c.isLight)
 const initial=lights.map(l=>[l.color.clone(),l.intensity])
 for(const mesh of [box,fruit]){
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
 }
 let theme=-1
 function paint(m,cam){
  const stage=m?.stage??0
  if(theme!==stage){
   theme=stage
   lights.forEach((l,i)=>{
    l.color.copy(initial[i][0]);l.intensity=initial[i][1]
    if(stage===2){l.color.set([0x8799ff,0xff85a9,0xa6eaff][i]);l.intensity*=i===2?1.45:.75}
    if(stage===1)l.color.set([0xe0ffff,0xfff6cf,0xacfaff][i])
   })
   scene.fog.color.set([0xf6a275,0xb6eaff,0x484474][stage])
  }
  box.count=fruit.count=0
  for(const [index,o] of (m?.props||[]).entries()){
   const age=o.hp?0:m.elapsed-o.broken
   if(age>1.25)continue
   const dir=cam.getWorldDirection(new T.Vector3())
   const off=new T.Vector3(o.x,1,o.z).sub(cam.position),proj=off.dot(dir)
   if(proj<0||proj<6&&off.addScaledVector(dir,-proj).length()<1.85)continue
   const angle=o.angle,c=Math.cos(angle),s=Math.sin(angle)
   const paint=[0xe74231,0x0e968b,0xffac18,0x4567bf,0xca337a][(index+stage)%5]
   let j=0
   function piece(x,y,z,w,h,d,col,tilt=0,mesh=box){
    j++
    const a=age,shrink=1-Math.max(0,a-.75)*2
    if(o.hp===1&&o.stall&&j%5===0)return
    temp.position.set(o.x+c*x+s*z+Math.cos(j*7)*a*2.4,Math.max(.07,y+a*(2+j%5)-10*a*a),o.z+c*z-s*x+Math.sin(j*7)*a*2.4)
    temp.rotation.set(a*5,angle+a*3,tilt+a*j,'YXZ')
    temp.scale.set(w,h,d).multiplyScalar(shrink);temp.updateMatrix()
    mesh.setMatrixAt(mesh.count,temp.matrix);mesh.setColorAt(mesh.count++,color.set(col))
   }
   const wood=0x753820,gold=0xe8a452,ivory=0xffebae
   if(o.stall){
    piece(0,.57,0,2.34,.86,1.17,wood)
    for(let k=-1;k<=1;k++)piece(0,.59+k*.28,0,2.39,.22,1.23,gold)
    for(const x of [-1,1])for(const z of [-.48,.48])piece(x,1.18,z,.085,2.36,.085,wood)
    for(let i=-4;i<=4;i++){
     const col=i%2?paint:ivory
     piece(.29*i,2.36,0,.296,.14,1.74,col)
     for(const side of [-1,1])piece(.29*i,2.17,.82*side,.296,.29,.1,col)
    }
    for(let i=-4;i<=4;i++)for(const side of [-1,1])
     piece(.22*i,1.12,side*.23,.23,.24,.24,i<0?0xe23a11:0xffaf00,0,fruit)
   }else{
    piece(0,.68,0,1.23,1.35,1.23,wood)
    for(let i=0;i<5;i++)piece(0,.16+i*.26,0,1.26,.225,1.26,i===2?paint:gold)
    for(const side of [-1,1]){
     piece(0,.68,.65*side,1.65,.11,.07,ivory,side*.78)
     piece(0,.68,.65*side,1.65,.11,.07,wood,-side*.78)
     piece(side*.57,.69,0,.13,1.38,1.37,wood)
     for(let i=0;i<5;i++)piece(side*.645,.16+i*.26,0,.04,.22,1.1,i===2?paint:gold)
    }
   }
  }
  for(const mesh of [box,fruit]){
   mesh.visible=!!mesh.count;mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 return paint
}
