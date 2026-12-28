const fs=require('fs'),src=fs.readFileSync('game.js','utf8'),fx=fs.readFileSync('lighting.js','utf8')
const page=fs.readFileSync('index.html','utf8')
for(let lite of [false,true]){
let test=src.replace('let last=performance.now()', 'p.set(4.9,12,0);yaw=1.01;pitch=.22;heading=hero.rotation.y=-Math.PI/2;'+(lite?'qualitySwitch();':'')+'let last=performance.now()')
if(!lite)test=test.replace('requestAnimationFrame(frame)\n}',"keys.add('KeyW');tick(1/60);render();tick(1/60);render();keys.clear();requestAnimationFrame(frame)\n}")
let probe=fx.replace('oldCamera.value.copy(current)\nfor(let [obj',`oldCamera.value.copy(current)
if(elapsed.value>.01 && t>0.03 && t<0.04){
 let pix=new Uint16Array(motion.width*motion.height*4)
 renderer.readRenderTargetPixels(motion,0,0,motion.width,motion.height,pix)
 let samples=0
 for(let i=0;i<pix.length;i+=4)if(pix[i+2]&&Math.hypot(T.DataUtils.fromHalfFloat(pix[i]),T.DataUtils.fromHalfFloat(pix[i+1]))>.0006)samples++
 ui('error').textContent='Moving pixels '+samples
}
for(let [obj`)
fs.writeFileSync(lite?'lite-test.html':'motion-test.html',page.replace('src="game.js">','>'+test).replace('src="lighting.js">','>'+probe))
}


