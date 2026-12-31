import {roster} from './rig'
import {powers} from './fight'
const $=s=>document.querySelector(s)
const commands={J:'Strike',K:'Heavy',L:'Guard',U:'Shot',I:'Power',O:'Ult',G:'Fly',V:'Blink'}
let callUntil=0
export function setup(){
 for(const el of document.querySelectorAll('.life'))el.innerHTML='<div></div><i></i><i></i><i></i><i></i>'
 for(const [key,label] of Object.entries(commands)){
  const button=document.createElement('button')
  button.className='combat';button.dataset.key='Key'+key;button.textContent=label
  $('#actions').prepend(button)
  const hint=document.createElement('span')
  hint.innerHTML='<b>'+key+'</b> '+label.toUpperCase()
  hint.id='hint'+key
  $('#moves').append(hint)
 }
}
export function display(m,locked){
 const {p,q}=m
 document.querySelectorAll('.life').forEach((el,i)=>{
  const a=i?q:p
  const tag=roster[a.id].name+'　'+a.hp+' HP　'+(m.online?i?'VS':'YOU':m.local?i?'P2':'P1':i?'CPU':locked?'LOCK':'FREE')
  if(el.firstChild.textContent!==tag)el.firstChild.textContent=tag
  const bars=[a.hp/(a.maxHP||120),a.ki/100,a.fury/100,a.armor/100]
  bars.forEach((v,j)=>el.children[j+1].style.transform='scaleX('+v+')')
 })
 $('#clock').textContent=Math.ceil(m.time)
 $('#warning').hidden=!m.boss||m.pulse>1.25||!!m.end
 if(!$('#warning').hidden)$('#warning').textContent='JUMP　 •　 PULSE IN '+m.pulse.toFixed(1)
 for(const [key,cd,cost,label] of [['I',p.specialCD,35,powers[p.id]],['V',p.blinkCD,20,'BLINK'],['U',p.boltCD,15,'SHOT'],['O',0,0,'ULT '+Math.floor(p.fury)+'%'],['G',0,p.flying?0:10,p.flying?'LAND':'FLY']]){
  const el=$('#hint'+key),btn=$('[data-key=Key'+key+']')
  const off=!!cd||p.ki<cost||(key==='O'&&p.fury<100)
  el.lastChild.textContent=' '+label+(cd?' '+cd.toFixed(1):'')
  el.classList.toggle('dim',off);btn.classList.toggle('dim',off)
  if(key==='O'){el.classList.toggle('ready',!off);btn.classList.toggle('ready',!off)}
 }
 for(const e of m.events)if(e.name){
  $('#call').textContent=e.name;callUntil=m.elapsed+.63
 }
 if(m.elapsed>callUntil)$('#call').textContent=''
 $('#hits').textContent=p.combo&&p.hits>1?p.hits+' HIT':''
 if(m.end&&$('#result').hidden){
  $('#result').hidden=false
  $('#result strong').textContent=m.local&&m.end!=='DRAW'?(p.hp>q.hp?'P1 WINS':'P2 WINS'):m.end
  $('#summary').textContent='BEST COMBO　 '+(p.longest||0)+'  /  '+(q.longest||0)+'　　 DAMAGE　 '+((q.maxHP||120)-q.hp)+'  /  '+(120-p.hp)
  $('#result p').textContent=(m.time?'KNOCKOUT':'TIME UP')+'　 /　 '+p.hp+'  –  '+q.hp
 }
}
