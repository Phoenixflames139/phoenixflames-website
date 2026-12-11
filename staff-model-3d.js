/* Phoenixflames 3D product concept. Original cosmetic meshes, not a scan or construction plan. */
(()=>{
'use strict';
const studio=document.querySelector('[data-staff-studio]');if(!studio)return;
const canvas=studio.querySelector('[data-staff-3d]'),fallback=studio.querySelector('svg.staff-model'),help=studio.querySelector('[data-staff-3d-help]');
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
const colors={metal:[.47,.49,.51],black:[.12,.13,.14],grey:[.33,.35,.36],brown:[.42,.25,.13],wick:[.82,.70,.42]};
const shapes={'two-beat-isis':[13.4,3.35],'three-beat-crown-sinnet':[22.5,3.8],'dna-rapture':[12.8,3.2],'monkey-fist':[9.8,6.1],'sushi-roll':[16.1,5.3]};
function build(v){
 const data=[],L=Number(v.length),r=Number(v.diameter)/20,[W,baseR]=shapes[v.wick],R=baseR*Number(v.diameter)/25,cloth=colors.wick;
 const put=(p,n,u,w,c,m)=>data.push(...p,...n,u,w,...c,m);
 const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 function tube(path,rad,c,m,segments=12,closed=false){
  const rings=[];let distance=0;
  for(let i=0;i<path.length;i++){
   if(i)distance+=Math.hypot(...sub(path[i],path[i-1]));
   const last=path.length-1;
   const next=closed&&i===last?1:Math.min(i+1,last),prev=closed&&i===0?last-1:Math.max(0,i-1);
   const t=norm(sub(path[next],path[prev]));
   const e=norm(cross(t,Math.abs(t[0])<.9?[1,0,0]:[0,1,0])),f=norm(cross(t,e));
   const radius=typeof rad==='function'?rad(i/(path.length-1)):rad,ring=[];
   for(let j=0;j<=segments;j++){const a=j/segments*TAU,n=add(mul(e,Math.cos(a)),mul(f,Math.sin(a)));ring.push([add(path[i],mul(n,radius)),n,distance,a*radius,c,m]);}
   rings.push(ring);
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){
   const a=rings[i][j],b=rings[i+1][j],d=rings[i][j+1],e=rings[i+1][j+1];
   [a,b,d,b,e,d].forEach(x=>put(...x));
  }
  if(closed)return;
  for(const i of [0,rings.length-1]){
   const n=mul(norm(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)])),i===0?-1:1);
   for(let j=0;j<segments;j++){put(path[i],n,0,0,c,m);for(const q of [rings[i][j][0],rings[i][j+1][0]])put(q,n,q[1],q[2],c,m);}
  }
 }
 const cylinder=(a,b,radius,c,m)=>tube([[a,0,0],[b,0,0]],radius,c,m,40);
 const ropeCount={'two-beat-isis':2,'three-beat-crown-sinnet':3}[v.wick];
 const shaftEnd=L/2-(v.wick==='sushi-roll'?0:W);
 cylinder(-shaftEnd,shaftEnd,r,colors.metal,0);
 // Cosmetic insulation sleeve between each wick and the center grip.
 // Illustrative material appearance only, not a thermal specification.
 const insulation=[.24,.25,.26];
 cylinder(-L/2+W-.5,-L*.24+.15,r+.19,insulation,5);
 cylinder(L*.24-.15,L/2-W+.5,r+.19,insulation,5);
 const grips={goat:{thickness:.32,color:colors.black,material:2},oscar:{thickness:.48,color:[.25,.26,.27],material:3},gora:{thickness:.38,color:[.18,.19,.20],material:4}};
 const grip=grips[v.grip];
 if(grip){
  const edge=L*.24, radius=r+grip.thickness;
  cylinder(-edge,edge,radius,grip.color,grip.material);
  cylinder(-.17,.17,radius+.025,[.97,.96,.93],7);
  for(const side of [-1,1]){
   const end=side*edge;
   cylinder(end-.38,end+.38,radius+.025,[.16,.16,.17],7);
   // The decals face opposite sides, with mirrored quarter-turns in their artwork.
   const stickerRadius=r+.215, start=edge+.43, width=3, segments=40;
   const sticker=(u,t)=>{
    const angle=(t-.5)*Math.PI*1.04, n=[0,Math.sin(angle),-side*Math.cos(angle)];
    return [[side*(start+u*width),n[1]*stickerRadius,n[2]*stickerRadius],
     n,side<0?1-t:t,side<0?1-u:u,[.28,.21,.14],8];
   };
   for(let j=0;j<segments;j++){
    const t=j/segments,next=(j+1)/segments;
    const a=sticker(0,t),b=sticker(1,t),c=sticker(0,next),d=sticker(1,next);
    [a,b,c,b,d,c].forEach(vertex=>put(...vertex));
   }
  }
 }
 for(const side of [-1,1]){
  const x=side*(L/2-W/2),local=(u,y,z)=>[x+side*u,y,z],kind=v.wick;
  if(kind==='sushi-roll'){
   const points=[[-W/2+.05,R*.85],[-W/2+.35,R*.96],[-W/2+.8,R],[W/2-.8,R],[W/2-.35,R*.96],[W/2-.05,R*.85]];
   tube(points.map(p=>local(p[0],0,0)),t=>points[Math.round(t*(points.length-1))][1],cloth,1,48);
   for(const end of [-1,1])for(let q=1;q<=4;q++){
    const rr=r+(R-r)*q/5;
    tube(sample(48,t=>local(end*(W/2-.03),rr*Math.cos(t*TAU),rr*Math.sin(t*TAU))),.095,cloth.map(v=>v*.82),1,6);
   }
   }else if(kind==='three-beat-crown-sinnet'){
   const flax=[.91,.80,.58], cord=.36*R, shoulder=-W/2+cord, tip=W/2-1.6*cord;
   const point=(u,a,radius)=>local(u,radius*Math.cos(a),radius*Math.sin(a));
   // Six visible runs belong to three continuous, folded cords.
   const run=(lane,t)=>{
    const beat=TAU*7*t+lane*Math.PI;
    const a=lane*TAU/6+1.02*TAU*t+.22*Math.sin(beat);
    const radius=R*(.65+.10*Math.cos(beat)+.035*Math.exp(-32*t*t));
    return point(shoulder+(tip-shoulder)*t,a,radius);
   };
   const profile=[[shoulder-cord*.84,r+.2],[shoulder,R*.70],[tip,R*.70],[tip+cord*.72,R*.53],[tip+cord*1.1,R*.09]];
   tube(profile.map(([u])=>local(u,0,0)),t=>profile[Math.round(t*(profile.length-1))][1],flax.map(c=>c*.81),6,36);
   for(let strand=0;strand<3;strand++){
    const lane=2*strand, path=sample(132,t=>run(lane,t));
    // Arch between neighbouring runs; both junctions disappear into the cloth.
    const bridge=(end,t)=>{
     const a=run(lane,end), b=run(lane+1,end);
     const p=add(mul(a,1-t),mul(b,t)), arch=Math.sin(Math.PI*t);
     p[0]+=side*(end?.62:-.48)*cord*arch;
     if(end){p[1]*=1-.78*arch;p[2]*=1-.78*arch;}
     return p;
    };
    path.push(...sample(20,t=>bridge(1,t)).slice(1),...sample(132,t=>run(lane+1,1-t)).slice(1),...sample(20,t=>bridge(0,1-t)).slice(1));
    tube(path,cord,flax.map(c=>c*(1-.016*strand)),6,16,true);
   }
  }else if(kind==='dna-rapture'){
   const cord=R*.22, base=-W/2+cord*1.25, tip=W/2-cord*1.6;
   const flax=[.91,.80,.58], turns=1.05, bars=22;
   // Work in the frame of a flat ladder, then rotate the entire
   // cross-section. The broad faces and narrow edges alternate.
   function frame(t,y,z){
    const angle=.29+TAU*turns*t;
    const taper=1-.28*t**6;
    return local(base+(tip-base)*t,taper*(y*Math.cos(angle)-z*Math.sin(angle)),
     taper*(y*Math.sin(angle)+z*Math.cos(angle)));
   }
   const edge=R*.81, thickness=R*.34;
   const rail=(t,sign)=>frame(t,sign*edge*(1+.024*Math.cos(bars*TAU*t)),0);
   const path=sample(200,t=>rail(t,1));
   function fold(end,t){
    const a=rail(end,end?1:-1), b=rail(end,end?-1:1);
    const p=add(mul(a,1-t),mul(b,t));
    p[0]+=side*(end?1.12:-.65)*cord*Math.sin(Math.PI*t);
    return p;
   }
   path.push(...sample(32,t=>fold(1,t)).slice(1),...sample(200,t=>rail(1-t,-1)).slice(1),
    ...sample(32,t=>fold(0,t)).slice(1));
   path[path.length-1]=path[0];
   // Compact transverse turns pass behind the two raised rails.
   const crossbars=sample(320,t=>{
    const angle=TAU*bars*.5*t;
    const u=t+.006*Math.sin(2*angle);
    return frame(u,edge*.88*Math.cos(angle),thickness*Math.sin(angle));
   });
   tube(crossbars,cord*1.04,[.86,.74,.52],6,20);
   tube(path,cord,flax,6,20,true);
  }else if(ropeCount){
   const flax=[.91,.80,.58], rope=R*.43;
   const base=-W/2+rope*1.03, tip=W/2-rope*1.95;
   // An opaque textile underlay fills the recesses between the raised folds.
   const profile=[[base-rope*.86,r+.20],[base-rope*.52,R*.69],[base,R*.79],
    [tip,R*.77],[tip+rope*.72,R*.60],[tip+rope*1.15,R*.12]];
   tube(profile.map(([u])=>local(u,0,0)),t=>profile[Math.round(t*(profile.length-1))][1],
    flax.map(channel=>channel*.82),6,40);
   for(let strand=0;strand<ropeCount;strand++){
    const hand=strand%2===0?-1:1;
    const twist=1.85*TAU;
    const phase=(ropeCount-1-strand)*Math.PI/ropeCount;
    const ringRadius=t=>R*(.655+hand*.16*Math.sin(2*t*twist));
    const point=(u,angle,rad)=>local(u,rad*Math.cos(angle),rad*Math.sin(angle));
    const run=(t,offset)=>{
     return point(base+(tip-base)*t,phase+hand*twist*t+offset,ringRadius(t));
    };
    const path=sample(96,t=>run(t,0));
    // Fold the same strand over the crown and return along the opposite face.
    const tipAngle=phase+hand*twist;
    path.push(...sample(32,t=>{
     const angle=t*Math.PI;
     return point(tip+rope*(hand===1?1.00:.65)*Math.sin(angle),tipAngle,ringRadius(1)*Math.cos(angle));
    }).slice(1));
    path.push(...sample(96,t=>run(1-t,Math.PI)).slice(1));
    // Wrap the shoulder around the sleeve to close the loop at the shaft.
    path.push(...sample(32,t=>point(base-rope*.16*Math.sin(t*Math.PI),
     phase+Math.PI+hand*t*Math.PI,ringRadius(0))).slice(1));
    path[path.length-1]=path[0];
    tube(path,rope,flax.map(channel=>channel*(hand===1?1:.96)),6,16,true);
   }
  }else if(kind==='monkey-fist'){
   const flax=[.90,.80,.61], ball=W/2, rope=ball*.18;
   // Rounded textile surface behind three mutually perpendicular groups of turns.
   const core=ball*.82;
   tube(sample(32,t=>local(-core*Math.cos(Math.PI*t),0,0)),
    t=>Math.max(.01,core*Math.sin(Math.PI*t)),flax.map(c=>c*.86),6,40);
   for(let axis=0;axis<3;axis++)for(let row=-1;row<=1;row++){
    const offset=row*rope*1.72;
    const points=sample(96,t=>{
     const angle=t*TAU,depth=.82+.095*Math.cos(2*angle);
     const radius=Math.sqrt((ball*depth)**2-offset**2);
     const xyz=[offset,radius*Math.cos(angle),radius*Math.sin(angle)];
     const u=xyz[axis],y=xyz[(axis+1)%3],z=xyz[(axis+2)%3];
     // Tilt the bundles so their over-under junction is visible from the side.
     return local(.92*u-.392*y,.392*u+.92*y,z);
    });
    tube(points,rope,flax,6,16,true);
   }
  }
 }
 return {vertices:new Float32Array(data),L,W,R};
}
let gl,program,buffer,locations,stickerTexture;
const vs='precision mediump float; attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUV; attribute vec3 aColor; attribute float aMaterial; uniform vec3 uTarget,uRight,uUp,uForward; uniform vec2 uScale; varying vec3 vNormal,vColor; varying vec2 vUV; varying float vMaterial; void main(){vec3 p=aPosition-uTarget;gl_Position=vec4(dot(p,uRight)*uScale.x,dot(p,uUp)*uScale.y,-dot(p,uForward)/240.0,1.0);vNormal=vec3(dot(aNormal,uRight),dot(aNormal,uUp),dot(aNormal,uForward));vUV=aUV;vColor=aColor;vMaterial=aMaterial;}';
const fs='precision mediump float; uniform sampler2D uSticker; varying vec3 vNormal,vColor; varying vec2 vUV; varying float vMaterial; void main(){vec3 n=normalize(vNormal);float diffuse=max(0.0,dot(n,normalize(vec3(-.35,.8,.65))));float rim=pow(1.0-max(0.0,n.z),2.0)*.10;float grain=1.0;float shine=0.0;if(vMaterial>7.5){vec4 sticker=texture2D(uSticker,vUV);if(sticker.a<=.01)discard;gl_FragColor=vec4(sticker.rgb*(.69+.38*diffuse),sticker.a);return;}else if(vMaterial>6.5){grain=.92+.05*sin(vUV.x*100.0)*sin(vUV.y*102.0)+.025*cos(vUV.y*65.0);}else if(vMaterial>5.5){float lane=vUV.y*5.0;float rib=cos(vUV.x*13.0+2.7*abs(fract(lane)-.5));float yarn=cos(lane*6.283);grain=.94+.085*rib+.045*yarn+.025*rib*yarn;}else if(vMaterial>.5&&vMaterial<1.5){float warp=sin(vUV.x*39.0+sin(vUV.y*43.0)*.7);float weft=sin(vUV.y*43.0);grain=.92+.075*warp+.055*weft+.045*warp*weft;}else if(vMaterial>1.5){if(vMaterial<2.5){grain=.90+.08*sin(vUV.x*19.0)*sin(vUV.y*21.0);}else if(vMaterial<3.5){grain=.93+.045*sin(vUV.x*34.0)*sin(vUV.y*29.0);}else if(vMaterial<4.5){grain=.91+.075*sin(vUV.x*10.0+vUV.y*15.0);}else{grain=.96+.035*sin(vUV.x*11.0+vUV.y*.85);}shine=.055*pow(max(0.0,dot(n,normalize(vec3(-.18,.4,1.0)))),20.0);}else{shine=.52*pow(max(0.0,dot(n,normalize(vec3(-.18,.4,1.0)))),28.0);grain=.97+.025*sin(vUV.y*58.0);}gl_FragColor=vec4(clamp(vColor*(.40+.68*diffuse+rim)*grain+vec3(shine),0.0,1.0),1.0);}';
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
function init(){
 gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});if(!gl)throw Error('WebGL unavailable');
 program=gl.createProgram();const a=shader(gl.VERTEX_SHADER,vs),b=shader(gl.FRAGMENT_SHADER,fs);
 gl.attachShader(program,a);gl.attachShader(program,b);gl.linkProgram(program);gl.deleteShader(a);gl.deleteShader(b);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 let offset=0;for(const [name,n] of [['aPosition',3],['aNormal',3],['aUV',2],['aColor',3],['aMaterial',1]]){const loc=gl.getAttribLocation(program,name);if(loc<0)throw Error(name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,48,offset*4);offset+=n;}
 locations=Object.fromEntries(['uTarget','uRight','uUp','uForward','uScale'].map(n=>[n,gl.getUniformLocation(program,n)]));
 stickerTexture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,stickerTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
}
let model,signature='',view='full',yaw=.16,pitch=.19,zoom=1,center=0,span=175,animation=0,ready=false;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const values=()=>({diameter:'20',...Object.fromEntries(['length','grip','wick'].map(k=>[k,studio.querySelector('[data-staff-option="'+k+'"]').value]))});
function draw(){
 if(!ready||!model)return;const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
 const ratio=Math.min(window.devicePixelRatio||1,2),w=Math.round(box.width*ratio),h=Math.round(box.height*ratio);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=norm(cross([0,1,0],forward)),up=norm(cross(forward,right)),scale=2*zoom/span;
 gl.uniform3f(locations.uTarget,center,0,0);gl.uniform3fv(locations.uRight,right);gl.uniform3fv(locations.uUp,up);gl.uniform3fv(locations.uForward,forward);gl.uniform2f(locations.uScale,scale,scale*w/h);
 gl.drawArrays(gl.TRIANGLES,0,model.vertices.length/12);
}
function focus(next,instant=false){
 view=next;const aspect=Math.max(2,canvas.clientWidth/Math.max(1,canvas.clientHeight));
 const target=next==='wick'?[model.L/2-model.W/2,Math.max(model.W*1.65,model.R*2.7*aspect)]:next==='grip'?[0,model.L*.63]:next==='insulation'?[-(model.L/2-model.W+model.L*.24)/2,Math.max(28,model.L*.26,aspect*9)]:[0,model.L*1.13];
 const from=[center,span,yaw,pitch,zoom],to=[target[0],target[1],next==='wick'?.38:.13,.19,1];cancelAnimationFrame(animation);
 const apply=p=>{[center,span,yaw,pitch,zoom]=from.map((v,i)=>v+(to[i]-v)*p);draw();};
 if(instant||reduced){apply(1);return;}let start;const step=now=>{if(start===undefined)start=now;const t=Math.min(1,(now-start)/350);apply(1-(1-t)**3);if(t<1)animation=requestAnimationFrame(step);};animation=requestAnimationFrame(step);
}
function sync(next,instant=false){
 const v=values();if(!v.length||!v.diameter||!shapes[v.wick])return;
 const key=JSON.stringify(v),changed=key!==signature;
 if(changed){model=build(v);signature=key;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,model.vertices,gl.STATIC_DRAW);}
 focus(next,instant);
}
function fail(){ready=false;cancelAnimationFrame(animation);canvas.hidden=true;help.hidden=true;fallback.hidden=false;}
try{init();canvas.hidden=false;fallback.hidden=true;help.hidden=false;ready=true;sync('full',true);}catch(e){console.warn('Contact Staff 3D fallback:',e);fail();return;}
const stickerImage=new Image();
stickerImage.onload=()=>{
 if(!ready)return;
 gl.bindTexture(gl.TEXTURE_2D,stickerTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stickerImage);
 draw();
};
stickerImage.src='/LogoBird.png';
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail();});
studio.addEventListener('staff:view',e=>{if(ready)try{sync(e.detail.view,e.detail.instant);}catch(error){console.warn('Staff 3D:',error);fail();}});
const pointers=new Map();
canvas.addEventListener('pointerdown',e=>{cancelAnimationFrame(animation);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);});
canvas.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),next=[e.clientX,e.clientY];
 if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(...sub(old,other)),b=Math.hypot(...sub(next,other));if(a>3)zoom=clamp(zoom*b/a,.6,3);}
 else{yaw+=(next[0]-old[0])*.009;pitch=clamp(pitch+(next[1]-old[1])*.009,-1.45,1.45);}pointers.set(e.pointerId,next);draw();
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>pointers.delete(e.pointerId));
canvas.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();cancelAnimationFrame(animation);zoom=clamp(zoom*Math.exp(-e.deltaY*.003),.6,3);draw();},{passive:false});
canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;e.preventDefault();cancelAnimationFrame(animation);if(e.key==='Home'){focus(view);return;}if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;if(e.key==='ArrowUp')pitch=clamp(pitch+.15,-1.45,1.45);if(e.key==='ArrowDown')pitch=clamp(pitch-.15,-1.45,1.45);if(e.key==='+'||e.key==='=')zoom=clamp(zoom*1.15,.6,3);if(e.key==='-')zoom=clamp(zoom/1.15,.6,3);draw();});
help.querySelector('[data-3d-rotate]').addEventListener('click',()=>{
 cancelAnimationFrame(animation);
 yaw+=Math.PI/6;
 draw();
});
studio.querySelectorAll('[data-3d-zoom]').forEach(b=>b.addEventListener('click',()=>{cancelAnimationFrame(animation);zoom=clamp(zoom*Number(b.getAttribute('data-3d-zoom')),.6,3);draw();}));
if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(canvas);else window.addEventListener('resize',draw);
})();
