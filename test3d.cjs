const fs=require('fs'),vm=require('vm'),assert=require('assert'),T=require('./node_modules/three/build/three.module.js')
const source=fs.readFileSync('game.js','utf8')
const context={atob,console,document:{getElementById:()=>({}),body:{append(){}},createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})},innerWidth:1000,innerHeight:600,devicePixelRatio:1,performance,assert}
context.document.getElementById=()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})
context.T={...T,WebGLRenderer:class{shadowMap={};domElement={};setPixelRatio(){}setSize(){}render(){}}}
vm.runInNewContext(fs.readFileSync("cast.js","utf8")+";"+fs.readFileSync("humans.js","utf8")+";"+source.slice(0,source.indexOf('engine.then'))+source.slice(source.indexOf('function play'),source.indexOf('let last=performance'))+`
for(let m of scene.children)if(m.isInstancedMesh)assert(m.instanceMatrix.array.every(Number.isFinite));for(let person of cast)for(let clip of Object.values(person.clips))for(let pose of clip)assert(pose.length===97&&pose.every(Number.isFinite))
for(let phases of humans.groups)for(let g of phases)assert(g.attributes.position.array.every(Number.isFinite))
function run(n,...k){keys.clear();k.forEach(i=>keys.add('Key'+i));while(n--)tick(1/90)}
run(18);const ribbon=humans.scarf.mesh.geometry.attributes.position;assert(ribbon.getY(0)-ribbon.getY(ribbon.count-1)>.5);
console.log('city',blocks.length,links.length,poles.length,wires.length)
run(75,'W');run(22,'A');run(135,'E');assert(stage===1&&pole)
jump=true;run(115,'A');assert(p.y===6&&ground)
run(264,'A');console.log('joined',p,stage);assert(stage===2)
function place(x,y,z){reset();pole=null;p.set(x,y,z);run(1)}
run(89,'W');jump=true;keys.add('ShiftLeft');keys.add('KeyW');for(let i=0;i<102;i++){if(i===33)jump=true;tick(1/90)}
run(13,'W');console.log('gap',p,stage);assert(stage===3)
run(210,'D');run(106,'E');run(255,'D');run(232,'E');run(75,'D');console.log('climb',p,stage);assert(stage===4)
run(2,'D');run(270,'W');console.log('wire',p,stage);assert(stage===5)
run(190,'D');run(342,'E');run(75,'D');assert(stage===6)
jump=true;run(2);onkeydown({code:'KeyF'});run(90);assert(stage===7);let prev=scoreXP;jump=true;run(3);onkeydown({code:"KeyX"});run(85);assert(scoreXP===prev+250);jump=true;run(4);onkeydown({code:"KeyB"});run(24);assert(airTrick==="Backflip"&&spin>.4);run(66);assert(scoreXP===prev+500)
place(9,9,4);run(100);assert(hp<100&&hp>0);console.log('fall',hp)
place(9,25,4);run(145);assert(hp===100&&p.distanceTo(save)<.1)
for(let w of wires){
place(0,w.a,0);p.set(0,w.a,0);p[w.axis]=w.start-.5;p[w.other]=w.c;ground=extra=true;wire=climb=null;vy=0
run(30,w.axis==='x'?'D':'S');assert(wire===w)
run(Math.round(w.len*15)-10,w.axis==='x'?'D':'S');assert(ground&&!wire&&p.y===w.b)}
console.log('all routes and missions passed')
jump=true;run(20);jump=true;run(2);assert(vy>0&&!extra);reset();assert(p.equals(save))
run(27,'W');assert(runBlend>.95)
jump=true;run(20,'W');assert(lift>.9)
run(57);assert(land>0)
run(60);assert(land<.001)
hero.updateMatrixWorld();hero.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)))
outfit(0)
let scarfPoints=humans.scarf.mesh.geometry.attributes.position,initial=scarfPoints.array.slice()
run(45,'W')
assert(scarfPoints.array.every(Number.isFinite)&&scarfPoints.array.some((v,i)=>Math.abs(v-initial[i])>.003))
console.log('rig, crowd, cloth and animation checks passed')
}play(T)`,context)













