import {mkdir,cp,writeFile,readFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
// Version the module directory so a cached old JS dependency can never be
// combined with a new HTML release. The native project is outside this folder.
const sourceFiles=['style.css','app.mjs','model.mjs','software.mjs'];
const hash=createHash('sha256');
for(const path of ['index.html',...sourceFiles,'package-lock.json'])hash.update(await readFile(path));
const release=hash.digest('hex').slice(0,14),assetDir='assets/'+release;
await rm('dist',{recursive:true,force:true});
await mkdir('dist/'+assetDir+'/vendor',{recursive:true});
for(const file of sourceFiles)await cp(file,'dist/'+assetDir+'/'+file);
await cp('node_modules/three/build/three.module.js','dist/'+assetDir+'/vendor/three.module.js');
await cp('node_modules/three/LICENSE','dist/'+assetDir+'/vendor/LICENSE-three.txt');
const html=(await readFile('index.html','utf8')).replace('href="./style.css"','href="./'+assetDir+'/style.css"').replace('src="./app.mjs"','src="./'+assetDir+'/app.mjs"').replace('id="release">development','id="release">'+release.slice(0,8));
await writeFile('dist/index.html',html);
await writeFile('dist/.nojekyll','');
console.log('Static browser demo ready:',release);
