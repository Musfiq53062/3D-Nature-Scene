// CPU perspective rendering companion for browsers without WebGL2.
// The same deterministic scene model is projected into Canvas 2D geometry.
import {WEATHER, lake, lakeDistance, mountainTerrain, trees, seeded, lighting, orbit, clamp, mix, smoothstep} from './model.mjs';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const len=Math.hypot(...v)||1;return v.map(x=>x/len);};
const rgb=(r,g,b)=>'rgb('+[r,g,b].map(v=>Math.round(clamp(v,0,255))).join(',')+')';
const rgb01=c=>rgb(...c.map(v=>Math.pow(Math.max(v,0),.65)*255));
const lerpColor=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export function makeSoftwareScene(canvas){
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas 2D unavailable');
 const records=trees(),rand=seeded(89),skyStars=Array.from({length:160},()=>[rand(),rand(),rand()]);
 const weatherPoints=Array.from({length:270},()=>[rand(),rand(),rand()]);
 const mesh=[],segments=42,extent=125,step=extent*2/segments;
 const grid=Array.from({length:segments+1},(_,i)=>Array.from({length:segments+1},(_,j)=>{
   const x=-extent+i*step,z=-extent+j*step;return [x,mountainTerrain(x,z),z];
 }));
 function tri(a,b,c){
  const middle=a.map((v,i)=>(v+b[i]+c[i])/3);
  const normal=unit(cross(sub(b,a),sub(c,a)));if(normal[1]<0)normal.forEach((v,i)=>normal[i]=-v);
  const y=middle[1],d=lakeDistance(middle[0],middle[2]);
  // Omit submerged faces in the software painter; the lake surface covers them.
  if(d<0.98 && y<lake.level+.75)return;
  let col=d<1.10?[176,158,114]:lerpColor([65,100,54],[96,125,64],rand());
  col=lerpColor(col,[111,124,130],smoothstep(7,23,y)*.9);
  col=lerpColor(col,[215,226,227],smoothstep(30,43,y)*.95);
  const shade=.88+rand()*.17;col=col.map(v=>v*shade);
  mesh.push({points:[a,b,c],normal,col,kind:'ground'});
 }
 for(let i=0;i<segments;i++)for(let j=0;j<segments;j++){let a=grid[i][j],b=grid[i+1][j],c=grid[i][j+1],d=grid[i+1][j+1];tri(a,b,c);tri(b,d,c);}
 // Segment the lake, so water and near terrain have consistent depth ordering.
 const L=60, rings=6;
 const lakePoint=(r,t)=>[lake.x+lake.rx*r*Math.cos(t),lake.level,lake.z+lake.rz*r*Math.sin(t)];
 for(let ring=0;ring<rings;ring++)for(let i=0;i<L;i++){
   const a=i*2*Math.PI/L,b=(i+1)*2*Math.PI/L,r0=ring/rings,r1=(ring+1)/rings;
   mesh.push({points:[lakePoint(r0,a),lakePoint(r1,a),lakePoint(r1,b),lakePoint(r0,b)],kind:'water',phase:(i*3+ring)*.37});
 }
 function polygon(pts,color){ctx.fillStyle=color;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=.55;ctx.stroke();}
 function resize(quality="auto"){const r=canvas.parentElement.getBoundingClientRect(),dpr=quality==="eco"?.85:quality==="high"?Math.min(devicePixelRatio||1,1.5):Math.min(devicePixelRatio||1,1.25),w=Math.round(Math.max(1,r.width*dpr)),h=Math.round(Math.max(1,r.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}}
 function draw(state,clock){
  resize(state.quality);const w=canvas.width,h=canvas.height,l=lighting(state.hour),preset=WEATHER[state.weather],target=[2,4,-9],cam=orbit(state.yaw,state.pitch,state.distance,target),fwd=unit(sub(target,cam)),right=unit(cross(fwd,[0,1,0])),up=unit(cross(right,fwd)),f=h/(2*Math.tan(48*Math.PI/360));
  const project=p=>{const v=sub(p,cam),z=dot(v,fwd);return z>.7?[w/2+dot(v,right)*f/z,h/2-dot(v,up)*f/z,z]:null;};
  const gradient=ctx.createLinearGradient(0,0,0,h*.8);gradient.addColorStop(0,rgb01(l.zenith));gradient.addColorStop(.65,rgb01(l.horizon));gradient.addColorStop(1,rgb01(l.horizon));ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  if(l.night>.1){for(const [a,b,c] of skyStars){ctx.fillStyle='rgba(235,244,255,'+(l.night*(.25+.7*c))+')';ctx.fillRect(a*w,b*h*.65,1+c,1+c);}}
  const sunDirection=unit(l.direction),celestial=project(cam.map((v,i)=>v+(l.night>.55?-sunDirection[i]:sunDirection[i])*200));
  if(celestial){const [x,y]=celestial,r=w*.035,g=ctx.createRadialGradient(x,y,0,x,y,r*4);g.addColorStop(0,l.night>.55?'rgba(225,236,255,.8)':'rgba(255,222,135,.85)');g.addColorStop(1,'rgba(255,230,170,0)');ctx.fillStyle=g;ctx.fillRect(x-r*4,y-r*4,r*8,r*8);ctx.fillStyle=l.night>.55?'#e4edff':'#fff1b2';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  if(state.aurora&&l.night>.15){
   for(let band=0;band<4;band++){ctx.strokeStyle='rgba(49,230,157,'+(l.night*.10)+')';ctx.lineWidth=18+band*6;ctx.beginPath();for(let x=0;x<w;x+=10){const y=h*(.19+band*.025)+Math.sin(x*.010+clock*.15+band)*h*.045;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();}
  }
  if(preset.cloud>.15){
   for(let i=0;i<8;i++){const x=((i*133+clock*1.7)%(w+200))-100,y=h*(.06+(i%3)*.07);const g=ctx.createRadialGradient(x,y,0,x,y,w*.22);g.addColorStop(0,'rgba(190,202,211,'+(preset.cloud*.40*(1-l.night*.8))+')');g.addColorStop(1,'rgba(190,202,211,0)');ctx.save();ctx.translate(x,y);ctx.scale(1,.28);ctx.translate(-x,-y);ctx.fillStyle=g;ctx.fillRect(x-w*.22,y-w*.22,w*.44,w*.44);ctx.restore();}
  }
  const items=[],sunLight=unit(l.direction),storm=state.weather==='storm'?.75:1,light=(.40+.6*l.strength)*storm,fogRGB=l.horizon.map(v=>Math.pow(v,.65)*255);
  for(const m of mesh){
   const projected=m.points.map(project);if(projected.some(v=>!v))continue;
   if(projected.every(p=>p[0]<-5)||projected.every(p=>p[0]>w+5)||projected.every(p=>p[1]<-5)||projected.every(p=>p[1]>h+5))continue;
   items.push({m,pts:projected,z:projected.reduce((sum,p)=>sum+p[2],0)/projected.length});
  }
  for(const t of records){const base=project([t.x,t.y,t.z]),top=project([t.x,t.y+t.height,t.z]);if(!base||!top||base[0]<-80||base[0]>w+80||top[1]>h+50)continue;items.push({kind:'tree',base,top,t,z:base[2]});}
  items.sort((a,b)=>b.z-a.z);
  function shade(c,z,intensity=light){const fog=smoothstep(15,220,z)*preset.fog*29;return rgb(...lerpColor(c.map(x=>x*intensity),fogRGB,clamp(fog,0,.86)));}
  for(const item of items){
   if(item.kind==='tree'){
    const {base,top,t,z}=item,height=base[1]-top[1],width=Math.max(2,height*.31);
    if(height<1)continue;
    const x=base[0],y=base[1];ctx.fillStyle=shade([101,75,50],z);ctx.fillRect(x-width*.13,y-height*.58,width*.26,height*.58);
    for(let layer=0;layer<3;layer++){
     const scale=1-layer*.21,yy=y-height*(.21+layer*.23),tip=yy-height*.48;
     const leaf=lerpColor([33,80,45],[75,123,63],t.color);
     const color=state.weather==='snow'?lerpColor(leaf,[205,221,227],.27+layer*.13):leaf;
     polygon([[x-width*scale,yy],[x+width*scale,yy],[x,tip]],shade(color,z,light*(.86+.12*layer)));
    }
   }else if(item.m.kind==='ground'){
    const m=item.m,sunFactor=.68+Math.max(0,dot(m.normal,sunLight))*.43;let col=m.col;
    if(state.weather==='snow')col=lerpColor(col,[214,227,234],.78);
    polygon(item.pts,shade(col,item.z,light*sunFactor));
   }else{
    const wave=.5+.12*Math.sin(item.m.phase+clock*1.8);
    const base=lerpColor([35,108,116],[81,158,164],wave*.53);
    const water=lerpColor(base,[13,27,47],l.night*.78);
    polygon(item.pts,shade(water,item.z,.64+.48*l.strength));
   }
  }
  if(state.wildlife){
   for(let i=0;i<14;i++){const x=((clock*5+i*5+90)%170)-70,p=project([x,17+i%4*2,-26-i%5*7]);if(!p)continue;ctx.strokeStyle=shade([27,36,42],p[2],light);ctx.lineWidth=Math.max(.7,2.4*f/p[2]/100);const span=Math.max(2,f*.85/p[2]);ctx.beginPath();ctx.moveTo(p[0]-span,p[1]-span*.25);ctx.lineTo(p[0],p[1]+span*.18);ctx.lineTo(p[0]+span,p[1]-span*.25);ctx.stroke();}
   for(let i=0;i<3;i++){const p=project([-38+i*22+Math.sin(clock*.08+i)*6,22+i*6+Math.sin(clock*.29+i)*1.3,-48-i*9]);if(!p)continue;const r=f*2.1/p[2],color=[[183,103,73],[81,140,159],[213,162,79]][i];ctx.fillStyle=shade(color,p[2]);ctx.beginPath();ctx.ellipse(p[0],p[1],r,r*1.2,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=shade([140,84,48],p[2]);ctx.fillRect(p[0]-r*.24,p[1]+r*1.4,r*.48,r*.42);ctx.strokeStyle=shade([95,78,59],p[2]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p[0]-r*.2,p[1]+r*1.4);ctx.lineTo(p[0]-r*.35,p[1]+r*.8);ctx.moveTo(p[0]+r*.2,p[1]+r*1.4);ctx.lineTo(p[0]+r*.35,p[1]+r*.8);ctx.stroke();}
  }
  if(preset.rain||preset.snow){
   const isSnow=preset.snow>0,amount=isSnow?weatherPoints.length:Math.round(weatherPoints.length*preset.rain);
   for(let i=0;i<amount;i++){const [a,b,c]=weatherPoints[i],x=((a*w+clock*preset.wind*(isSnow?9:25))%(w+35))-15,y=(b*h+clock*(isSnow?16:410)*(c+.45))%h;ctx.strokeStyle='rgba(190,216,237,'+(isSnow?.65:.24+c*.28)+')';ctx.fillStyle='rgba(248,251,255,'+(.5+c*.4)+')';if(isSnow){ctx.beginPath();ctx.arc(x,y,1+c*2,0,Math.PI*2);ctx.fill();}else{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-preset.wind*4,y+10+c*13);ctx.stroke();}}
  }
 }
 return {draw,resize,count:records.length};
}
