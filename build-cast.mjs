import fs from 'node:fs'
import * as T from 'three'
import {MeshoptSimplifier as opt} from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import {BVHLoader} from 'three/examples/jsm/loaders/BVHLoader.js'
await opt.ready
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion(),mat=()=>new T.Matrix4()
const encode=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
function model(file){
const b=fs.readFileSync(file+'.glb'),len=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+len)),start=len+28
function read(i){
let a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],out=new Float32Array(n*a.count)
for(let j=0;j<a.count;j++){
let off=start+v.byteOffset+(a.byteOffset||0)+j*(v.byteStride||4*n)
for(let k=0;k<n;k++)out[j*n+k]=a.componentType===5121?b[off+k]:a.componentType===5125?b.readUInt32LE(off+k*4):b.readFloatLE(off+k*4)
}return out}
const [P,N,U,J,W,I,IB]=Array.from({length:7},(_,i)=>read(i))
const order=g.skins[0].joints,parents=order.map(n=>order.findIndex(p=>g.nodes[p].children?.includes(n)))
const names=order.map(n=>g.nodes[n].name)
let bind=order.map((_,i)=>mat().fromArray(IB,i*16).invert()),rot=bind.map(m=>quat().setFromRotationMatrix(mat().extractRotation(m))),pos=bind.map(m=>vec().setFromMatrixPosition(m))
const rest=bind.map((_,i)=>{let p=parents[i],v=pos[i].clone(),q=rot[i].clone();if(p>=0){let inv=rot[p].clone().invert();v.sub(pos[p]).applyQuaternion(inv);q.premultiply(inv)}return [...v,...q]})
function simplify(tris){
let [idx]=opt.simplify(new Uint32Array(I),P,3,tris*3,1,['Prune'])
const ids=new Map(),points=[],normal=[],uv=[],joint=[],weight=[]
for(let i=0;i<idx.length;i++){
let j=idx[i]
if(!ids.has(j)){
ids.set(j,ids.size)
points.push(...P.subarray(j*3,j*3+3));normal.push(...N.subarray(j*3,j*3+3));uv.push(...U.subarray(j*2,j*2+2));joint.push(...J.subarray(j*4,j*4+4));weight.push(...W.subarray(j*4,j*4+4))}
idx[i]=ids.get(j)}
console.log(file,tris,idx.length/3,ids.size)
return [points,normal,uv,joint,weight,idx].map(a=>encode(new Float32Array(a)))
}
const clips={}
for(let anim of g.animations){
let count=g.accessors[anim.samplers[0].input].count
let data=anim.channels.map(c=>[order.indexOf(c.target.node),c.target.path,read(anim.samplers[c.sampler].output),read(anim.samplers[c.sampler].input)])
clips[anim.name]=Array.from({length:count},(_,k)=>{
let frame=rest.map(r=>r.slice(3))
for(let [id,path,d,times] of data)if(id>=0&&path==='rotation'){
let t=data[0][3][k],j=0
while(j+1<times.length&&times[j+1]<=t)j++
let q=quat().fromArray(d,j*4)
if(j+1<times.length)q.slerp(quat().fromArray(d,j*4+4),(t-times[j])/(times[j+1]-times[j]))
frame[id]=q.toArray()}
return [data[0][2][k*3+1]*.01,...frame.flat()]})
}
function mocap(id,first,end,flip){
const {skeleton,clip}=new BVHLoader().parse(fs.readFileSync(id+'.bvh','utf8'))
const root=skeleton.bones[0],mixer=new T.AnimationMixer(root)
mixer.clipAction(clip).play()
let src=names.map(name=>skeleton.getBoneByName(({Spine02:'LowerBack',Spine01:'Spine',Spine:'Spine1',neck:'Neck1'})[name]||name))
let turn=quat().setFromAxisAngle(new T.Vector3(0,1,0),flip?Math.PI:0)
let frames=[]
for(let f=first;f<=end;f+=3){
mixer.setTime(f/120);root.updateMatrixWorld(true)
let world=[],local=[]
for(let i=0;i<src.length;i++){
let node=src[i],par=parents[i],target=rot[i].clone()
if(!node){local.push(rest[i].slice(3));world.push(world[par].clone().multiply(quat().fromArray(rest[i],3)));continue}
let dir=node.children[0]?.position
if(dir&&dir.length()>.001&&/Arm|Leg|Foot|Hand/.test(names[i])){
let aim=pos[i+1]?.clone().sub(pos[i]).normalize()
if(!names[i].includes('Hand')&&aim)target.premultiply(quat().setFromUnitVectors(aim,dir.clone().normalize()))
else if(names[i].includes('Hand'))target.premultiply(quat().setFromUnitVectors(pos[i].clone().sub(pos[i-1]).normalize(),new T.Vector3(names[i][0]==='L'?1:-1,0,0)))
}
target.premultiply(node.getWorldQuaternion(quat())).premultiply(turn)
world.push(target)
local.push((par<0?target:world[par].clone().invert().multiply(target)).toArray())
}
frames.push([.98,...local.flat()])
}
return frames
}
if(file==='runner'){
clips.flip=mocap('88_01',43,103,true)
clips.idle=mocap('13_11',4,7,false)
clips.jump=mocap('13_11',147,384,false)
clips.climb=mocap('13_33',265,750,true)
}
const photos=g.images.map(image=>{let v=g.bufferViews[image.bufferView];return b.subarray(start+v.byteOffset,start+v.byteOffset+v.byteLength).toString('base64')})
return {names,parents,rest,photos,clips,near:file==='runner'?simplify(46500):null,street:simplify(3100)}
}
fs.writeFileSync('cast.js','const cast='+JSON.stringify([model('runner'),model('walker')]))

