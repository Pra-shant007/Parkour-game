const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const live=process.argv.includes('--live')
const url=require('url').pathToFileURL(require('path').resolve('index.html')).href+(live?'':'?loopback')+'#test'
;(async()=>{
 let server,browser,pages=[]
 const errors=[]
 try{
  if(!live)await new Promise(resolve=>require('peer').PeerServer({host:'127.0.0.1',port:19038,path:'/duel'},s=>{server=s;resolve()}))
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
  async function open(){
   const page=await browser.newPage({viewport:{width:820,height:510},deviceScaleFactor:.55})
   pages.push(page)
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,160))})
   page.setDefaultTimeout(70000)
   await page.goto(url)
   await page.waitForFunction(()=>window.inspectGame)
   // Keep two simulated GPUs from starving browser timers during networking tests.
   await page.evaluate(()=>{
    const proto=WebGL2RenderingContext.prototype
    for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
     const draw=proto[k]
     proto[k]=function(...args){if(window.renderTest)return draw.apply(this,args)}
    }
   })
   await page.click('#online')
   return page
  }
  const get=page=>page.evaluate(()=>window.inspectGame())
  const [host,guest]=await Promise.all([open(),open()])
  const join=async(page,key)=>{
   await page.fill('#roomCode',key);await page.click('#joinRoom')
  }
  await join(guest,'short')
  assert.match(await guest.innerText('#netStatus'),/16-character/)
  await host.click('#createRoom')
  await host.waitForSelector('#secret')
  const secret=await host.inputValue('#secret')
  assert.equal(secret.length,16)
  await join(guest,secret.toLowerCase())
  await host.waitForSelector('#accept')
  console.log(live?'Public signaling connected':'Local signaling connected')
  await host.click('#accept')
  await guest.waitForFunction(()=>inspectGame().m?.online&&inspectGame().m.elapsed>0)
  assert.equal((await get(host)).q.id,(await get(guest)).p.id)
  const third=await browser.newPage()
  await third.addScriptTag({path:'node_modules/peerjs/dist/peerjs.min.js'})
  const rejection=await third.evaluate(({live,secret})=>new Promise(resolve=>{
   const peer=new Peer(live?{secure:true}:{host:'127.0.0.1',port:19038,path:'/duel',secure:false,config:{iceServers:[]}})
   peer.on('open',()=>{
    const conn=peer.connect('kalesh-duel-v1-'+secret,{serialization:'json',reliable:true})
    conn.on('data',data=>resolve(data.type))
   })
   peer.on('error',e=>resolve(e.type));setTimeout(()=>resolve('timeout'),24000)
  }),{live,secret})
  assert.equal(rejection,'deny')
  await third.close()
  console.log('Room capacity checked')
  console.log('Guest attacks')
  await guest.keyboard.press('u')
  await host.waitForFunction(()=>inspectGame().p.hp<120)
  await guest.waitForFunction(()=>inspectGame().q.hp<120)
  assert.equal((await get(host)).p.hp,(await get(guest)).q.hp)
  await host.waitForFunction(()=>!inspectGame().p.stun&&inspectGame().m.freeze<=0)
  console.log('Host attacks')
  await host.keyboard.press('u')
  await guest.waitForFunction(()=>inspectGame().p.hp<120)
  await host.waitForFunction(()=>!inspectGame().q.stun&&inspectGame().m.freeze<=0)
  console.log('Guest flies')
  await guest.keyboard.press('g')
  await host.waitForFunction(()=>inspectGame().q.flying)
  await guest.waitForFunction(()=>inspectGame().p.y>.3)
  await guest.keyboard.press('g')
  await host.waitForFunction(()=>inspectGame().q.grounded)
  console.log('Mirror fighters, both attack directions, flight and damage synchronized')
  await host.evaluate(()=>{window.renderTest=true})
  await host.waitForTimeout(720)
  await host.screenshot({path:'online.jpg',quality:90})
  await host.evaluate(()=>{window.renderTest=false})
  await host.evaluate(()=>{inspectGame().q.hp=0})
  await guest.waitForFunction(()=>inspectGame().m.end==='DEFEAT')
  assert.equal((await get(host)).m.end,'VICTORY')
  await guest.click('#again')
  await host.waitForFunction(()=>document.querySelector('#again').textContent.includes('ACCEPT'))
  await host.click('#again')
  await guest.waitForFunction(()=>inspectGame().p.hp===120&&!inspectGame().m.end)
  await guest.keyboard.press('Escape')
  await host.waitForFunction(()=>!inspectGame().playing&&!document.querySelector('#rooms').hidden)
  await host.click('#leaveRoom')
  assert.deepEqual(errors,[])
  console.log('Result, mutual rematch and room cleanup passed')
 }catch(e){
  for(const page of pages)if(!page.isClosed())console.error(await page.evaluate(()=>{
   const {p,q,m}=inspectGame()
   return [document.querySelector('#netStatus').textContent,p.hp,q.hp,p.ki,q.ki,p.y,q.y,m?.time,m?.end]
  }).catch(()=>'-'))
  throw e
 }finally{await browser?.close();server?.close()}
})().then(()=>process.exit(0),e=>{console.error(e.stack.slice(0,500));process.exit(1)})
