const vm=require('vm'),fs=require('fs'),assert=require('assert')
const code=fs.readFileSync('classic.html','utf8').split('<script>')[1].split('</script>')[0]
let el={getContext:()=>new Proxy({},{get:()=>()=>el}),addColorStop(){}}
vm.runInNewContext(code+`
draw()
for(let i=0;i<5;i++){press('Digit'+(i+1));assert.equal(style,i);draw()}
press('KeyD')
let tested=false
for(let i=0;i<10000&&!won;i++){
let b=roofs.find(b=>p.x>=b.x-9&&p.x<b.x+b.w+9)
if(p.ground&&b&&b.i<20&&b.x+b.w-p.x<28)press('Space')
if(cp===5&&!tested){
keys.delete('KeyD');p.x=roofs[5].x+roofs[5].w+40;p.v=0
for(let j=0;j<100;j++)step(1/120)
assert.equal(p.x,roofs[5].x+72);tested=true;press('KeyD')
}
step(1/120)
if(i%100===0)draw()
}
console.log({won,elapsed,cp,falls,coins:coins.filter(a=>a.got).length,x:p.x})
assert(won&&tested&&falls===1);draw();press('KeyR');assert(!won&&!started&&!cp)
press('Space');step(.05);press('Space');step(.01);assert(!p.extra&&p.vy<0)
press('KeyP');let y=p.y;step(.1);assert.equal(y,p.y)
`,{document:{querySelector:()=>el,getElementById:()=>({}),querySelectorAll:()=>[]},matchMedia:()=>({matches:false}),onkeydown:null,onkeyup:null,onblur:null,performance,requestAnimationFrame(){},console,assert})

