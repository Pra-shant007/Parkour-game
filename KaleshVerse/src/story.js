export const chapters=['THE INVITATION','CUT STRING','LAST LIGHT']
const motives=[
 'Raahi wants the rooftop gym to stay open. The prize money would cover a year of rent.',
 'Tara promised her students a place to train through the monsoon. An old gym above the market could be theirs.',
 'Veer returns to the roof where he lost his first match. The old coach has one last lesson for him.',
 'Nova follows a pirate radio broadcast across the rooftops. Whoever wins tonight gets the microphone.'
]
const finales=[
 'At sunrise Raahi hands the landlord twelve months of rent. The gym doors stay open.',
 'Tara unlocks the gym. The first drops of rain land just as her students step inside.',
 'Veer bows to his old coach. Tomorrow he will teach the first class on this roof.',
 'Nova turns on the transmitter. Across Delhi, kids hear an invitation to join the next rooftop league.'
]
export function narrative(id,chapter,opponent){
 return [
  motives[id]+' A folded challenge waits at the spice stall. Beat '+opponent+' to earn the first half of a map.',
  'The other half is tied to a kite. '+opponent+' caught it first. Win the terrace duel to reveal the midnight venue.',
  'The lights go out. '+opponent+' wears the golden crest of the rooftop champion. Jump, dodge or fly when the warning appears. At half health the champion attacks faster.',
  finales[id]
 ][chapter]
}
export function storyMatch(m){
 m.story=true
 if(m.stage===2){
  m.boss=true
  m.q.hp=m.q.maxHP=160
  m.p.fury=40
  m.pulse=5
 }
}
export function pulse(m,dt){
 if(!m.boss||!m.p.hp||!m.q.hp)return
 const {p,q}=m
 m.pulse-=dt
 if(q.hp<=80&&!m.enraged){
  m.enraged=true;m.level=Math.min(2,m.level+1);m.pulse=Math.min(m.pulse,2.3)
  m.events.push({type:'charge',name:'SECOND WIND',x:q.x,y:q.y+1,z:q.z,color:0xff9933,size:2})
 }
 if(m.pulse>0)return
 m.pulse=m.enraged?4.4:6.5
 const avoid=p.y>.48||p.dash>0||p.inv>0
 const loss=avoid?0:p.guard?4:12
 p.hp=Math.max(0,p.hp-loss)
 if(loss&&!p.guard){p.stun=.24;p.action=null}
 m.events.push({type:'quake',name:avoid?'EVADED':'PULSE  −'+loss,x:q.x,y:1,z:q.z,color:0xff6533,size:18})
}
