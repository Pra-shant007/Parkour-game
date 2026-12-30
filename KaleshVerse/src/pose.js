const S=Math.sin,C=Math.cos,PI=Math.PI
const sat=x=>Math.max(0,Math.min(1,x))
export function pose(r,p,show=false){
 const t=p.time,breath=S(t*2.5+r.id),walk=p.run*(1-p.air),dash=p.lead
 const duck=p.crouch*.92+p.land*.62+dash*.52
 const swing=S(p.phase),bounce=Math.abs(C(p.phase)),style=r.id
 const emote=sat(p.gesture*3)*sat((2.1-p.gesture)*4)
 const ready=(1-p.run)*(1-p.air)*(1-emote)*(1-p.crouch)
 const flip=p.flip?(.56-p.flip)/.56:0
 const spin=flip*2*PI
 r.root.position.set(p.x,p.y,p.z)
 r.root.rotation.y=p.heading
 const {hip,spine,neck,head}=r
 hip.position.set(.022*swing*walk,.986+breath*.006-.238*duck-.043*walk*bounce+.045*p.air,.004)
 hip.rotation.set(spin,.13*swing*walk+.24*ready,0)
 spine.rotation.set(.04+.24*p.sprint+.29*duck-.08*p.air+.015*breath,-.31*swing*walk-.63*ready,-p.lean+.035*walk*swing)
 neck.rotation.x=-spine.rotation.x*.54
 head.rotation.set(-.03+breath*.026-.07*dash,.39*ready+.12*S(t*1.4)*ready,.026*C(t*2))
 if(show){spine.rotation.y=-.35+.04*breath;head.rotation.y=.23+.13*S(t*.9)}
 const blink=(t+style*.34)%3.41
 for(const b of r.lids)b.scale.y=1-.95*sat(1-Math.abs(blink-.09)/.085)
 r.brows[0].position.y=.048+.009*emote
 r.brows[1].position.y=.048+.013*emote
 for(const {s,thigh,shin,foot,arm,fore,hand} of r.limbs){
  const u=s*swing*walk,back=Math.max(0,-s*C(p.phase))*walk
  const idle=s*ready
  const fold=back*(.6+.61*p.sprint)+p.air*(s===1?1.5:.85)+duck*1.37
  const knee=.22+.12*walk+fold
  thigh.rotation.set(-knee*.5-u*p.fwd*(.45+.36*p.sprint)-.19*idle-p.air*(s===1?.63:-.18),s*.12,s*(.135+.2*duck)+u*p.side*.57)
  shin.rotation.x=knee
  foot.rotation.set(-.5*knee+.24*back+.18*p.air+.26*u*p.fwd,s*.14,0)
  const guard=show?.32:1
  const a=ready*guard
  arm.rotation.set(.17+u*p.fwd*(.64+.32*p.sprint)+p.air*s*.84-.42*a+.44*dash,-s*(.21+.27*a),s*(.176+.1*back+.47*p.air+.07*breath+.16*a)-u*p.side*.45)
  fore.rotation.set(-.43-.72*walk-1.39*a-.33*p.air,0,-s*(.17+.13*a))
  hand.rotation.set(.086,0,-s*.13)
  if(show){
   arm.rotation.x=.21-.36*(s===1?1:0)
   arm.rotation.z=s*(.23+.035*breath)
   fore.rotation.x=s===1?-1.95:-.32
   if(style===1&&s===-1){arm.rotation.z=-.62;fore.rotation.z=.89;fore.rotation.x=-.72}
   if(style===2){arm.rotation.x=-.82;arm.rotation.y=-s*.44;fore.rotation.x=s===1?-1.68:-1.39;fore.rotation.z=-s*.49}
   if(style===3&&s===1){arm.rotation.x=-.68;arm.rotation.z=.69;fore.rotation.x=-1.85}
  }
  if(emote){
   let target=[s===1?-2.75:.4,-1.32,-.75,s===1?-1.3:.2][style]
   arm.rotation.x+=(target-arm.rotation.x)*emote
   arm.rotation.z+=s*emote*[.19,1.16,.6,.41][style]
   fore.rotation.x+=([-1.05,-.28,-2.12,-1.76][style]-fore.rotation.x)*emote
   head.rotation.x=-.23*emote
   spine.rotation.y=style===1?PI*(1-C((2.1-p.gesture)/2.1*PI)):-.22
  }
 }
 for(const [i,b] of r.tails.entries()){
  b.rotation.x=.23+p.wind*1.44+.14*S(t*6+i)+.32*p.air
  b.rotation.z=.12*S(t*5+i)+p.lean
 }
}
