const fs=require('fs')
let loader=fs.readFileSync('node_modules/three/examples/jsm/loaders/HDRLoader.js','utf8').replace("import {","const {").replace("from 'three';","= T;").replace("export { HDRLoader };","return new HDRLoader()")
let files=['sunlight.hdr',...['brick','stone'].flatMap(x=>['Diffuse','Displacement','nor_gl','Rough'].map(y=>x+'_'+y+'.jpg'))]
fs.writeFileSync('lighting-assets.js','// Three.js HDRLoader MIT, see THREE-LICENSE.txt. Poly Haven CC0 materials.\nfunction hdrReader(T){'+loader+'}\nconst lightingData='+JSON.stringify(files.map(f=>fs.readFileSync(f).toString('base64'))))
