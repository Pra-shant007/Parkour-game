import * as T from 'three'
import {body,step,separate,clamp,delta,damp} from './motion.mjs'
import {pose} from './pose'
import {fighter,roster} from './rig'
import {creatorPhotos} from './creator-data'
import {creatorHeads} from './faces'
import {voices} from './voices'
import {drill} from './drill'
import {arena} from './arena'
import {match,battle} from './fight'
import {circuit,levels,next,result} from './cup'
import {market} from './market'
import {venues} from './damage'
import {animate,effects,soundOn} from './show'
import {display,setup} from './hud'
import {controls} from './versus'
import {rooms} from './rooms'
import {storyMatch,narrative,chapters} from './story'
import {recorder,playback,recordScore} from './highlights'
const $=s=>document.querySelector(s), canvas=$('#stage')
const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.04,190)
let renderer
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}
catch(e){$('#load').textContent='WebGL 2 unavailable. Enable hardware acceleration and reopen in Chrome or Edge.';throw e}
async function boot(){
const voice=voices()
window.addEventListener('pointerdown',voice.unlock,{capture:true})
window.addEventListener('keydown',voice.unlock,{capture:true})
const textures={},loader=new T.TextureLoader()
await Promise.all(Object.entries(creatorPhotos).map(async ([name,url])=>{textures[name]=await loader.loadAsync(url)}))
const models=roster.map((_,i)=>[fighter(i),fighter(i,true),fighter(i,2)])
for(let j=0;j<3;j++){
 const kit=creatorHeads(T,new T.Group(),textures)
 kit.forEach((face,i)=>{
  const r=models[i][j]
  face.scale.setScalar(1.55);face.position.set(0,.028,.018)
  r.head.add(face);r.face=face
 })
}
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

const world=arena(scene),trail=drill(scene,$('#trail'))
let duel=false,m,camRange=0,lastFx=0,run=null,venue=0,difficulty=1
const props=market(scene)
let local=false,second=1,taps={},tape,clip=null,records=[],replayAngle=0
try{
 const saved=JSON.parse(localStorage.getItem('kv-records'))
 if(Array.isArray(saved))records=saved
}catch{}
const keysTable='<table><tr><th>LOCAL DUEL</th><th>PLAYER 1</th><th>PLAYER 2</th></tr>'+
 [['Move','W A S D','Arrow keys'],['Jump / Sprint','Space / L Shift','Enter / R Shift'],['Dodge / Duck','Q / E','. / slash'],['Strike / Heavy / Guard','F G H','J K L'],['Shot / Power / Ult','R T Y','U I O'],['Flight / Blink','Z X','N M']].map(row=>'<tr><td>'+row.join('</td><td>')+'</td></tr>').join('')+'</table>'
let chapter=null,progress=[0,0,0,0]
try{
 const saved=JSON.parse(localStorage.getItem('kv-story'))
 if(Array.isArray(saved))progress=progress.map((_,i)=>Number.isInteger(saved[i])&&saved[i]>=0&&saved[i]<=3?saved[i]:0)
}catch{}
function briefing(n){
 $('#heading').textContent=chapters[n]
 $('#detail').textContent=''
 const opponent=roster[(id+n+1)%4].name
 const thumb=document.createElement('img');thumb.src=portraits[(id+n+1)%4][n===2?2:0]
 $('#detail').append(thumb)
 $('#detail').insertAdjacentHTML('beforeend','<p><b>CHAPTER 0'+(n+1)+'　 /　 '+venues[n]+'</b></p><p>'+narrative(id,n,opponent)+'</p><p>'+roster[id].name+'　 VS　 '+opponent+'　 •　 '+(n===2?'BOSS':'DUEL')+'</p>')
 $('#launch').hidden=false;$('#launch').textContent='FIGHT'
 $('#panel').hidden=false
 $('#launch').onclick=()=>{$('#panel').hidden=true;start(true,true,false,false,n)}
}
$('#story').onclick=()=>briefing(progress[id]%3)
function panel(vs){
 $('#launch').textContent='START DUEL'
 $('#launch').onclick=()=>{$('#panel').hidden=true;start(true,true,false,true)}
 $('#panel').hidden=false;$('#launch').hidden=!vs
 $('#heading').textContent=vs?'LOCAL VERSUS':'FIGHTER RECORDS'
 const el=$('#detail')
 if(vs){
  if(second===id)second=(id+1)%4
  el.innerHTML='<p>P1　<b>'+roster[id].name+'</b>　　 /　　 '+venues[venue]+'</p> P2　'
  roster.forEach((r,i)=>{
   if(i===id)return
   const b=document.createElement('button')
   b.textContent=r.name;b.classList.toggle('chosen',second===i)
   b.onclick=()=>{second=i;panel(true)}
   el.append(b)
  })
  el.insertAdjacentHTML('beforeend',keysTable+'<p>One keyboard. Forward moves toward your rival. Esc leaves the duel.</p>')
 }else{
  el.innerHTML='<table><tr><th>FIGHTER</th><th>W</th><th>L</th><th>D</th><th>KO</th><th>BEST HIT</th><th>DMG</th></tr>'+
   roster.map((r,i)=>'<tr><td>'+r.name+'</td>'+['wins','losses','draws','kos','best','damage'].map(k=>'<td>'+(Number(records[i]?.[k])||0)+'</td>').join('')+'</tr>').join('')+'</table><p>Completed fights on this browser. Local versus counts both players. Best hit shows your longest combo.</p>'
 }
}
$('#versus').onclick=()=>panel(true)
$('#stats').onclick=()=>panel(false)
$('#dismiss').onclick=()=>$('#panel').hidden=true

function endClip(){
 clip=null;$('#cinema').hidden=true;$('#hud').classList.remove('replaying')
 fx.reset();clear()
}
$('#skip').onclick=endClip
$('#watch').onclick=()=>{
 if(!tape?.frames.length)return
 clear();fx.reset();clip=playback(tape.frames)
 const {p,q}=tape.frames[0]
 replayAngle=Math.atan2(q.x-p.x,p.z-q.z)
 $('#cinema').hidden=false;$('#hud').classList.add('replaying')
}
$('#difficulty').onclick=()=>{
 difficulty=(difficulty+1)%3
 $('#difficulty').textContent='CPU · '+levels[difficulty]
}
$('#venue').onclick=()=>{
 venue=(venue+1)%3
 $('#venue').textContent=venues[venue]
}
function advance(){
 if(net.active){net.again();return}
 if(chapter!==null&&m.end==='VICTORY'){
  const n=chapter+1;start(false)
  if(n<3)briefing(n)
  return
 }
 if(run&&m.end)next(run)
 reset()
}
function finish(){
 if(!m.end||m.reported)return
 if(m.story){
  m.reported=true
  if(m.end==='VICTORY'){
   progress[id]=Math.max(progress[id],chapter+1)
   try{localStorage.setItem('kv-story',JSON.stringify(progress))}catch{}
   $('#again').textContent=chapter===2?'EQUIP GOLD':'NEXT CHAPTER'
   if(chapter===2){
    choices[id]=2
    $('#result strong').textContent='CHAMPION'
    $('#result p').textContent=narrative(id,3)+' Gold outfit unlocked.'
   }
  }else $('#again').textContent='RETRY'
  return
 }
 if(!run)return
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
const choices=[0,0,0,0],buttons=[],swatches=[...document.querySelectorAll('#colors button:not(#story)')]
let id=0,player,rival,p,q,yaw,pitch,zoom,locked,playing=false,t=1,turn=-.27
let held={},once={},stickX=0,stickY=0,drag=null
const clear=()=>{held={};once={};stickX=stickY=0;drag=null;$('#pad i').style.transform='';$('[data-key="ShiftLeft"]').classList.remove('active')}
let friend,roomStage
const net=rooms({
 pick:()=>({id,skin:choices[id],stage:venue}),sound:soundOn,
 start(opponent,arena){
  friend=opponent;roomStage=arena
  $('#guide').hidden=true;start(true,true)
 },
 stop:()=>{ $('#guide').hidden=true;start(false) },
 ended:()=>!!m?.end,
 receive(data,apply){
  if(!m?.online||m.end)return
  if(!apply(m,data))return
  tape.capture(m,1/30)
  if(m.end)saveResult()
 }
})
function saveResult(){
 recordScore(records,m)
 try{localStorage.setItem('kv-records',JSON.stringify(records))}catch{}
}
function reset(){
 voice.reset()
 trail.stop();$('#race').textContent='DRILL'
 endClip();taps={};tape=duel?recorder():null
 $('#hud').classList.toggle('local',local)
 $('#dualHelp').innerHTML=local?keysTable:''
 clear();p=body();q=body(1);yaw=.32;pitch=.25;zoom=5.7;locked=duel;mode()
 const stage=net.active?roomStage:chapter??run?.stage??venue
 $('#latency').hidden=!net.active;$('#latency').textContent='ONLINE'
 m=duel?match(p,q,id,true,stage,run?Math.min(2,difficulty+stage):difficulty):null
 if(duel){
  if(chapter!==null)storyMatch(m)
  if(local){q.id=second;m.bot=false;m.local=true}
  let opponentSkin=m.boss?2:local?choices[q.id]:0
  if(net.active){
   m.online=true;m.bot=false;q.id=friend.id;opponentSkin=friend.skin
   if(q.id===id&&opponentSkin===choices[id]){
    const alternate=(choices[id]+1)%2
    if(net.host)opponentSkin=alternate
    else{player.root.visible=false;player=models[id][alternate];player.root.visible=true}
   }
   if(!net.host){
    const startPos=body(1)
    Object.assign(p,startPos);Object.assign(q,body());yaw+=Math.PI
   }
  }
  rival.root.visible=false;rival=models[q.id][opponentSkin];rival.root.visible=true
  $('#round').textContent=(run?'CUP '+(stage+1)+'/3  •  '+run.score+' PTS  /  ':'')+venues[stage]+'  /  '+levels[m.level]
  $('#again').textContent=local?'REMATCH':'REMATCH　 R'
  if(local)$('#round').textContent='LOCAL VERSUS　 /　 '+venues[stage]
  if(net.active)$('#round').textContent='PRIVATE DUEL　 /　 '+venues[stage]
  if(m.story)$('#round').textContent=(m.boss?'BOSS　 /　 ':'CHAPTER 0'+(stage+1)+'　 /　 ')+chapters[stage]
 }
 camRange=0;fx.reset()
 $('#hud').classList.toggle('duel',duel);$('#match').hidden=!duel
 $('#result').hidden=true;$('#call').textContent='';$('#hits').textContent=''
 if(duel)display(m,locked)
 if(playing)voice.play(player,'intro',true)
}
function mode(){$('#mode').textContent=locked?'LOCKED  /  '+roster[rival.id].name:'FREE TRAINING'}
function select(n){
 id=(n+4)%4
 for(const m of models.flat())m.root.visible=false
 player=models[id][choices[id]];rival=models[(id+1)%4][0]
 player.root.visible=true;rival.root.visible=playing
 const r=roster[id]
 $('h1').textContent=$('#plate strong').textContent=r.name
 $('h1').style.fontSize='calc(var(--u)*'+(r.name.length>=12?5:r.name.length>=10?6.1:7.7)+')'
 $('#plate img').src=portraits[id][choices[id]]
 $('#index').textContent='0'+(id+1)+' / 04'
 $('#bio').textContent=r.title+'   •   '+r.style+'   /   '+r.place
 buttons.forEach((b,i)=>{b.classList.toggle('on',id===i);b.firstChild.src=portraits[i][choices[i]]})
 swatches.forEach((b,i)=>{b.classList.toggle('on',choices[id]===i);b.style.background=new T.Color(i?r.alt:r.main).getStyle()})
 swatches[2].hidden=progress[id]!==3
 swatches[2].style.background='#ffc538'
 $('#story').textContent=progress[id]===3?'★ REPLAY STORY':'★ STORY '+(progress[id]+1)+'/3'
 turn=-.27
}
roster.forEach((r,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img alt=""><span>'+r.name+'</span>'
 b.style.background='linear-gradient(145deg,'+new T.Color(r.main).getStyle()+',#25172a)'
 b.onclick=()=>{select(i);voice.play(player,'intro',true)};$('section').append(b);buttons.push(b)
})
swatches.forEach((b,i)=>b.onclick=()=>{choices[id]=i;select(id)})
function start(go,fight=false,cup=false,isLocal=false,n=null){
 if(!go&&net.active)net.close()
 chapter=n
 local=isLocal
 run=cup?circuit(id,difficulty):null
 duel=go&&fight
 if(duel)soundOn()
 playing=go;$('#menu').hidden=go;$('#hud').hidden=$('#exit').hidden=!go
 select(id);reset();document.activeElement.blur()
}
start(false)
$('#hear').onclick=()=>voice.play(player,'intro',true)
$('#enter').onclick=()=>start(true,true);$('#exit').onclick=$('#back').onclick=()=>start(false)
$('#again').onclick=advance
$('#cup').onclick=()=>start(true,true,true)
$('#practice').onclick=()=>start(true)
function guide(open){clear();taps={};$('#guide').hidden=!open;if(open)$('#close').focus();else document.activeElement.blur()}
$('#help').onclick=()=>guide(true);$('#close').onclick=()=>guide(false)
function press(k){
 held[k]=true
 if(local){taps[k]=true;return}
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
 if(net.visible){
  if(e.code==='Escape')net.close()
  if(e.code==='Enter'&&e.target===$('#roomCode'))$('#joinRoom').click()
  return
 }
 if(clip){if(e.code==='Escape')endClip();return}
 if(!$('#panel').hidden){if(e.code==='Escape')$('#dismiss').click();return}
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
 if(k==='KeyC')swatches[(choices[id]+1)%(progress[id]===3?3:2)].click()
}
window.onkeyup=e=>held[e.code]=false
window.onblur=()=>{clear();taps={}}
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
 if(!local)pitch=clamp(pitch+(keyVal('ArrowDown')-keyVal('ArrowUp'))*dt,.03,.88)
 const f=keyVal('KeyW')-keyVal('KeyS')+stickY,r=keyVal('KeyD')-keyVal('KeyA')+stickX
 const s=Math.sin(yaw),c=Math.cos(yaw)
 const input={x:s*f+c*r,z:s*r-c*f,sprint:held.ShiftLeft||held.ShiftRight,crouch:held.KeyE,face:locked?Math.atan2(dx,dz):undefined,...once}
 if(duel){
  if(m.end)return
  if(net.active){
   const keys={guard:held.KeyL,up:held.Space,...input}
   if(!net.host){net.input(keys);once={};return}
   battle(m,keys,dt,net.remote())
   net.broadcast(m,dt)
  }else if(local)battle(m,controls(0,held,taps,p,q),dt,controls(1,held,taps,q,p))
  else battle(m,{guard:held.KeyL,up:held.Space,...input},dt)
  taps={}
  tape.capture(m,dt)
  if(m.end)saveResult()



  once={}
  return
 }
 step(p,input,dt)
 once={}
 step(q,{face:Math.atan2(-dx,-dz)},dt);separate(p,q)
 const inDrill=trail.target.visible
 trail.update(p,dt,yaw)
 if(inDrill&&!trail.target.visible)voice.play(player,'mission',true)
}
function draw(){renderFrame(m,p,q)}
let faceTime=0
function renderFrame(m,p,q){
 const dt=Math.min(.12,t-faceTime);faceTime=t
 voice.update(player,playing?p:{time:t,run:0,air:0},dt,playing&&!clip&&!m?.end)
 if(duel)voice.update(rival,q,dt,!clip&&!m.end)
 if(!clip&&m?.end&&!m.spoken){
  m.spoken=true
  voice.play(m.end==='DEFEAT'?rival:player,'mission',true)
 }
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
   if(locked||clip){
    const dist=Math.hypot(p.x-q.x,p.z-q.z)
    const theta=clip?replayAngle+(narrow?.2:.79)+clip.position*(narrow?.43:.65):yaw+(narrow?.44:1.07)
    const range=Math.max(clip?4.7:zoom*.78,3.45+dist*(narrow?1.25:.55)+Math.abs(p.y-q.y)*.68)
    const x=(p.x+q.x)/2,y0=1.06+(p.y+q.y)*.5,z=(p.z+q.z)/2
    cam.position.set(x-range*Math.sin(theta)*Math.cos(pitch),y0+range*Math.sin(pitch),z+range*Math.cos(theta)*Math.cos(pitch))
    cam.lookAt(x,y0,z);camRange=Math.max(0,range-dist*.53)
   }
   if(!clip){display(m,locked);finish();tape.rendered();net.rendered()}
   fx.update(m,Math.min(.075,t-lastFx),cam);lastFx=t
  }
 }
 cam.updateProjectionMatrix()
 const theme=duel?m.stage:playing?0:venue
 props(duel?m:{stage:theme,props:[]},cam)
 world.update(t,cam,duel&&(locked||clip)?camRange:playing?zoom:0,theme);renderer.render(scene,cam)
}
let last=performance.now(),acc=0
function frame(now){
 if(clip){
  const dt=Math.min(.12,(now-last)/1000);t+=dt
  const snapshot=clip.update(dt)
  $('#cinema i').style.transform='scaleX('+Math.min(1,clip.position)+')'
  $('#rate').textContent=clip.position>.82?'SLOW MOTION':'LAST EXCHANGE'
  renderFrame(snapshot,snapshot.p,snapshot.q)
  if(clip.done)endClip()
 }else if($('#guide').hidden||net.active){
  acc+=Math.min(.12,(now-last)/1000)
  while(acc>=1/120){tick(1/120);acc-=1/120}
  draw()
 }
 last=now;requestAnimationFrame(frame)
}
draw();$('#load').hidden=true
if(location.hash==='#test')window.inspectGame=()=>({p,q,id,choices,locked,playing,yaw,m,run,tri:renderer.info.render.triangles})
requestAnimationFrame(frame)
}
boot().catch(e=>{$('#load').textContent='Could not load the fighters. Please reopen the game.';console.error(e)})
