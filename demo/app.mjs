import * as THREE from './vendor/three.module.js';
import {makeSoftwareScene} from './software.mjs';
import {CAMERA_PRESETS,EXPERIENCES,WEATHER,lake,lakeDistance,mountainTerrain,trees,seeded,lighting,timeLabel,orbit,clamp,mix,smoothstep} from './model.mjs';
const el=id=>document.getElementById(id);let canvas=el('scene'),software=null;
const prefersReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEFAULT={hour:12,weather:'clear',...CAMERA_PRESETS.panorama,quality:"auto",tour:false,cycle:!prefersReduced,motion:!prefersReduced,aurora:false,wildlife:true};
let selectedExperience="alpine",resizeObserver=null,frameStarted=false;
let state={...DEFAULT},renderer,scene,camera,sky,water,sun,hemi,fill,terrain,treeFoliage,treeTrunks,rain,snow,birds,balloons;
let treeRecords=[],groundNormal=[],groundSnow=[],clock=0,last=0,lastFrame=0,lastSnow=-1,dirty=true,ready=false;
let weather={...WEATHER.clear};
const target=new THREE.Vector3(2,4,-9);
const skyVS=`
varying vec3 vDirection;
void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const skyFS=`
varying vec3 vDirection;
uniform vec3 uZenith,uHorizon,uSunColor,uSun;
uniform float uNight,uCloud,uTime,uAurora;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.03)*.27+noise(p*4.1)*.12+noise(p*8.1)*.04;}
void main(){
 vec3 d=normalize(vDirection),sunDir=normalize(uSun);
 float h=max(d.y,0.0);
 vec3 col=mix(uHorizon,uZenith,pow(h,.55));
 float a=dot(d,sunDir),moon=dot(d,-sunDir);
 col+=uSunColor*pow(max(a,0.0),18.0)*.21*(1.0-uNight);
 col+=uSunColor*smoothstep(.9987,.99975,a)*1.6*(1.0-uNight);
 float moonDisc=smoothstep(.9985,.99925,moon);
 float cut=smoothstep(.9986,.99925,dot(d,normalize(-sunDir+vec3(.035,.012,0.0))));
 col+=vec3(.72,.83,1.0)*max(moonDisc-cut,0.0)*uNight;
 vec2 stars=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.0,1.0)))*vec2(190.0,160.0);
 float star=step(.9925,hash(floor(stars)))*(1.0-smoothstep(.05,.21,length(fract(stars)-.5)));
 col+=vec3(.8,.9,1.0)*star*uNight*smoothstep(.025,.18,h)*1.3;
 vec2 uv=d.xz/max(.14,h+.20)*2.4+vec2(uTime*.016,0.0);
 float c=fbm(uv);
 float cover=smoothstep(.75-uCloud*.34,.92-uCloud*.22,c)*uCloud*smoothstep(.015,.12,h);
 vec3 cloudCol=mix(vec3(.065,.08,.12),vec3(.77,.85,.89),1.0-uNight);
 col=mix(col,cloudCol,cover*.83);
 float band=exp(-pow((h-(.28+.07*sin(d.x*12.0+uTime*.07)))*10.0,2.0));
 col+=vec3(.07,.65,.38)*band*(.5+.5*sin(d.z*38.0+uTime*.1))*uAurora*uNight*.48;
 gl_FragColor=vec4(col,1.0);
 #include <colorspace_fragment>
}`;
const waterVS=`varying vec3 vWorld;void main(){vec4 p=modelMatrix*vec4(position,1.0);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
const waterFS=`
varying vec3 vWorld;
uniform vec3 uSun,uSunColor,uHorizon,uFogColor;
uniform float uTime,uNight,uFog,uWind;
void main(){
 vec2 p=vWorld.xz;
 float wave=sin(p.x*.47+p.y*.17+uTime*1.3)+.4*sin(p.y*.73-p.x*.2-uTime*.9);
 vec3 n=normalize(vec3(.12*cos(p.x*.47+p.y*.17+uTime*1.3)*uWind,1.0,.10*cos(p.y*.73-p.x*.2-uTime*.9)));
 vec3 eye=normalize(cameraPosition-vWorld);
 float fresnel=pow(1.0-max(dot(n,eye),0.0),3.0);
 float spec=pow(max(dot(reflect(-normalize(uSun),n),eye),0.0),70.0)*(1.0-uNight);
 vec3 deep=mix(vec3(.025,.145,.16),vec3(.005,.02,.05),uNight);
 vec3 shallow=mix(vec3(.045,.28,.26),vec3(.02,.07,.10),uNight);
 vec3 c=mix(deep,shallow,.38+.12*wave);
 c=mix(c,uHorizon,fresnel*.67)+spec*uSunColor*.7;
 float fog=1.0-exp(-pow(uFog*length(cameraPosition-vWorld),2.0));
 gl_FragColor=vec4(mix(c,uFogColor,fog),.94);
 #include <colorspace_fragment>
}`;
function init(){
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!context)throw new Error('WebGL2 is not available');
 renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:false,preserveDrawingBuffer:true});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor('#283f59');
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x94bed2,.006);
 camera=new THREE.PerspectiveCamera(48,1,.1,750);
 const skyU={uZenith:{value:new THREE.Vector3()},uHorizon:{value:new THREE.Vector3()},uSun:{value:new THREE.Vector3()},uSunColor:{value:new THREE.Vector3()},uNight:{value:0},uCloud:{value:0},uTime:{value:0},uAurora:{value:0}};
 sky=new THREE.Mesh(new THREE.SphereGeometry(430,48,32),new THREE.ShaderMaterial({uniforms:skyU,vertexShader:skyVS,fragmentShader:skyFS,side:THREE.BackSide,depthWrite:false,fog:false}));
 sky.renderOrder=-100;scene.add(sky);
 hemi=new THREE.HemisphereLight(0xdceaff,0x314a37,2.0);sun=new THREE.DirectionalLight(0xffe4b4,2.6);fill=new THREE.AmbientLight(0x8bb9df,.28);scene.add(hemi,sun,fill);
 makeTerrain();makeWater();makeTrees();makeParticles();makeExtras();
 resizeObserver=new ResizeObserver(()=>{resize();dirty=true;});resizeObserver.observe(canvas.parentElement);
 resize();ready=true;el('engine-status').textContent='WebGL 2 · live';el('fallback').hidden=true;document.documentElement.dataset.renderer='ready';updateControls();render(true);startLoop();
}
function resize(){if(software){software.resize(state.quality);return;}const ratio=state.quality==="eco"?1:state.quality==="high"?Math.min(devicePixelRatio||1,2):Math.min(devicePixelRatio||1,1.5);if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);const r=canvas.parentElement.getBoundingClientRect();renderer.setSize(Math.max(1,Math.round(r.width)),Math.max(1,Math.round(r.height)),false);camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix();}
function makeTerrain(){
 const g=new THREE.PlaneGeometry(260,250,130,125);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,mountainTerrain(p.getX(i),p.getZ(i)));
 g.computeVertexNormals();const normals=g.attributes.normal;
 const low=new THREE.Color('#715c3f'),grass=new THREE.Color('#496b39'),dark=new THREE.Color('#2c4930'),rock=new THREE.Color('#6b7474'),snowcap=new THREE.Color('#cbd9df'),sand=new THREE.Color('#c5b388');
 const colors=new Float32Array(p.count*3),snowColors=new Float32Array(p.count*3);
 const rand=seeded(42);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=normals.getY(i);
  let col=grass.clone().lerp(dark,rand()*.45);
  if(lakeDistance(x,z)<1.10)col=sand.clone().lerp(low,rand()*.28);
  col.lerp(rock,smoothstep(5,21,y)*.8+(1-clamp(n,0,1))*.12);
  col.lerp(snowcap,smoothstep(27,41,y)*.94);
  col.multiplyScalar(.88+rand()*.25);
  colors.set([col.r,col.g,col.b],i*3);
  col.lerp(snowcap,clamp(.42+n*.48,0,.9));snowColors.set([col.r,col.g,col.b],i*3);
 }
 groundNormal=colors;groundSnow=snowColors;g.setAttribute('color',new THREE.BufferAttribute(colors.slice(),3));
 terrain=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,side:THREE.DoubleSide}));scene.add(terrain);
}
function makeWater(){
 // Circle rotated to x/z: use x,z scaling directly from unit geometry.
 const unit=new THREE.CircleGeometry(1,160);unit.rotateX(-Math.PI/2);unit.scale(lake.rx,1,lake.rz);
 const uniforms={uSun:{value:new THREE.Vector3()},uSunColor:{value:new THREE.Vector3()},uHorizon:{value:new THREE.Vector3()},uFogColor:{value:new THREE.Vector3()},uTime:{value:0},uNight:{value:0},uFog:{value:.008},uWind:{value:.6}};
 water=new THREE.Mesh(unit,new THREE.ShaderMaterial({uniforms,vertexShader:waterVS,fragmentShader:waterFS,side:THREE.DoubleSide,transparent:true,depthWrite:false}));water.position.set(lake.x,lake.level,lake.z);water.renderOrder=2;scene.add(water);
}
function makeTrees(){
 treeRecords=trees();el('tree-count').textContent=treeRecords.length.toLocaleString();
 const stump=new THREE.CylinderGeometry(.16,.27,1,6),cone=new THREE.ConeGeometry(1,1,7,1);
 const barkMat=new THREE.MeshStandardMaterial({color:0x75533a,roughness:1});
 const leafMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
 treeTrunks=new THREE.InstancedMesh(stump,barkMat,treeRecords.length);
 treeFoliage=new THREE.InstancedMesh(cone,leafMat,treeRecords.length*3);
 const obj=new THREE.Object3D(),a=new THREE.Color('#284f39'),b=new THREE.Color('#507c42');
 for(let i=0;i<treeRecords.length;i++){
  const t=treeRecords[i],h=t.height;
  obj.position.set(t.x,t.y+h*.26,t.z);obj.rotation.set(0,t.rotation,0);obj.scale.set(h*.64,h*.52,h*.64);obj.updateMatrix();treeTrunks.setMatrixAt(i,obj.matrix);
  for(let layer=0;layer<3;layer++){
   const radius=h*(.29-layer*.055),height=h*(.43-layer*.035);
   obj.position.set(t.x,t.y+h*(.51+layer*.18),t.z);obj.scale.set(radius,height,radius);obj.updateMatrix();treeFoliage.setMatrixAt(i*3+layer,obj.matrix);
   treeFoliage.setColorAt(i*3+layer,a.clone().lerp(b,t.color).multiplyScalar(.9+layer*.07));
  }
 }
 treeTrunks.instanceMatrix.needsUpdate=true;treeFoliage.instanceMatrix.needsUpdate=true;treeFoliage.instanceColor.needsUpdate=true;scene.add(treeTrunks,treeFoliage);
}
function makeParticles(){
 const rand=seeded(117),N=1000,positions=new Float32Array(N*3),lines=new Float32Array(N*6);
 for(let i=0;i<N;i++){positions[i*3]=(rand()-.5)*140;positions[i*3+1]=rand()*68;positions[i*3+2]=(rand()-.5)*140;}
 const snowG=new THREE.BufferGeometry();snowG.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=32;const cx=texCanvas.getContext('2d'),gr=cx.createRadialGradient(16,16,1,16,16,15);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.55,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=gr;cx.fillRect(0,0,32,32);
 const texture=new THREE.CanvasTexture(texCanvas);
 snow=new THREE.Points(snowG,new THREE.PointsMaterial({color:0xffffff,size:.55,map:texture,transparent:true,opacity:.85,depthWrite:false,alphaTest:.02}));snow.frustumCulled=false;snow.visible=false;
 const rainG=new THREE.BufferGeometry();rainG.setAttribute('position',new THREE.BufferAttribute(lines,3).setUsage(THREE.DynamicDrawUsage));
 rain=new THREE.LineSegments(rainG,new THREE.LineBasicMaterial({color:0xaecfe5,transparent:true,opacity:.58,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;
 scene.add(snow,rain);
}
function makeExtras(){
 const birdG=new THREE.BufferGeometry();birdG.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,0,-.12,.25,0,-.12,.25,1,0,0],3));
 const birdMat=new THREE.LineBasicMaterial({color:0x17232f});birds=new THREE.Group();for(let i=0;i<18;i++){const b=new THREE.LineSegments(birdG,birdMat);b.scale.setScalar(.65+(i%3)*.14);birds.add(b);}scene.add(birds);
 balloons=new THREE.Group();
 for(let i=0;i<3;i++){
  const group=new THREE.Group(),sphereG=new THREE.SphereGeometry(2.1,18,14);sphereG.scale(1,1.2,1);const colors=[0xb76749,0x518c9f,0xd5a24f];
  const sphere=new THREE.Mesh(sphereG,new THREE.MeshStandardMaterial({color:colors[i],roughness:.8}));group.add(sphere);
  const basket=new THREE.Mesh(new THREE.BoxGeometry(.85,.65,.85),new THREE.MeshStandardMaterial({color:0x8c5430}));basket.position.y=-3.25;group.add(basket);
  const lineG=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.35,-2.75,0),new THREE.Vector3(-.6,-1.9,0),new THREE.Vector3(.35,-2.75,0),new THREE.Vector3(.6,-1.9,0)]);
  group.add(new THREE.LineSegments(lineG,new THREE.LineBasicMaterial({color:0x8c6a49})));
  group.position.set(-35+i*20,24+i*5,-40-i*10);balloons.add(group);
 }
 scene.add(balloons);
}
function updateParticles(dt){
 const p=snow.geometry.attributes.position,lines=rain.geometry.attributes.position;
 const fall=weather.snow>.45?3.5:36,wind=weather.wind*2.0;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(state.motion){x+=wind*dt;y-=fall*dt;if(x>70)x=-70;if(y<mountainTerrain(x,z)-.5)y=65;}
  p.setXYZ(i,x,y,z);lines.setXYZ(i*2,x,y,z);lines.setXYZ(i*2+1,x-wind*.045,y+1.3,z);
 }
 p.needsUpdate=true;lines.needsUpdate=true;snow.visible=state.weather==='snow';rain.visible=state.weather==='rain'||state.weather==='storm';
}
function syncSnow(){
 const amount=state.weather==='snow'?1:0;
 if(Math.abs(amount-lastSnow)<.05)return;lastSnow=amount;
 const c=terrain.geometry.attributes.color;
 for(let i=0;i<c.array.length;i++)c.array[i]=mix(groundNormal[i],groundSnow[i],amount*.82);
 c.needsUpdate=true;
 treeFoliage.material.color.set(amount?0xe1eef7:0xffffff);
}
function updateScene(dt){
 const preset=WEATHER[state.weather];const speed=1-Math.exp(-5*Math.max(dt,.016));
 for(const key of ['cloud','fog','rain','snow','wind'])weather[key]=mix(weather[key],preset[key],speed);
 if(state.cycle&&state.motion)state.hour=(state.hour+dt*.085)%24;
 if(state.motion)clock+=dt;
 const l=lighting(state.hour),dir=new THREE.Vector3(...l.direction).normalize(),storm=state.weather==='storm'?0.52:1;
 const cloudDim=1-weather.cloud*.35,ambient=state.weather==='fog'?.78:cloudDim;
 const horizonVec=new THREE.Vector3(...l.horizon),sunVec=new THREE.Vector3(...l.sun);
 sky.position.copy(camera.position);const su=sky.material.uniforms;
 su.uZenith.value.set(...l.zenith);su.uHorizon.value.copy(horizonVec);su.uSun.value.copy(dir);su.uSunColor.value.copy(sunVec);su.uNight.value=l.night;su.uCloud.value=weather.cloud;su.uTime.value=clock;su.uAurora.value=state.aurora?1:0;
 scene.fog.color.setRGB(...l.horizon);scene.fog.density=weather.fog;
 sun.position.copy(dir).multiplyScalar(95);sun.color.setRGB(...l.sun);sun.intensity=(l.strength*2.5+.15)*cloudDim*storm;
 hemi.color.setRGB(...l.horizon);hemi.groundColor.setRGB(.14,.19,.15);hemi.intensity=(1.5*l.strength+.32)*ambient;fill.intensity=.15+.23*l.night;
 const wu=water.material.uniforms;wu.uSun.value.copy(dir);wu.uSunColor.value.copy(sunVec);wu.uHorizon.value.copy(horizonVec);wu.uFogColor.value.copy(horizonVec);wu.uTime.value=clock;wu.uNight.value=l.night;wu.uFog.value=weather.fog;wu.uWind.value=.7+weather.wind*.45;
 updateParticles(dt);syncSnow();birds.visible=balloons.visible=state.wildlife;
 birds.children.forEach((bird,i)=>{bird.position.set(((clock*5+i*4+90)%170)-70,17+i%4*2+Math.sin(clock*2+i)*1.2,-26-i%5*7);bird.rotation.set(0,-.45,Math.sin(clock*6+i)*.2);});
 balloons.children.forEach((b,i)=>{b.position.set(-38+i*22+Math.sin(clock*.08+i)*6,22+i*6+Math.sin(clock*.29+i)*1.3,-48-i*9);b.rotation.z=Math.sin(clock*.15+i)*.03;});
}
function render(force=false,dt=.016){
 if(!ready)return;
 if(state.tour&&state.motion)state.yaw+=dt*.12;
 if(software){
   if(state.cycle&&state.motion)state.hour=(state.hour+dt*.085)%24;
   if(state.motion)clock+=dt;
   software.draw(state,clock);
 }else{
   const p=orbit(state.yaw,state.pitch,state.distance,[target.x,target.y,target.z]);camera.position.set(...p);camera.lookAt(target);camera.updateMatrixWorld();
   updateScene(dt);renderer.render(scene,camera);
 }
 if(force){el('hour').value=state.hour;el('time-value').value=timeLabel(state.hour);el('clock-badge').textContent=timeLabel(state.hour);}
 else if(state.cycle){el('hour').value=state.hour;el('time-value').value=timeLabel(state.hour);el('clock-badge').textContent=timeLabel(state.hour);}
 document.documentElement.dataset.rendered='true';dirty=false;
}
function startLoop(){if(!frameStarted){frameStarted=true;requestAnimationFrame(tick);}}
function tick(now){const dt=Math.min(.06,(now-last)/1000||.016);if(document.hidden){last=now;requestAnimationFrame(tick);return;}if(now-lastFrame>=(software?110:state.quality==="eco"?50:30)){lastFrame=now;if(state.motion||dirty||Math.abs(weather.fog-WEATHER[state.weather].fog)>.0001)render(dirty,dt);last=now;}requestAnimationFrame(tick);}
function updateControls(){
 document.querySelectorAll('[data-experience]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.experience===selectedExperience)));
 document.querySelectorAll('[data-weather]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.weather===state.weather)));
 el('weather-badge').textContent=WEATHER[state.weather].label.toUpperCase();
 el('hour').value=state.hour;el('time-value').value=timeLabel(state.hour);el('clock-badge').textContent=timeLabel(state.hour);
 for(const k of ['cycle','motion','aurora','wildlife','tour'])el(k).checked=state[k];el('quality').value=state.quality;
 el('status').textContent=WEATHER[state.weather].label+' · '+timeLabel(state.hour)+' · '+(state.motion?'animation on':'paused');
 document.documentElement.dataset.weather=state.weather;document.documentElement.dataset.hour=timeLabel(state.hour);dirty=true;
 if(ready)render(true);
}
function setWeather(key){if(!WEATHER[key])return;selectedExperience=null;state.weather=key;weather={...WEATHER[key]};updateControls();}
document.querySelectorAll('[data-weather]').forEach(b=>b.addEventListener('click',()=>setWeather(b.dataset.weather)));
el('hour').addEventListener('input',()=>{selectedExperience=null;state.hour=Number(el('hour').value);state.cycle=false;updateControls();});
document.querySelectorAll('[data-hour]').forEach(b=>b.addEventListener('click',()=>{selectedExperience=null;state.hour=Number(b.dataset.hour);state.cycle=false;updateControls();}));
for(const k of ['cycle','motion','aurora','wildlife','tour'])el(k).addEventListener('change',()=>{state[k]=el(k).checked;if((k==='cycle'&&state.cycle)||(k==='tour'&&state.tour))state.motion=true;updateControls();});
for(const [id,fn] of Object.entries({left:()=>state.yaw-=.2,right:()=>state.yaw+=.2,closer:()=>state.distance=clamp(state.distance-10,40,210),farther:()=>state.distance=clamp(state.distance+10,40,210)}))el(id).addEventListener('click',()=>{fn();updateControls();});
document.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>{selectedExperience=null;Object.assign(state,CAMERA_PRESETS[b.dataset.camera]);state.tour=false;updateControls();}));
function chooseExperience(key){
 const preset=EXPERIENCES[key];if(!preset)return;
 selectedExperience=key;Object.assign(state,CAMERA_PRESETS[preset.camera],{weather:preset.weather,hour:preset.hour,aurora:preset.aurora,cycle:false,tour:false});
 weather={...WEATHER[state.weather]};updateControls();
}
document.querySelectorAll('[data-experience]').forEach(b=>b.addEventListener('click',()=>chooseExperience(b.dataset.experience)));
const startingExperience=new URLSearchParams(location.search).get('scene');
if(Object.hasOwn(EXPERIENCES,startingExperience||''))chooseExperience(startingExperience);
el('quality').addEventListener('change',()=>{state.quality=el('quality').value;resize();updateControls();});
el('capture').addEventListener('click',()=>{if(!ready)return;render(true);canvas.toBlob(blob=>{if(!blob){el('status').textContent='Snapshot unavailable.';return;}const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download='nature-'+state.weather+'-'+timeLabel(state.hour).replace(':','')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);el('status').textContent='Scene snapshot saved.';},'image/png');});
el('reset').addEventListener('click',()=>{state={...DEFAULT};if(software){state.motion=false;state.cycle=false;}selectedExperience='alpine';weather={...WEATHER.clear};clock=0;if(ready)resize();updateControls();});
let drag=null;function bindCanvas(){canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];state.tour=false;el('tour').checked=false;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag)return;state.yaw-=(e.clientX-drag[0])*.006;state.pitch=clamp(state.pitch+(e.clientY-drag[1])*.005,.12,1.12);drag=[e.clientX,e.clientY];dirty=true;if(!state.motion)render(true);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>drag=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();state.distance=clamp(state.distance+e.deltaY*.08,40,210);dirty=true;if(!state.motion)render(true);},{passive:false});}
bindCanvas();
el('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await canvas.parentElement.requestFullscreen();}catch{el('status').textContent='Fullscreen is not available on this browser.';}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!software){ready=false;console.warn('WebGL lost; switching to software renderer');startSoftware();}});
function startSoftware(){
 try{
   resizeObserver?.disconnect();
   const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
   software=makeSoftwareScene(canvas);bindCanvas();
   el('tree-count').textContent=software.count.toLocaleString();el('engine-status').textContent='Canvas 2D · live fallback';
   el('engine-value').textContent='CPU 3D';el('fallback').hidden=true;
   document.documentElement.dataset.renderer='software';ready=true;state.motion=false;state.cycle=false;
   resizeObserver=new ResizeObserver(()=>{resize();dirty=true;});resizeObserver.observe(canvas.parentElement);
   resize();updateControls();startLoop();
 }catch(fallbackError){
   ready=false;document.documentElement.dataset.renderer='failed';el('engine-status').textContent='Unavailable';el('fallback').hidden=false;
   el('status').textContent='Unable to start graphics rendering. The native C++ source remains available.';console.error(fallbackError);
 }
}
try{init();}catch(error){console.warn('WebGL unavailable; using software perspective renderer:',error.message);startSoftware();}
