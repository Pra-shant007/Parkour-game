import * as T from 'three'
import {body,step,separate,clamp,delta,damp} from './motion.mjs'
import {pose} from './pose'
import {fighter,roster} from './rig'
import {arena} from './arena'
import {match,battle} from './fight'
import {circuit,levels,next,result} from './cup'
import {market} from './market'
import {venues} from './damage'
import {animate,effects,soundOn} from './show'
import {display,setup} from './hud'
const $=s=>document.querySelector(s), canvas=$('#stage')
const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.04,190)
let renderer
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}
catch(e){$('#load').textContent='WebGL 2 unavailable. Enable hardware acceleration and reopen in Chrome or Edge.';throw e}
const models=roster.map((_,i)=>[fighter(i),fighter(i,true)])
for(const m of models.flat()){m.root.visible=false;scene.add(m.root)}
scene.add(new T.HemisphereLight(0xffffff,0xffcfbb,1.95))
const key=new T.DirectionalLight(0xfff4dc,2.08)
key.position.set(3,5,5);scene.add(key)
renderer.setSize(192,192,false)
const portraits=models.map(pair=>pair.map(m=>{
 m.root.visible=true
 pose(m,{...body(),time:1,heading:-.28,x:0,z:0},true)
 const h=m.root.scale.x
 cam.position.set(0,h*1.74,h*1.42);cam.lookAt(0,h*1.71,0)
 renderer.render(scene,cam);m.root.visible=false
 return canvas.toDataURL()
}))
scene.remove(key,scene.children.find(c=>c.isHemisphereLight))
renderer.localClippingEnabled=true
import {drill} from './drill'
const world=arena(scene),trail=drill(scene,$('#trail'))
let duel=false,m,camRange=0,lastFx=0,run=null,venue=0,difficulty=1
const props=market(scene)
$('#difficulty').onclick=()=>{
 difficulty=(difficulty+1)%3
 $('#difficulty').textContent='CPU · '+levels[difficulty]
}
$('#venue').onclick=()=>{
 venue=(venue+1)%3
 $('#venue').textContent=venues[venue]
}
function advance(){
 if(run&&m.end)next(run)
 reset()
}
function finish(){
 if(!m.end||!run||m.reported)return
 m.reported=true
 result(run,m)
 const key='kv-cup-'+run.level
 let best=0
 try{
  best=Number(localStorage.getItem(key))||0
  if(run.complete&&run.score>best)localStorage.setItem(key,best=run.score)
 }catch{}
 if(run.complete)$('#result strong').textContent='CUP CHAMPION'
 $('#result p').textContent+='  •  '+run.score+' PTS'+(best?'  •  BEST '+best:'')
 $('#again').textContent=(run.complete?'NEW CUP':run.banked?'NEXT FIGHT':'RETRY')+'　 R'
}
const fx=effects(scene)
setup()
function race(){
 duel=false
 reset();trail.start();$('#race').textContent='STOP'
}
$('#race').onclick=()=>{if($('#race').textContent==='STOP')reset();else race()}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const choices=[0,0,0,0],buttons=[],swatches=[...document.querySelectorAll('#colors button')]
let id=0,player,rival,p,q,yaw,pitch,zoom,locked,playing=false,t=1,turn=-.27
let held={},once={},stickX=0,stickY=0,drag=null
const clear=()=>{held={};once={};stickX=stickY=0;drag=null;$('#pad i').style.transform='';$('[data-key="ShiftLeft"]').classList.remove('active')}
function reset(){
 trail.stop();$('#race').textContent='DRILL'
 clear();p=body();q=body(1);yaw=.32;pitch=.25;zoom=5.7;locked=duel;mode()
 const stage=run?.stage??venue
 m=duel?match(p,q,id,true,stage,run?Math.min(2,difficulty+stage):difficulty):null
 if(duel){
  rival.root.visible=false;rival=models[q.id][0];rival.root.visible=true
  $('#round').textContent=(run?'CUP '+(stage+1)+'/3  •  '+run.score+' PTS  /  ':'')+venues[stage]+'  /  '+levels[m.level]
  $('#again').textContent='REMATCH　 R'
 }
 camRange=0;fx.reset()
 $('#hud').classList.toggle('duel',duel);$('#match').hidden=!duel
 $('#result').hidden=true;$('#call').textContent='';$('#hits').textContent=''
 if(duel)display(m,locked)
}
function mode(){$('#mode').textContent=locked?'LOCKED  /  '+roster[rival.id].name:'FREE TRAINING'}
function select(n){
 id=(n+4)%4
 for(const m of models.flat())m.root.visible=false
 player=models[id][choices[id]];rival=models[(id+1)%4][0]
 player.root.visible=true;rival.root.visible=playing
 const r=roster[id]
 $('h1').textContent=$('#plate strong').textContent=r.name
 $('#plate img').src=portraits[id][choices[id]]
 $('#index').textContent='0'+(id+1)+' / 04'
 $('#bio').textContent=r.title+'   •   '+r.style+'   /   '+r.place
 buttons.forEach((b,i)=>{b.classList.toggle('on',id===i);b.firstChild.src=portraits[i][choices[i]]})
 swatches.forEach((b,i)=>{b.classList.toggle('on',choices[id]===i);b.style.background=new T.Color(i?r.alt:r.main).getStyle()})
 turn=-.27
}
roster.forEach((r,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img alt=""><span>'+r.name+'</span>'
 b.style.background='linear-gradient(145deg,'+new T.Color(r.main).getStyle()+',#25172a)'
 b.onclick=()=>select(i);$('section').append(b);buttons.push(b)
})
swatches.forEach((b,i)=>b.onclick=()=>{choices[id]=i;select(id)})
function start(go,fight=false,cup=false){
 run=cup?circuit(id,difficulty):null
 duel=go&&fight
 if(duel)soundOn()
 playing=go;$('#menu').hidden=go;$('#hud').hidden=$('#exit').hidden=!go
 select(id);reset();document.activeElement.blur()
}
start(false)
$('#enter').onclick=()=>start(true,true);$('#exit').onclick=$('#back').onclick=()=>start(false)
$('#again').onclick=advance
$('#cup').onclick=()=>start(true,true,true)
$('#practice').onclick=()=>start(true)
function guide(open){clear();$('#guide').hidden=!open;if(open)$('#close').focus();else document.activeElement.blur()}
$('#help').onclick=()=>guide(true);$('#close').onclick=()=>guide(false)
function press(k){
 held[k]=true
 if(k==='Tab'){locked=!locked;mode()}
 if(k==='KeyR')advance()
 if(k==='KeyT'&&!duel)race()
 const action={KeyJ:'light',KeyK:'heavy',KeyU:'bolt',KeyI:'power',KeyO:'ult',KeyV:'blink',KeyG:'fly',KeyL:'guard'}[k]
 if(action)once[action]=true
 if(k==='Space')once.jump=true
 if(k==='KeyQ')once.dash=true
 if(k==='KeyF')once.emote=true
}
window.onkeydown=e=>{
 if(!$('#guide').hidden){if(e.code==='Escape')guide(false);return}
 const k=e.code
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(['Space','Enter','Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(playing){if(k==='Escape')start(false);else press(k);return}
 if(k==='Enter'||k==='Space')start(true,true)
 if(k==='KeyP')start(true)
 if(k==='KeyA')start(true,true,true)
 if(k==='ArrowLeft'||k==='ArrowRight')select(id+(k==='ArrowRight'?1:-1))
 if(/^Digit[1-4]$/.test(k))select(+k[5]-1)
 if(k==='KeyC')swatches[1-choices[id]].click()
}
window.onkeyup=e=>held[e.code]=false
window.onblur=clear
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
canvas.onpointermove=e=>{
 if(drag?.pointerId!==e.pointerId)return
 const dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY
 if(playing){if(!locked)yaw+=dx*.007;pitch=clamp(pitch+dy*.005,.03,.88)}
 else turn+=dx*.013
 drag=e
}
canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.004,3.5,8)
const pad=$('#pad')
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(!pad.hasPointerCapture(e.pointerId))return
 const b=pad.getBoundingClientRect(),x=e.clientX-b.left-56,y=e.clientY-b.top-56,d=Math.max(39,Math.hypot(x,y))
 stickX=x/d;stickY=-y/d;$('#pad i').style.transform='translate('+stickX*39+'px,'+(-stickY*39)+'px)'
}
pad.onlostpointercapture=()=>{stickX=stickY=0;$('#pad i').style.transform=''}
for(const b of document.querySelectorAll('#actions button')){
 const k=b.dataset.key
 b.onpointerdown=e=>{
  if(k==='ShiftLeft'){held[k]=!held[k];b.classList.toggle('active',held[k]);return}
  b.setPointerCapture(e.pointerId);press(k)
 }
 b.onlostpointercapture=()=>held[k]=false
}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2200000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
}
window.onresize=resize;resize()
const keyVal=k=>held[k]?1:0
function tick(dt){
 t+=dt
 if(!playing)return
 const dx=q.x-p.x,dz=q.z-p.z
 if(locked)yaw+=delta(yaw,Math.atan2(dx,-dz))*(1-Math.exp(-11*dt))
 else yaw+=(keyVal('ArrowRight')-keyVal('ArrowLeft'))*dt*2.7
 pitch=clamp(pitch+(keyVal('ArrowDown')-keyVal('ArrowUp'))*dt,.03,.88)
 const f=keyVal('KeyW')-keyVal('KeyS')+stickY,r=keyVal('KeyD')-keyVal('KeyA')+stickX
 const s=Math.sin(yaw),c=Math.cos(yaw)
 const input={x:s*f+c*r,z:s*r-c*f,sprint:held.ShiftLeft||held.ShiftRight,crouch:held.KeyE,face:locked?Math.atan2(dx,dz):undefined,...once}
 if(duel){
  battle(m,{guard:held.KeyL,up:held.Space,...input},dt)
  once={}
  return
 }
 step(p,input,dt)
 once={}
 step(q,{face:Math.atan2(-dx,-dz)},dt);separate(p,q)
 trail.update(p,dt,yaw)
}
function draw(){
 const w=innerWidth,h=innerHeight,a=w/h,narrow=a<.8
 cam.clearViewOffset();cam.aspect=a
 if(!playing){
  pose(player,{...body(),time:t,x:0,z:0,heading:turn},true)
  cam.fov=34
  cam.position.set(0,1.25,narrow?7.7:4.55);cam.lookAt(0,1.07,0)
  cam.setViewOffset(w,h,narrow?0:-.17*w,narrow?.213*h:0,w,h)
 }else{
  pose(player,p);pose(rival,q)
  const s=Math.sin(yaw),c=Math.cos(yaw),y=1.13+p.y*.71
  cam.fov=(narrow?61:48)+p.sprint*4+p.lead*3
  const d=zoom*Math.cos(pitch),offset=narrow?.34:.76
  cam.position.set(p.x-s*d+c*offset,y+zoom*Math.sin(pitch),p.z+c*d+s*offset)
  cam.lookAt(p.x+s*.96+c*offset*.63,y,p.z-c*.96+s*offset*.63)
  $('#meter').style.transform='scaleX('+(1-p.cool/.85)+')'
  if(duel){
   animate(player,p);animate(rival,q)
   if(locked){
    const dist=Math.hypot(p.x-q.x,p.z-q.z)
    const theta=yaw+(narrow?.44:1.07)
    const range=Math.max(zoom*.78,3.45+dist*(narrow?1.04:.55)+Math.abs(p.y-q.y)*.68)
    const x=(p.x+q.x)/2,y0=1.06+(p.y+q.y)*.5,z=(p.z+q.z)/2
    cam.position.set(x-range*Math.sin(theta)*Math.cos(pitch),y0+range*Math.sin(pitch),z+range*Math.cos(theta)*Math.cos(pitch))
    cam.lookAt(x,y0,z);camRange=Math.max(0,range-dist*.53)
   }
   display(m,locked);finish()
   fx.update(m,Math.min(.075,t-lastFx),cam);lastFx=t
  }
 }
 cam.updateProjectionMatrix()
 const theme=duel?m.stage:playing?0:venue
 props(duel?m:{stage:theme,props:[]},cam)
 world.update(t,cam,duel&&locked?camRange:playing?zoom:0,theme);renderer.render(scene,cam)
}
let last=performance.now(),acc=0
function frame(now){
 if($('#guide').hidden){
  acc+=Math.min(.12,(now-last)/1000)
  while(acc>=1/120){tick(1/120);acc-=1/120}
  draw()
 }
 last=now;requestAnimationFrame(frame)
}
draw();$('#load').hidden=true
if(location.hash==='#test')window.inspectGame=()=>({p,q,id,choices,locked,playing,yaw,m,run,tri:renderer.info.render.triangles})
requestAnimationFrame(frame)
