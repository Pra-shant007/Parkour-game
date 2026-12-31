const buttons=['light','heavy','dash','fly','power','blink','jump','bolt','ult','emote']
export function readInput(data,previous={}){
 const out={}
 for(const k of ['x','z'])out[k]=Number.isFinite(data[k])?Math.max(-1,Math.min(1,data[k])):0
 if(Number.isFinite(data.face))out.face=data.face
 for(const k of ['guard','crouch','sprint','up'])out[k]=!!data[k]
 for(const k of buttons)if(data[k]||previous[k])out[k]=true
 return out
}
export function takeInput(state){
 const result={...state}
 for(const k of buttons)delete state[k]
 return result
}
export function roomCode(){
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>alphabet[n%32]).join('')
}
export function parseCode(s){
 const c=s.trim().toUpperCase().replace(/[\s-]/g,'')
 return /^[A-HJ-NP-Z2-9]{16}$/.test(c)?c:null
}
export function validPick(x){
 return x&&Number.isInteger(x.id)&&x.id>=0&&x.id<4&&[0,1,2].includes(x.skin)
}
export function packet(m,events){
 return {type:'frame',p:m.q,q:m.p,elapsed:m.elapsed,time:m.time,
 end:m.end==='VICTORY'?'DEFEAT':m.end==='DEFEAT'?'VICTORY':m.end,
 props:m.props.map(o=>[o.hp,o.broken]),shots:m.shots,events:events.map(e=>({...e,enemy:!e.enemy}))}
}
const vector=o=>o&&[o.x,o.y,o.z].every(v=>Number.isFinite(v)&&Math.abs(v)<200)
function validBody(a,base){
 return vector(a)&&a.id===base.id&&Number.isFinite(a.hp)&&a.hp>=0&&a.hp<=120&&
 Object.keys(base).every(k=>typeof base[k]!=='number'||Number.isFinite(a[k]))&&
 (!a.action||['wind','age','duration'].every(k=>Number.isFinite(a.action[k])))
}
export function applyFrame(m,s){
 if(m.end||!validBody(s.p,m.p)||!validBody(s.q,m.q)||
 !Number.isFinite(s.time)||!Number.isFinite(s.elapsed)||s.elapsed<m.elapsed||
 !['','VICTORY','DEFEAT','DRAW'].includes(s.end)||
 !Array.isArray(s.props)||s.props.length!==m.props.length||!s.props.every(a=>Array.isArray(a)&&[0,1,2].includes(a[0])&&(a[1]===null||Number.isFinite(a[1])))||
 !Array.isArray(s.events)||s.events.length>48||!s.events.every(e=>vector(e)&&(!e.to||vector(e.to))&&Number.isFinite(e.size)&&typeof e.name==='string')||
 !Array.isArray(s.shots)||s.shots.length>32||!s.shots.every(vector))return false
 for(const key of ['p','q']){
  const a=m[key],data=s[key]
  for(const k of Object.keys(a))if(Object.hasOwn(data,k))a[k]=data[k]
  a.longest=data.longest||0
 }
 m.time=s.time;m.elapsed=s.elapsed;m.end=s.end;m.shots=s.shots
 m.events.push(...s.events)
 m.props.forEach((o,i)=>{[o.hp,o.broken]=s.props[i]})
 return true
}
