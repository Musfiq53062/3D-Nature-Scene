// Deterministic companion model: synthetic terrain and climate presets.
export const WEATHER=Object.freeze({
 clear:{label:'Clear',cloud:.08,fog:.0028,rain:0,snow:0,wind:.35},
 cloudy:{label:'Cloudy',cloud:.88,fog:.005,rain:0,snow:0,wind:.65},
 rain:{label:'Rain',cloud:.96,fog:.0075,rain:.8,snow:0,wind:1.1},
 storm:{label:'Storm',cloud:1,fog:.012,rain:1,snow:0,wind:2.5},
 fog:{label:'Fog',cloud:.55,fog:.015,rain:0,snow:0,wind:.25},
 snow:{label:'Snow',cloud:.83,fog:.0085,rain:0,snow:1,wind:.7}
});
export const CAMERA_PRESETS=Object.freeze({
 panorama:{yaw:.62,pitch:.32,distance:144},
 lakeshore:{yaw:.78,pitch:.18,distance:86},
 forest:{yaw:-.70,pitch:.30,distance:104},
 aerial:{yaw:.52,pitch:.86,distance:155}
});
export const EXPERIENCES=Object.freeze({
 alpine:{weather:'clear',hour:12,camera:'panorama',aurora:false},
 golden:{weather:'clear',hour:17.6,camera:'lakeshore',aurora:false},
 aurora:{weather:'clear',hour:23,camera:'panorama',aurora:true},
 winter:{weather:'snow',hour:11,camera:'aerial',aurora:false}
});
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export function smoothstep(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
export const lake={x:14,z:9,rx:35,rz:43,level:-.45};
export function lakeDistance(x,z){return Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz);}
export function baseTerrain(x,z){
 // Shared trigonometric landscape concept, adapted for a compact web scene.
 const h=1.4+1.5*Math.sin(x*.086)*Math.cos(z*.073)+.8*Math.cos(x*.14+z*.055);
 const d=lakeDistance(x,z);
 return mix(-2.8,h,smoothstep(.65,1.07,d));
}
export function mountainTerrain(x,z){
 const ridge=Math.exp(-(((z+95)/23)**2))*(18+12*Math.sin(x*.072)**2+9*Math.cos((x+10)*.135)**2);
 const edge=Math.exp(-(((x+104)/22)**2))*(8+15*Math.sin(z*.082)**2);
 return baseTerrain(x,z)+ridge+edge;
}
export function seeded(seed){let v=seed>>>0;return()=>{v=(1664525*v+1013904223)>>>0;return v/4294967296;};}
export function trees(seed=20260507,count=1250){
 const rand=seeded(seed),out=[];
 for(let i=0;i<count;i++){
   const x=(rand()-.5)*188,z=(rand()-.5)*184;
   if(lakeDistance(x,z)<1.07||z<-77||x<-92)continue;
   const scale=1.0+rand()*2.0;
   out.push({x,z,y:baseTerrain(x,z),height:scale*(2.7+rand()),rotation:rand()*Math.PI*2,color:rand()});
 }
 return out;
}
const keyframes=[
 [0,[.015,.022,.075],[.07,.09,.15],[.17,.23,.47],.08],
 [5,[.035,.065,.16],[.25,.12,.16],[.6,.35,.35],.20],
 [7,[.19,.37,.65],[.98,.63,.35],[1,.62,.29],.84],
 [12,[.17,.43,.72],[.68,.83,.93],[1,.93,.76],1],
 [17,[.20,.37,.64],[.97,.67,.35],[1,.65,.32],.82],
 [19,[.09,.11,.28],[.86,.32,.17],[1,.36,.23],.36],
 [21,[.024,.04,.105],[.13,.11,.23],[.31,.36,.63],.12],
 [24,[.015,.022,.075],[.07,.09,.15],[.17,.23,.47],.08]
];
export function lighting(hour){
 const h=((hour%24)+24)%24;
 let idx=0;while(idx<keyframes.length-2&&h>keyframes[idx+1][0])idx++;
 const a=keyframes[idx],b=keyframes[idx+1],t=smoothstep(a[0],b[0],h);
 const lerpColor=(u,v)=>u.map((x,i)=>mix(x,v[i],t));
 const angle=(h/24)*2*Math.PI-Math.PI/2;
 return {zenith:lerpColor(a[1],b[1]),horizon:lerpColor(a[2],b[2]),sun:lerpColor(a[3],b[3]),strength:mix(a[4],b[4],t),direction:[Math.cos(angle),Math.sin(angle),-.29],night:1-smoothstep(.08,.29,Math.sin(angle))};
}
export function timeLabel(hour){const m=Math.round((((hour%24)+24)%24)*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
export function orbit(yaw,pitch,distance,target=[0,4,0]){
 const p=clamp(pitch,.12,1.12),r=clamp(distance,40,210);
 return [target[0]+Math.sin(yaw)*Math.cos(p)*r,target[1]+Math.sin(p)*r,target[2]+Math.cos(yaw)*Math.cos(p)*r];
}
