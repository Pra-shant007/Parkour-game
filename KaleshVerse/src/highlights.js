const copy=a=>({...a,action:a.action&&{...a.action}})
export function recorder(){
 const frames=[]
 let clock=0,next=0,events=[],seen=0
 return {
  capture(m,dt){
   clock+=dt
   if(m.events.length>seen)events.push(...m.events.slice(seen))
   seen=m.events.length
   if(clock<next&&!m.end)return
   next=clock+1/60-.0001
   frames.push({p:copy(m.p),q:copy(m.q),stage:m.stage,elapsed:m.elapsed,clock,
    shots:m.shots.map(s=>({...s})),props:m.props.map(o=>({...o})),events})
   events=[]
   if(frames.length>361)frames.shift()
  },
  rendered(){seen=0},
  frames
 }
}
export function playback(frames){
 let index=0,time=frames[0].clock,last=-1
 const end=frames.at(-1).clock
 return {
  get position(){return (time-frames[0].clock)/Math.max(.001,end-frames[0].clock)},
  get done(){return time>end+.55},
  update(dt){
   time+=dt*(time>end-1.1&&time<end?.43:1)
   while(index+1<frames.length&&frames[index+1].clock<=time)index++
   const events=[]
   while(last<index)events.push(...frames[++last].events)
   return {...frames[index],events}
  }
 }
}
export function recordScore(records,m){
 if(!m.end||m.scored)return
 m.scored=true
 for(const [a,b] of [[m.p,m.q],[m.q,m.p]]){
  if((m.bot||m.online)&&a===m.q)continue
  const entry=records[a.id]??={wins:0,losses:0,draws:0,kos:0,best:0,damage:0}
  entry[a.hp>b.hp?'wins':a.hp<b.hp?'losses':'draws']++
  if(!b.hp&&a.hp)entry.kos++
  entry.best=Math.max(entry.best,a.longest||0)
  entry.damage+=(b.maxHP||120)-b.hp
 }
}
