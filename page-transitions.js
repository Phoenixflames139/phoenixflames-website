/* Phoenixflames | Organic paper burn – realistic with a subtle golden glow.
   The same irregular contour clips the outgoing DOM and renders its charred edge.
   No external dependencies or media. */
(() => {
  'use strict';

  const KEY = 'phoenixflames-paper-burn-v5';
  const ROOT = document.documentElement;
  const BURN_MS = 1000;
  const REVEAL_MS = 330;
  const reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const clipSupported = window.CSS && typeof CSS.supports === 'function' &&
    (CSS.supports('clip-path', 'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%)') ||
     CSS.supports('-webkit-clip-path', 'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%)'));
  const enabled = !reduced && !saveData && !!clipSupported &&
    typeof window.requestAnimationFrame === 'function';

  function readArrival() {
    try {
      const raw = sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
      if (!raw) return null;
      const state = JSON.parse(raw);
      return state && state.path === location.pathname &&
        Number.isFinite(state.at) && Date.now() - state.at < 15000 ? state : null;
    } catch (_) { return null; }
  }

  function themeFor(pathname) {
    const file = pathname.split('/').filter(Boolean).pop() || 'index.html';
    if (file === 'shows.html') return 'shows';
    if (file === 'workshops.html') return 'workshops';
    if (file === 'tools.html') return 'tools';
    if (file === 'gallery.html') return 'gallery';
    if (file === 'booking.html') return 'booking';
    if (file === 'thanks.html') return 'thanks';
    if (file === 'impressum.html' || file === 'datenschutz.html') return 'legal';
    return 'home';
  }

  const arrival = readArrival();
  if (arrival && enabled) ROOT.classList.add('pf-arriving');

  function createLayer(theme, state) {
    const layer = document.createElement('div');
    layer.className = 'pf-transition pf-theme-' + theme + ' pf-' + state;
    layer.setAttribute('aria-hidden', 'true');

    const veil = document.createElement('div');
    veil.className = 'pf-ash-veil';
    layer.appendChild(veil);

    const canvas = document.createElement('canvas');
    canvas.className = 'pf-burn-canvas';
    layer.appendChild(canvas);
    document.body.appendChild(layer);
    return { layer, veil, canvas };
  }

  let frameId = 0;
  let restoreMasks = [];

  function clearMasks() {
    for (const item of restoreMasks) {
      item.node.style.clipPath = item.clip;
      item.node.style.webkitClipPath = item.webkitClip;
    }
    restoreMasks = [];
  }

  function cleanup() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    clearMasks();
    document.querySelectorAll('.pf-transition').forEach((node) => node.remove());
    ROOT.classList.remove('pf-arriving', 'pf-ready', 'pf-leaving');
  }

  function maskSections() {
    const sections = Array.from(document.body.children).filter((node) => {
      if (!(node instanceof HTMLElement) ||
          node.matches('script, style, dialog, .pf-transition')) return false;
      const box = node.getBoundingClientRect();
      return box.width > 0 && box.height > 0 &&
        box.bottom > -60 && box.top < innerHeight + 60;
    });
    return sections.map((node) => {
      const box = node.getBoundingClientRect();
      restoreMasks.push({
        node,
        clip: node.style.clipPath,
        webkitClip: node.style.webkitClipPath
      });
      return { node, box };
    });
  }

  // A connected, even-odd polygon: outer rectangle minus the burn contour.
  // The connecting segment is traversed twice, so it adds no visible cut.
  function setHole(sections, contour) {
    for (const { node, box } of sections) {
      const px = v => Math.round(v * 10) / 10 + 'px';
      const inner = contour.map(p => px(p.x - box.left) + ' ' + px(p.y - box.top));
      const outer = ['0px 0px', px(box.width)+' 0px', px(box.width)+' '+px(box.height),
        '0px '+px(box.height), '0px 0px'];
      const clip = 'polygon(evenodd, ' + outer.concat(inner, inner[0], outer[0]).join(',') + ')';
      node.style.clipPath = clip;
      node.style.webkitClipPath = clip;
    }
  }

  function setupCanvas(canvas) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.ceil(w * dpr);
    canvas.height = Math.ceil(h * dpr);
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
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

  // Soft, turbulent, upward-flowing layers of light instead of a solid flame icon.
  function flame(ctx,x,y,height,strength,t,seed) {
    if(strength<=0 || height<2)return;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++){
      const phase=seed+j*2.31;
      const h=height*(.67+.33*Math.sin(t*21+phase)**2);
      for(let k=0;k<8;k++){
        const f=k/7;
        const bend=Math.sin(t*18+phase+f*5.2)*h*.11*f+Math.sin(phase)*h*.16*f;
        const px=x+(j-1)*height*.115+bend;
        const py=y-h*f;
        const r=Math.max(1.1,h*(.18*(1-f)+.045));
        const flicker=.65+.35*Math.sin(t*29+phase+f*8)**2;
        glow(ctx,px,py,r,'255,67,9',strength*.18*(1-f*.65)*flicker,1.9);
        if(k<6)glow(ctx,px,py,r*.63,'255,150,31',strength*.23*(1-f*.7),1.8);
        if(k<3)glow(ctx,px,py,r*.35,'255,224,145',strength*.31,1.5);
      }
    }
    ctx.restore();
  }

  function drawBurn(canvasState, cx, cy, r, elapsed, points, seed) {
    const {ctx,w,h}=canvasState;
    const t=elapsed/1000;
    ctx.clearRect(0,0,w,h);
    // Warm light is local and fading, never a large drawn flame silhouette.
    if(elapsed<260){
      const power=clamp(elapsed/55,0,1)*clamp((260-elapsed)/115,0,1);
      glow(ctx,cx,cy,30+power*15,'255,100,19',power*.20);
      flame(ctx,cx,cy,12+power*29,power,t,seed);
      glow(ctx,cx,cy,3.8,'255,231,173',power*.95);
    }
    if(r<3)return;

    // Thin irregular char layers outside the hole; no uniform neon ring.
    const scale=clamp(r/32,.18,1);
    band(ctx,points,19*scale,'rgba(39,23,16,.72)');
    band(ctx,points,12*scale,'rgba(19,12,10,.94)');
    band(ctx,points,5*scale,'rgba(72,29,14,.91)');
    band(ctx,points,1.8*scale,'rgba(174,65,21,.78)');
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[(i+1)%points.length];
      if(p.x<-55||p.x>w+55||p.y<-55||p.y>h+55)continue;
      const n=hash(i+seed*100), pulse=.45+.55*Math.sin(t*20+i*.71)**2;
      // Fractured dark paper specks and discontinuous hot fibers.
      const offset=scale*(3+n*11);
      ctx.fillStyle='rgba(12,8,7,'+(.35+n*.5)+')';
      ctx.fillRect(p.x+Math.cos(p.a)*offset,p.y+Math.sin(p.a)*offset,1+n*2.4,1+n*1.8);
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
      ctx.strokeStyle='rgba(255,'+Math.round(104+n*111)+','+Math.round(25+n*75)+','+(.26+.58*pulse*n)+')';
      ctx.lineWidth=scale*(.6+n*1.6);ctx.stroke();
      if(i%4===0 && n>.34)glow(ctx,p.x,p.y,scale*(5+n*10),'255,115,24',.17*pulse);
      if(i%19===0 && n>.32 && r>15){
        const outward=.55+.45*Math.max(0,-Math.sin(p.a));
        flame(ctx,p.x,p.y,scale*(12+23*n)*outward,.50*pulse,t,seed+i);
      }
    }
    // A restrained scattering of ash and embers drifting upward from the edge.
    for(let i=0;i<36;i++){
      const p=points[Math.floor(hash(i+71)*points.length)];
      const life=(t*(1.3+hash(i+15)*.6)+hash(i+12))%1;
      const x=p.x+Math.cos(p.a)*life*24+Math.sin(t*4+i)*life*9;
      const y=p.y+Math.sin(p.a)*life*12-life*(18+hash(i+90)*48);
      if(x<-10||x>w+10||y<-10||y>h+10)continue;
      const alpha=(1-life)*.65*scale;
      ctx.fillStyle=i%4===0?'rgba(147,126,108,'+alpha+')':'rgba(255,179,73,'+alpha+')';
      ctx.fillRect(x,y,.7+hash(i+6)*1.5,.7+hash(i+7)*1.4);
      if(i%5===0)glow(ctx,x,y,3,'255,166,43',alpha*.22);
    }
  }

  function ignite(destination, url, ignition) {
    const { layer, canvas } = createLayer(themeFor(destination), 'burning');
    const drawing = setupCanvas(canvas);
    if (!drawing) { location.assign(url); return; }
    const sections = maskSections();
    const cx = Math.round(Math.max(0, Math.min(drawing.w, ignition.x)));
    const cy = Math.round(Math.max(0, Math.min(drawing.h, ignition.y)));
    const maxRadius = Math.max(
      Math.hypot(cx, cy), Math.hypot(drawing.w - cx, cy),
      Math.hypot(cx, drawing.h - cy),
      Math.hypot(drawing.w - cx, drawing.h - cy)
    ) * 1.27 + 85;
    const seed = (cx * .013 + cy * .021) % TAU;

    ROOT.classList.add('pf-leaving');
    let start = 0;
    let navigated = false;
    const navigate = () => {
      if (navigated) return;
      navigated = true;
      // Remove the full visible page even if requestAnimationFrame was throttled.
      sections.forEach(({node}) => { node.style.clipPath = 'polygon(0 0, 0 0, 0 0)'; node.style.webkitClipPath = node.style.clipPath; });
      location.assign(url);
    };

    function frame(timestamp) {
      if (!start) start = timestamp;
      const elapsed = Math.min(BURN_MS, timestamp - start);
      const p = elapsed / BURN_MS;

      // The flame catches first; only then does it consume the paper.
      let radius;
      if (p <= .20) {
        const q = p / .20;
        radius = 2 + q * q * 35;
      } else {
        const q = (p - .20) / .80;
        const smooth = q * q * (3 - 2 * q);
        radius = 37 + (maxRadius - 37) * smooth;
      }

      const contour = contourFor(cx, cy, radius, elapsed / 1000, seed);
      try {
        setHole(sections, contour);
        drawBurn(drawing, cx, cy, radius, elapsed, contour, seed);
      } catch (_) { navigate(); return; }

      if (p >= 1) navigate();
      else frameId = requestAnimationFrame(frame);
    }

    frameId = requestAnimationFrame(frame);
    // Hidden tabs may throttle requestAnimationFrame: never strand navigation.
    setTimeout(navigate, BURN_MS + 200);
    return layer;
  }

  function initialize() {
    if (arrival && enabled) {
      const { veil } = createLayer(themeFor(location.pathname), 'entering');
      ROOT.classList.add('pf-ready');
      const done = () => cleanup();
      veil.addEventListener('animationend', (event) => {
        if (event.target === veil && event.animationName === 'pf-ash-reveal') done();
      });
      setTimeout(done, REVEAL_MS + 150);
    }

    let leaving = false;
    document.addEventListener('click', (event) => {
      if (!enabled || leaving || event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      const origin = event.target instanceof Element ? event.target : null;
      const anchor = origin && origin.closest('a[href]');
      if (!anchor || anchor.hasAttribute('download') ||
          anchor.hasAttribute('data-no-transition') ||
          (anchor.target && anchor.target !== '_self')) return;

      let url;
      try { url = new URL(anchor.href, location.href); }
      catch (_) { return; }
      if (url.origin !== location.origin ||
          !['http:', 'https:'].includes(url.protocol) ||
          url.pathname === location.pathname) return;

      try {
        sessionStorage.setItem(KEY, JSON.stringify({
          path: url.pathname,
          at: Date.now()
        }));
      } catch (_) {
        return; // A normal link remains usable if storage is disabled.
      }

      // Mouse or touch: ignite where the link was pressed.
      // Keyboard activation: use the center of the activated link.
      const rect = anchor.getBoundingClientRect();
      const pointerClick = event.detail > 0 &&
        Number.isFinite(event.clientX) && Number.isFinite(event.clientY);
      const ignition = {
        x: pointerClick ? event.clientX : rect.left + rect.width / 2,
        y: pointerClick ? event.clientY : rect.top + rect.height / 2
      };

      event.preventDefault();
      leaving = true;
      try {
        ignite(url.pathname, url.href, ignition);
      } catch (_) {
        location.assign(url.href); // Never block a link on animation failure.
      }
    });

    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        leaving = false;
        cleanup();
        try { sessionStorage.removeItem(KEY); } catch (_) {}
      }
    });
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
