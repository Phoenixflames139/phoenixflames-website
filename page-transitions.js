/* Phoenixflames | Native cross-document paper burn v8.
   The browser loads the real destination before revealing it behind the old
   page snapshot. No duplicate documents, iframe, client router or form changes.
   Unsupported browsers navigate normally instead of burning into black. */
(() => {
  'use strict';
  const KEY = 'phoenixflames-native-burn-v8';
  const ROOT = document.documentElement;
  const BURN_MS = 1050;
  const canAnimate = () => 'onpagereveal' in window && 'onpageswap' in window &&
    !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) &&
    !(navigator.connection && navigator.connection.saveData) &&
    window.CSS && CSS.supports('clip-path','polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%)');
  const pages = new Set(['','index','shows','workshops','tools','gallery','about','booking','thanks','impressum','datenschutz']);
  function route(path) {
    const parts=path.split('/').filter(Boolean);
    const lang=parts[0]==='en'?'en':'de';
    if(lang==='en')parts.shift();
    if(parts.length>1)return null;
    const name=(parts[0]||'').replace(/\.html$/,'');
    if(!pages.has(name))return null;
    return lang+'/'+(name==='index'?'':name);
  }
  let pending=null;
  function takeArrival(){
    try{
      const raw=sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
      if(!raw)return null;
      const s=JSON.parse(raw);
      return s && s.route===route(location.pathname) && s.search===location.search &&
        Number.isFinite(s.at) && Date.now()-s.at>=0 && Date.now()-s.at<15000 &&
        Number.isFinite(s.x) && Number.isFinite(s.y) ? s : null;
    }catch(_){return null;}
  }

  const TAU = Math.PI * 2;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // Stable lobes give the paper distinct areas that burn at different speeds.
  // Fine irregularities are shared by the actual hole and its rendered edge.
  function edgeRadius(base, a, seconds, seed) {
    const broad = .075 * Math.sin(3*a + seed) + .043 * Math.sin(5*a - seed*.6)
      + .028 * Math.cos(9*a + seed*1.7);
    const fine = Math.min(20, base*.105) * (
      .43*Math.sin(17*a+seed) + .28*Math.cos(29*a-seed*.8) +
      .19*Math.sin(47*a+seed*2) + .10*Math.cos(71*a+seed));
    const creep = Math.min(6, base*.025)*Math.sin(11*a + seconds*2.7 + seed);
    return Math.max(.5, base*(1+broad)+fine+creep);
  }

  function contourFor(cx, cy, radius, seconds, seed) {
    const steps = 192;
    return Array.from({length:steps}, (_, i) => {
      const a=i/steps*TAU, d=edgeRadius(radius,a,seconds,seed);
      return {x:cx+Math.cos(a)*d,y:cy+Math.sin(a)*d,a,d};
    });
  }

  function trace(ctx, points) {
    points.forEach((p,i) => i ? ctx.lineTo(p.x,p.y) : ctx.moveTo(p.x,p.y));
    ctx.closePath();
  }

  function band(ctx, points, width, color) {
    const outer=points.map((p,i) => {
      const d=width*(.72+.28*hash(i+8));
      return {x:p.x+Math.cos(p.a)*d,y:p.y+Math.sin(p.a)*d};
    });
    ctx.beginPath(); trace(ctx,outer); trace(ctx,points.slice().reverse());
    ctx.fillStyle=color; ctx.fill('evenodd');
  }

  function glow(ctx,x,y,r,color,alpha,stretch=1) {
    if(r<=0 || alpha<=0)return;
    ctx.save();ctx.translate(x,y);ctx.scale(1,stretch);
    const g=ctx.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,'rgba('+color+','+alpha+')');
    g.addColorStop(.33,'rgba('+color+','+(alpha*.54)+')');
    g.addColorStop(1,'rgba('+color+',0)');
    ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
  }


  // The actual old-page snapshot is clipped by this same contour.
  function clipFor(points,w,h){
    const px=v=>Math.round(v*10)/10+'px';
    const outer=['0px 0px',px(w)+' 0px',px(w)+' '+px(h),'0px '+px(h),'0px 0px'];
    const inner=points.map(p=>px(p.x)+' '+px(p.y));
    return 'polygon(evenodd, '+outer.concat(inner,inner[0],outer[0]).join(',')+')';
  }
  function model(w,h,x,y){
    const cx=clamp(x*w,0,w),cy=clamp(y*h,0,h);
    const maxRadius=Math.max(Math.hypot(cx,cy),Math.hypot(w-cx,cy),
      Math.hypot(cx,h-cy),Math.hypot(w-cx,h-cy))*1.27+85;
    const seed=(cx*.013+cy*.021)%TAU;
    function frame(p){
      p=clamp(p,0,1);
      const q=clamp((p-.12)/.88,0,1);
      const r=p<.12?.4+19*(p/.12)**2:19.4+(maxRadius-19.4)*(q*q*(3-2*q));
      return {p,r,points:contourFor(cx,cy,r,p*BURN_MS/1000,seed)};
    }
    return {w,h,cx,cy,seed,frame};
  }
  // Generate a single smooth clip animation, not a series of black masks.
  function keyframes(m){
    const frames=[];
    for(let i=0;i<=30;i++){
      const p=i/30;
      frames.push((p*100).toFixed(4)+'%{clip-path:'+clipFor(m.frame(p).points,m.w,m.h)+'}');
    }
    return '@keyframes pf-native-paper-v8{'+frames.join('')+'}';
  }

  // Small glowing ignition, uneven dark char, intermittent hot fibres.
  // No drawn flame icon or repeating flame blobs around the edge.
  function draw(ctx,m,p){
    const {w,h,cx,cy,seed}=m,{r,points}=m.frame(p),t=p*BURN_MS/1000;
    ctx.clearRect(0,0,w,h);
    if(p<.19){
      const power=clamp(p/.045,0,1)*clamp((.19-p)/.11,0,1);
      glow(ctx,cx,cy,22,'255,106,22',power*.20);
      glow(ctx,cx+Math.sin(t*35)*1.8,cy-5,6,'255,161,52',power*.52,1.8);
      glow(ctx,cx,cy,2.4,'255,235,184',power*.95);
    }
    const scale=clamp(r/25,.10,1);
    band(ctx,points,11*scale,'rgba(39,23,16,.55)');
    band(ctx,points,6.5*scale,'rgba(17,11,9,.91)');
    band(ctx,points,2.4*scale,'rgba(84,32,12,.78)');
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      if(a.x<-28||a.x>w+28||a.y<-28||a.y>h+28)continue;
      const n=hash(i+seed*100),pulse=.38+.62*Math.sin(t*14+i*.37)**2;
      if(n>.24){
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle='rgba(255,'+Math.round(87+n*111)+','+Math.round(20+n*55)+','+(.18+.64*pulse*n)+')';
        ctx.lineWidth=scale*(.45+n*1.35);ctx.stroke();
      }
      if(i%5===0 && n>.4)glow(ctx,a.x,a.y,scale*(3+n*5),'255,115,22',.14*pulse);
      const d=scale*(2+n*7);
      ctx.fillStyle='rgba(13,9,7,'+(.35+n*.4)+')';
      ctx.fillRect(a.x+Math.cos(a.a)*d,a.y+Math.sin(a.a)*d,.7+n*1.4,.6+n);
    }
    for(let i=0;i<26;i++){
      const a=points[Math.floor(hash(i+71)*points.length)];
      const life=(t*(1.15+hash(i+15)*.6)+hash(i+12))%1;
      const x=a.x+Math.cos(a.a)*life*12+Math.sin(t*3+i)*life*7;
      const y=a.y+Math.sin(a.a)*life*8-life*(12+hash(i+90)*34);
      if(x<-5||x>w+5||y<-5||y>h+5)continue;
      const alpha=(1-life)*.62*scale;
      ctx.fillStyle=i%4===0?'rgba(130,113,99,'+alpha+')':'rgba(255,177,71,'+alpha+')';
      ctx.fillRect(x,y,.5+hash(i+6)*1.2,.5+hash(i+7));
    }
  }

  function run(vt,state){
    const w=window.innerWidth,h=window.innerHeight;
    if(!w||!h||!document.body){vt.skipTransition();return;}
    const m=model(w,h,state.x,state.y);
    const style=document.createElement('style');
    style.textContent=keyframes(m);
    document.head.appendChild(style);
    ROOT.classList.add('pf-native-burn');
    const canvas=document.createElement('canvas');
    canvas.className='pf-native-edge';
    canvas.setAttribute('aria-hidden','true');
    const dpr=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);
    const ctx=canvas.getContext('2d',{alpha:true});
    let raf=0,stopped=false;
    const clean=()=>{
      if(stopped)return;stopped=true;
      if(raf)cancelAnimationFrame(raf);
      canvas.remove();style.remove();ROOT.classList.remove('pf-native-burn');
    };
    if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);document.body.appendChild(canvas);}
    vt.finished.then(clean,clean);
    vt.ready.then(()=>{
      if(stopped||!ctx)return;
      const start=performance.now();
      const anim=typeof document.getAnimations==='function'?document.getAnimations().find(a=>a.animationName==='pf-native-paper-v8'):null;
      const tick=now=>{
        if(stopped)return;
        const time=anim&&typeof anim.currentTime==='number'?anim.currentTime:now-start;
        const p=clamp(time/BURN_MS,0,1);
        try{draw(ctx,m,p);}catch(_){ctx.clearRect(0,0,w,h);return;}
        if(p<1)raf=requestAnimationFrame(tick);
      };
      raf=requestAnimationFrame(tick);
    },clean);
  }

  document.addEventListener('click',event=>{
    if(!canAnimate()||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const origin=event.target instanceof Element?event.target:null;
    const a=origin&&origin.closest('a[href]');
    if(!a||a.hasAttribute('download')||a.hasAttribute('data-no-transition')||(a.target&&a.target!=='_self'))return;
    let url;try{url=new URL(a.href,location.href);}catch(_){return;}
    if(url.origin!==location.origin||!['http:','https:'].includes(url.protocol)||!route(url.pathname)||
      route(url.pathname)===route(location.pathname)&&url.search===location.search)return;
    const rect=a.getBoundingClientRect();
    const pointer=event.detail>0&&Number.isFinite(event.clientX)&&Number.isFinite(event.clientY);
    pending={route:route(url.pathname),search:url.search,at:Date.now(),
      x:clamp((pointer?event.clientX:rect.left+rect.width/2)/Math.max(1,window.innerWidth),0,1),
      y:clamp((pointer?event.clientY:rect.top+rect.height/2)/Math.max(1,window.innerHeight),0,1)};
    // Let the browser perform real navigation, with no delay or interception.
  });
  window.addEventListener('pageswap',event=>{
    const vt=event.viewTransition;
    if(!vt)return;
    const s=pending;pending=null;
    try{
      if(!canAnimate()||!s||Date.now()-s.at>5000){vt.skipTransition();return;}
      if(event.activation?.entry?.url){
        const url=new URL(event.activation.entry.url,location.href);
        if(url.origin!==location.origin||route(url.pathname)!==s.route||url.search!==s.search){vt.skipTransition();return;}
      }
      sessionStorage.setItem(KEY,JSON.stringify({...s,at:Date.now()}));
    }catch(_){vt.skipTransition();}
  });
  // Must register synchronously in the head, before the first rendering.
  window.addEventListener('pagereveal',event=>{
    const state=takeArrival(),vt=event.viewTransition;
    if(!vt)return;
    if(!state||!canAnimate()){vt.skipTransition();return;}
    try{run(vt,state);}catch(_){ROOT.classList.remove('pf-native-burn');document.querySelectorAll('.pf-native-edge').forEach(n=>n.remove());vt.skipTransition();}
  });
})();
