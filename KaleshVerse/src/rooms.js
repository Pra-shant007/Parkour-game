import {Peer} from 'peerjs'
import {parseCode,roomCode,validPick,packet,applyFrame,readInput,takeInput} from './wire.js'
import {roster} from './rig'
import {venues} from './damage'
const $=s=>document.querySelector(s)
const prefix='kalesh-duel-v1-'
export function rooms(api){
 const modal=$('#rooms'),status=$('#netStatus'),code=$('#roomCode'),copy=$('#copyRoom')
 const lobby=$('#lobby'),invite=$('#invite'),approval=$('#approve')
 let peer,link,timer,heartbeat,host,active=false,opponent,mine,arena,ready,requested
 let state={},pending=[],count=0,seen=0,previous='',stamp=0,rx=0,round=0,sendClock=0
 function show(message='Create a private room or paste your friend’s code.'){
  modal.hidden=false;lobby.hidden=false;invite.hidden=approval.hidden=true
  status.textContent=message;code.value=''
  const pick=api.pick()
  $('#netName').textContent=roster[pick.id].name+'　 /　 '+venues[pick.stage]
 }
 function close(){
  const old=peer;peer=null;active=false
  clearTimeout(timer);clearInterval(heartbeat)
  if(link?.open)send({type:'bye'})
  link=null;old?.destroy();modal.hidden=true
 }
 function lost(reason){
  if(!peer)return
  const was=active
  close()
  if(was)api.stop()
  show(reason)
 }
 function send(msg){
  if(link?.open)link.send(msg)
 }
 function begin(){
  ready=requested=false;state={};pending=[];count=seen=sendClock=0;previous='';stamp=0
  active=true;modal.hidden=true
  api.start(opponent,arena,host)
 }
 function again(){
  if(!active||!api.ended())return
  ready=true;send({type:'again',round})
  $('#again').textContent='WAITING FOR FRIEND'
  rematch()
 }
 function rematch(){
  if(host&&ready&&requested){
   send({type:'restart',round:++round});begin()
  }
 }
 function startHost(){
  if(!link?.open||!opponent||active)return
  round=1
  send({type:'begin',round,opponent:mine,stage:arena})
  begin()
 }
 function onData(data){
  if(!data||typeof data!=='object')return
  rx=performance.now()
  if(data.type==='bye')return lost('Your friend left. Create or join a new room.')
  if(data.type==='deny')return lost('Room full or request declined.')
  if(data.type==='ping')return send({type:'pong',at:data.at})
  if(data.type==='pong'&&Number.isFinite(data.at)){
   if(active)$('#latency').textContent=Math.max(0,Math.round(rx-data.at))+' ms'
   return
  }
  if(!active){
   if(host&&data.type==='join'&&validPick(data.pick)&&!opponent){
    opponent=data.pick
    status.textContent=roster[opponent.id].name+' wants to join. Check the same player number with your friend • '+link.peer.slice(-5)
    approval.hidden=false
   }else if(!host&&data.type==='begin'&&validPick(data.opponent)&&[0,1,2].includes(data.stage)){
    opponent=data.opponent;arena=data.stage;round=1;begin()
   }
   return
  }
  if(!host&&data.type==='restart'&&ready&&data.round===round+1){round++;begin();return}
  if(data.round!==round)return
  if(data.type==='again'){
   requested=true
   if(!ready)$('#again').textContent='ACCEPT REMATCH'
   rematch()
  }
  if(host&&data.type==='input'&&data.keys)state=readInput(data.keys,state)
  if(!host&&data.type==='frame')api.receive(data,applyFrame)
 }
 function attach(c){
  if(link||!host&&c.peer!==prefix+code.value){
   c.on('open',()=>{c.send({type:'deny'});setTimeout(()=>c.close(),300)})
   return
  }
  link=c
  const fail=()=>{if(link===c)lost('Connection closed. Check the network and try again.')}
  c.on('close',fail);c.on('error',fail)
  c.on('data',data=>{if(link===c)onData(data)})
  clearTimeout(timer);timer=setTimeout(fail,24000)
  c.on('open',()=>{
   if(link!==c)return
   clearTimeout(timer);rx=performance.now()
   heartbeat=setInterval(()=>{
    if(performance.now()-rx>18000)return lost('Connection timed out. Reopen a room to play again.')
    send({type:'ping',at:performance.now()})
   },2000)
   if(!host){
    send({type:'join',pick:mine})
    status.textContent='Waiting for host approval. Your player number • '+peer.id.slice(-5)
   }
  })
 }
 function connect(create){
  const key=create?roomCode():parseCode(code.value)
  if(!key){status.textContent='Enter the 16-character room code.';return}
  if(peer)return
  api.sound()
  host=create;mine=api.pick();arena=mine.stage;opponent=null
  code.value=key;lobby.hidden=true;invite.hidden=true
  status.textContent='Connecting…'
  const config=location.hash==='#test'&&location.search==='?loopback'?
   {host:'127.0.0.1',port:19038,path:'/duel',secure:false,config:{iceServers:[]}}:{secure:true}
  const source=peer=new Peer(host?prefix+key:'kv-guest-'+roomCode(),config)
  timer=setTimeout(()=>lost('Could not connect. Check the room code and network.'),24000)
  source.on('open',()=>{
   if(peer!==source)return
   if(host){
    clearTimeout(timer);invite.hidden=false
    $('#secret').value=key;copy.textContent='COPY CODE'
    status.textContent='Room open. Share this code privately. Keep this window open.'
   }else attach(source.connect(prefix+key,{serialization:'json',reliable:true}))
  })
  source.on('connection',c=>{if(peer===source&&host)attach(c);else c.close()})
  source.on('call',c=>c.close())
  source.on('error',e=>{
   if(peer!==source||link?.open)return
   lost(e.type==='peer-unavailable'?'Room not found. Check the code or ask your host to reopen it.':'Could not connect to the room service. Check your internet connection.')
  })
  source.on('disconnected',()=>{if(peer===source&&!link?.open)lost('Room service disconnected. Please retry.')})
 }
 $('#online').onclick=()=>show()
 $('#createRoom').onclick=()=>connect(true)
 $('#joinRoom').onclick=()=>connect(false)
 $('#leaveRoom').onclick=close
 $('#accept').onclick=startHost
 $('#decline').onclick=()=>{
  const old=link;send({type:'deny'});link=null;opponent=null;clearInterval(heartbeat)
  setTimeout(()=>old?.close(),300)
  approval.hidden=true;status.textContent='Request declined. Waiting for your friend.'
 }
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText($('#secret').value);copy.textContent='COPIED'}
  catch{$('#secret').select();copy.textContent='PRESS CTRL+C'}
 }
 window.addEventListener('pagehide',close)
 return {
  get active(){return active},get host(){return host},get visible(){return !modal.hidden},
  close,again,
  input(keys){
   const now=performance.now(),str=JSON.stringify(keys)
   if(previous!==str||now-stamp>90){
    send({type:'input',round,keys});previous=str;stamp=now
   }
  },
  remote(){return takeInput(state)},
  rendered(){seen=0},
  broadcast(m,dt){
   if(m.events.length>seen)pending.push(...m.events.slice(seen))
   seen=m.events.length
   sendClock+=dt
   if(sendClock<1/30&&!m.end)return
   if(link?.dataChannel?.bufferedAmount>65536&&!m.end)return
   sendClock=0;send({...packet(m,pending.slice(-48)),round});pending=[]
  }
 }
}
