import {runnerLines,runnerAudio,runnerReactions} from './creator-data'
import {speechEnvelope} from './envelope'
import {roster} from './rig'
import {animateFace} from './faces'
const bank=runnerLines.map((text,id)=>[{text,audio:runnerAudio[id]},...runnerReactions[id]])
export function voices(){
 const caption=document.querySelector('#quote'),toggle=document.querySelector('#voice')
 let ctx,active,enabled=true,until=0
 const cache=new Map(),next=new Map(),history=new Map()
 function unlock(){
  if(!window.AudioContext)return
  ctx??=new AudioContext()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 async function decode(line){
  if(!cache.has(line))cache.set(line,ctx.decodeAudioData(Uint8Array.from(atob(line.audio),c=>c.charCodeAt(0)).buffer)
   .then(buffer=>({buffer,sample:speechEnvelope(buffer)})))
  return cache.get(line)
 }
 function stop(){
  const old=active;active=null
  if(old?.node){old.node.onended=null;old.node.stop();old.node.disconnect()}
  caption.hidden=true
 }
 function reset(){stop();history.clear();until=0}
 function play(r,kind='intro',force=false){
  if(!enabled||!r)return
  const now=performance.now()
  if(!force&&(active||now<until))return
  const lines=kind==='intro'?[bank[r.id][0]]:bank[r.id].filter(l=>l.events?.includes(kind))
  if(!lines.length)return
  const key=r.id+kind,n=next.get(key)||0,line=lines[n%lines.length]
  next.set(key,n+1);stop()
  const ticket=active={r,line}
  caption.textContent=roster[r.id].name+'　•　'+line.text
  caption.hidden=false
  const end=()=>{
   if(active!==ticket)return
   ticket.node?.disconnect();active=null;until=performance.now()+950
   setTimeout(()=>{if(!active)caption.hidden=true},450)
  }
  if(!ctx){setTimeout(end,2300);return}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  decode(line).then(({buffer,sample})=>{
   if(active!==ticket)return
   const node=ctx.createBufferSource()
   node.buffer=buffer;node.connect(ctx.destination);node.onended=end
   Object.assign(ticket,{node,start:ctx.currentTime,sample})
   node.start()
   if(location.hash==='#test')window.lastVoice={id:r.id,kind,text:line.text}
  }).catch(()=>setTimeout(end,1700))
 }
 function update(r,a,dt,observe){
  if(observe){
   const last=history.get(r)
   let due=last?.due
   if(last){
    if(a.hp<last.hp)play(r,'fall')
    else if(a.jumps>last.jumps){
     if(a.jumps===2){due=0;play(r,'double')}
     else due=a.time+.34
    }else if(due&&a.time>=due){due=0;play(r,'jump')}
    else if(a.gesture>last.gesture||a.specialCD>last.special||a.hits>=3&&a.hits>last.hits)play(r,'stunt')
   }
   history.set(r,{due,hp:a.hp,jumps:a.jumps,gesture:a.gesture,special:a.specialCD,hits:a.hits})
  }
  const sample=active?.r===r&&active.sample?active.sample(ctx.currentTime-active.start):null
  animateFace(r.face,r.id,a.time,dt,sample,Math.max(a.run,a.air,a.stun?1:0))
 }
 toggle.onclick=()=>{
  unlock();enabled=!enabled;stop()
  toggle.textContent=enabled?'VOICE ON':'VOICE OFF'
 }
 if(location.hash==='#test')window.testClips=async()=>{
  unlock()
  return Promise.all(bank.flat().map(async line=>{
   const {buffer,sample}=await decode(line)
   let max=0
   for(let i=0;i<buffer.duration;i+=.025)max=Math.max(max,sample(i)[0])
   return {duration:buffer.duration,max}
  }))
 }
 return {update,play,unlock,reset}
}
