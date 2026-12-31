const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')+(p==='src/style.css'?['duel','versus'].map(f=>fs.readFileSync('src/'+f+'.css','utf8')).join(''):'')
const js=require('esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,target:'es2020',legalComments:'inline'}).outputFiles[0].text
const fonts=['barlow-condensed','barlow'].map((font,i)=>{
 const data=fs.readFileSync('node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+(i?'700-normal':'900-italic')+'.woff2')
 return '@font-face{font-family:'+(i?'bodytype':'title')+';src:url(data:font/woff2;base64,'+data.toString('base64')+')}'
}).join('')
fs.writeFileSync('index.html',read('src/layout.html').replace('/*style*/',()=>fonts+read('src/style.css')).replace('/*bundle*/',()=>js.replace(/<\/script/gi,'<\\/script')))
const licenses=['three','peerjs','peerjs-js-binarypack','webrtc-adapter','sdp','eventemitter3','@msgpack/msgpack','@fontsource/barlow','@fontsource/barlow-condensed']
fs.writeFileSync('THIRD_PARTY.txt',licenses.map(p=>p+'\n'+read('node_modules/'+p+'/LICENSE'+(p==='webrtc-adapter'?'.md':''))).join('\n\n'))
