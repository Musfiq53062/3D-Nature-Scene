import {mkdir,cp,writeFile} from 'node:fs/promises';
await mkdir('dist/vendor',{recursive:true});
for(const file of ['index.html','style.css','app.mjs','model.mjs','software.mjs'])await cp(file,'dist/'+file);
await cp('node_modules/three/build/three.module.js','dist/vendor/three.module.js');
await cp('node_modules/three/LICENSE','dist/vendor/LICENSE-three.txt');
await writeFile('dist/.nojekyll','');
console.log('Static browser demo ready: dist/');
