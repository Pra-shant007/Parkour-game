export function speechEnvelope(buffer){
 const rate=buffer.sampleRate,samples=buffer.getChannelData(0)
 const frames=[],step=rate/100
 for(let k=0;k*step<samples.length;k++){
   let power=0,high=0,low=0,last=0
   const a=Math.max(0,Math.floor((k-1)*step)),b=Math.min(samples.length,Math.ceil((k+1.5)*step))
   const alpha=1-Math.exp(-2*Math.PI*950/rate)
   for(let i=a;i<b;i++){
     const v=samples[i]
     last+=alpha*(v-last);power+=v*v;low+=last*last;high+=(v-last)**2
   }
   frames.push([Math.sqrt(power/(b-a)),high/(power+1e-9),low/(power+1e-9)])
 }
 const sorted=frames.map(f=>f[0]).sort((a,b)=>a-b)
 const peak=Math.max(.001,sorted[Math.floor(sorted.length*.93)]||0)
 return t=>{
   const i=Math.floor(t*100)
   if(i<0||i>=frames.length)return [0,0,0,0]
   let energy=0,bright=0,deep=0
   for(let j=-2;j<=4;j++){
     const f=frames[i+j];if(!f)continue
     energy+=f[0];bright+=f[1]*f[0];deep+=f[2]*f[0]
   }
   bright/=energy+1e-8;deep/=energy+1e-8
   const v=Math.min(1,Math.max(0,energy/(7*peak)-.045))**.65
   return [v*(.91-.48*bright)-.42*(1-v)**4,v*Math.max(0,deep-.48)*1.26,.05+.55*v,v*bright]
 }
}

