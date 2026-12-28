const fs=require('fs'),read=f=>JSON.stringify(fs.readFileSync('node_modules/three/build/three.'+f+'.js','utf8'))
fs.writeFileSync('three.js',`// Three.js MIT — see THREE-LICENSE.txt
const moduleURL=text=>URL.createObjectURL(new Blob([text],{type:"text/javascript"}))
const engine=import(moduleURL(${read('module')}.replaceAll('./three.core.js',moduleURL(${read('core')}))))`)
