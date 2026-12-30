const $=id=>document.getElementById(id),canvas=$('canvas'),preview=$('preview'),root=document.documentElement;
let engine=null,mode='loading',weather=1,captureHour=7.92,loadingTimer;
const timeSlots=[7.92,12,22];
function nearestHour(v){return timeSlots.reduce((a,b)=>Math.abs(v-a)<Math.abs(v-b)?a:b);}
function clock(h){let minutes=Math.round(h*60)%1440;return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;}
function markWeather(){document.querySelectorAll('[data-weather]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.weather)===weather)));root.dataset.weather=String(weather);}
function showFrame(){const slot=timeSlots.indexOf(nearestHour(captureHour));preview.src=new URL(`./frames/w${weather}-t${slot}.webp`,import.meta.url).href;preview.alt=`Actual native OpenGL render: weather ${weather}, ${clock(timeSlots[slot])}`;$('clock').textContent=clock(timeSlots[slot]);root.dataset.rendered='true';}
function fallback(reason){if(mode==='fallback')return;mode='fallback';clearTimeout(loadingTimer);canvas.hidden=true;preview.hidden=false;$('loading').hidden=true;$('badge').textContent='Native screenshots · compatibility mode';$('mode-note').textContent='Select weather and time to see original executable captures.';document.querySelectorAll('[data-live]').forEach(e=>e.hidden=true);$('snapshot').disabled=true;root.dataset.renderer='native-captures';showFrame();console.warn('Original native image fallback:',reason);}
function live(){if(mode!=='loading')return;mode='live';clearTimeout(loadingTimer);$('loading').hidden=true;$('badge').textContent='WebAssembly · original scene';$('snapshot').disabled=false;engine._browserReset();if($('cycle').checked)engine._browserTimeSpeed(4000);setWeather(1);}
function setWeather(w){weather=w;markWeather();if(mode==='live')engine._browserWeather(w);if(mode==='fallback')showFrame();}
function setTime(h){captureHour=h;$('hour').value=h;$('clock').textContent=clock(h);$('cycle').checked=false;if(mode==='live')engine._browserTime(h);if(mode==='fallback')showFrame();}
document.querySelectorAll('[data-weather]').forEach(b=>b.onclick=()=>setWeather(Number(b.dataset.weather)));
document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>setTime(Number(b.dataset.time)));
$('hour').oninput=e=>setTime(Number(e.target.value));$('cycle').onchange=e=>{if(mode==='live')engine._browserTimeSpeed(e.target.checked?4000:0);};
const cams={left:[-.12,0,0],right:[.12,0,0],in:[0,0,-10],out:[0,0,10]};document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>{if(mode==='live')engine._browserCamera(...cams[b.dataset.camera]);});
document.querySelectorAll('[data-toggle]').forEach(b=>b.onchange=()=>{if(mode==='live')engine._browserToggle(Number(b.dataset.toggle),Number(b.checked));});
$('reset').onclick=()=>{if(mode!=='live')return;engine._browserReset();document.querySelectorAll('[data-toggle]').forEach(b=>b.checked=Number(b.dataset.toggle)<2);setWeather(1);setTime(7.92);};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.scene').requestFullscreen();}catch(e){$('mode-note').textContent='Fullscreen unavailable in this browser.';}};
$('snapshot').onclick=()=>{if(mode!=='live')return;window.natureFrame=null;window.natureCaptureRequested=true;const waiter=setInterval(()=>{if(window.natureFrame){clearInterval(waiter);const a=document.createElement('a');a.href=window.natureFrame;a.download='nature-original.png';a.click();}},100);setTimeout(()=>clearInterval(waiter),5000);};
let last=null;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;last=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!last||mode!=='live')return;engine._browserCamera((e.clientX-last[0])*.005,(e.clientY-last[1])*.003,0);last=[e.clientX,e.clientY];});for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,()=>last=null);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('GPU context lost');});
// Probe a temporary canvas, not the native canvas that GLFW will configure.
const testContext=document.createElement('canvas').getContext('webgl2');
if(!testContext)fallback('WebGL 2 unavailable');else{
 testContext.getExtension('WEBGL_lose_context')?.loseContext();
 loadingTimer=setTimeout(()=>fallback('renderer initialization timed out'),25000);
 try{const {default:createNature}=await import('./nature.mjs');engine=await createNature({canvas,print:console.log,printErr:console.warn,onAbort:fallback});if(mode!=='fallback'){let attempts=0;const wait=setInterval(()=>{if(root.dataset.renderer==='native-wasm'){clearInterval(wait);live();}else if(mode==='fallback'||++attempts>250){clearInterval(wait);fallback('renderer did not produce a frame');}},100);}}catch(e){fallback(e.message);}
}
setInterval(()=>{if(mode==='live'&&engine){const h=engine._browserHour();$('clock').textContent=clock(h);if($('cycle').checked)$('hour').value=h;}},200);
