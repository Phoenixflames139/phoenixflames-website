/* Phoenixflames – Contact Staff visual configurator.
   Approved baseline: EUR 150, 150 cm, 20 mm OD / 2 mm wall, GOAT Grip, Two Beat Isis.
   Shortening gives no discount; longer shafts require a surcharge, amount pending.
   Other unapproved surcharges remain null; do not offer a bare shaft. */
(() => {
  'use strict';
  const de = document.documentElement.lang === 'de';
  const T = (g,e) => de ? g : e;
  const catalogue = {
    basePrice: 150,
    standard: { length: '150', diameter: '20', grip: 'goat', wick: 'two-beat-isis', weight: 'unspecified' },
    options: {
      weight: [
        {value:'unspecified',label:T('Keine Präferenz','No preference')},
        {value:'light',label:T('Leicht','Light'),core:18},
        {value:'medium',label:T('Mittel','Medium'),core:32},
        {value:'heavy',label:T('Schwer','Heavy'),core:50}
      ],
      length: ['140','150','160'].map(value => ({value, label:value+' cm', surcharge:Number(value)<=150?0:null})),
      diameter: [{value:'20',label:'20 × 2 mm',surcharge:0}],
      grip: [
        {value:'goat',label:'GOAT Grip',color:'#252729',highlight:'#777a7b',visualThickness:6,pattern:'staff-grip-goat',surcharge:0},
        {value:'oscar',label:'Oscar Grip',color:'#454749',highlight:'#858788',visualThickness:9,pattern:'staff-grip-oscar',surcharge:null},
        {value:'gora',label:'Gora Grip',color:'#303234',highlight:'#66696b',visualThickness:7,pattern:'staff-grip-gora',surcharge:null}
      ],
      wick: [
        {value:'two-beat-isis',label:'Two Beat Isis',visualWidth:76,visualHeight:42.5,surcharge:0},
        {value:'three-beat-crown-sinnet',label:'Three Beat Crown Sinnet',visualWidth:101,visualHeight:38,surcharge:null},
        {value:'dna-rapture',label:'DNA Wrapture',visualWidth:74,visualHeight:38.6,surcharge:null},
        {value:'monkey-fist',label:'Monkey Fist',visualWidth:46,visualHeight:59,surcharge:null},
        {value:'sushi-roll',label:'Sushi Roll',visualWidth:74,visualHeight:49,surcharge:null}
      ]
    }
  };
  const keys = Object.keys(catalogue.standard);
  const editableKeys = keys.filter(k => k !== 'diameter');
  const option = (key,value) => catalogue.options[key].find(o => o.value === value);
  const label = {length:T('Stablänge','Staff length'),diameter:T('Durchmesser','Diameter'),grip:'Grip',wick:'Wick',weight:T('Gewichtswunsch','Weight preference')};
  const validConfig = values => keys.every(k => !!option(k,values[k]));
  const isStandard = values => keys.every(k => k==='weight' || values[k] === catalogue.standard[k]);
  function priceFor(values){
    const costs=keys.filter(k=>k!=='weight').map(k=>option(k,values[k]).surcharge);
    if (!Number.isFinite(catalogue.basePrice) || costs.some(n=>!Number.isFinite(n))) return null;
    return catalogue.basePrice + costs.reduce((a,b)=>a+b,0);
  }
  function dryWeightEstimate(values){
    const lengthCm=Number(values.length);
    // Reference build: 20 × 2 mm tube and a fitted beech core.
    // 0.72 g/cm³ is the typical air-dry density of beech.
    const tubeGrams=Math.PI*(1-.8**2)*lengthCm*2.7;
    const fullCoreGrams=Math.PI*.8**2*lengthCm*.72;
    // Juggling Calling lists 105 g per GOAT Grip roll, enough for
    // 85–95 cm on diameters bracketing the 20 mm shaft.
    const gripLengthCm=lengthCm*.48;
    const goatRollGrams=105;
    // The preview shows this percentage of the shaft at each end.
    const core=option('weight',values.weight).core;
    const lowFill=(core??18)/50;
    const highFill=(core??50)/50;
    const low=tubeGrams+5*37+goatRollGrams*gripLengthCm/95+15+fullCoreGrams*lowFill;
    const high=tubeGrams+5*44+goatRollGrams*gripLengthCm/85+35+fullCoreGrams*highFill;
    const format=new Intl.NumberFormat(de?'de-DE':'en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
    const roundedKg=grams=>format.format(Math.round(grams/50)*.05);
    const range=roundedKg(low)+'–'+roundedKg(high)+' kg';
    const reference=values.grip!==catalogue.standard.grip||values.wick!==catalogue.standard.wick;
    return reference
      ?T('Richtwert mit GOAT Grip & Two Beat Isis, trocken: ','Dry estimate with GOAT Grip & Two Beat Isis: ')+range
      :T('Geschätztes Trockengewicht: ca. ','Estimated dry weight: approx. ')+range;
  }
  function inquiryText(values){
    return [
      T('Unverbindliche Anfrage – Contact Staff (Konfigurationsentwurf)','Non-binding inquiry – Contact Staff (configuration concept)'),
      T('Modell: ','Model: ') + (isStandard(values)?T('Standardmodell','Standard model'):'Custom Build'),
      ...keys.map(k=>label[k]+': '+option(k,values[k]).label),
      '',
      T('Bitte bestätigt mir Machbarkeit, finale Spezifikationen und Preis.','Please confirm feasibility, final specifications and price.')
    ].join('\n');
  }
  // Existing booking form: carry only known configuration values into the
  // editable message. Never submit automatically.
  const booking = document.querySelector('.booking-form');
  if (booking) {
    const params=new URLSearchParams(location.search);
    if(params.get('tool')!=='contact-staff')return;
    const values=Object.fromEntries(keys.map(k=>[k,params.get(k) ?? (k==='weight'?catalogue.standard.weight:null)]));
    if(!validConfig(values))return;
    const type=booking.querySelector('#request-type'), message=booking.querySelector('#message');
    if(type)type.value='Fire Tool';
    if(message&&!message.value)message.value=inquiryText(values);
    return;
  }
  const studio=document.querySelector('[data-staff-studio]');
  if(!studio)return;
  const svg=studio.querySelector('.staff-model');
  const controls=Object.fromEntries(editableKeys.map(k=>[k,studio.querySelector('[data-staff-option="'+k+'"]')]));
  const el=id=>studio.querySelector('[data-part="'+id+'"]');
  const request=studio.querySelector('.staff-request');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let values={...catalogue.standard}, view='full', camera=[0,0,900,300], frame=0, geometry;
  for(const key of editableKeys){
    for(const entry of catalogue.options[key]){
      const opt=document.createElement('option');
      opt.value=entry.value;opt.textContent=entry.label;
      controls[key].appendChild(opt);
    }
    controls[key].value=values[key];
  }
  function attrs(node, object){for(const [k,v] of Object.entries(object))node.setAttribute(k,String(v));}
  // Original, illustrative SVG product assets; exact handmade knot geometry is not implied.
  const renderedWicks = new Set(['two-beat-isis','three-beat-crown-sinnet','monkey-fist','dna-rapture']);
  const wickAsset = kind => '/assets/wicks/'+kind+(kind==='dna-rapture'?'.webp?v=5':kind==='three-beat-crown-sinnet'?'.webp?v=3':renderedWicks.has(kind)?'.webp?v=2':'.svg?v=1');
  function wickArt(kind){
    return '<image href="'+wickAsset(kind)+'" width="100" height="60" preserveAspectRatio="none"/>';
  }
  // Preload all variants so changing models does not flash a blank wick.
  for(const entry of catalogue.options.wick){const img=new Image();img.src=wickAsset(entry.value);}
  function renderModel(){
    const length=Number(values.length), diameter=Number(values.diameter);
    const grip=option('grip',values.grip),wick=option('wick',values.wick);
    const width=690*length/150, x1=450-width/2, x2=450+width/2;
    const shaft=14*diameter/25, gripHeight=shaft+grip.visualThickness, gripWidth=width*.48;
    const gw=wick.visualWidth,gh=wick.visualHeight*diameter/25;
    const insulationHeight=shaft+3.2;
    const leftGrip=450-gripWidth/2,rightGrip=450+gripWidth/2;
    const insulationWidth=Math.max(0,leftGrip-x1-gw+4);
    for(const [side,x] of [['left',x1+gw-2],['right',rightGrip-2]]){
      for(const suffix of ['Insulation','InsulationTexture'])attrs(el(side+suffix),{x,y:150-insulationHeight/2,width:insulationWidth,height:insulationHeight,rx:1.6});
    }
    geometry={x1,x2,width,gw,gh,gripWidth};
    const inset=renderedWicks.has(wick.value)?gw/2:0;
    attrs(el('shaft'),{x:x1+inset,y:150-shaft/2,width:width-2*inset,height:shaft,rx:shaft/2});
    attrs(el('grip'),{x:450-gripWidth/2,y:150-gripHeight/2,width:gripWidth,height:gripHeight,rx:gripHeight/2});
    attrs(el('gripTexture'),{x:450-gripWidth/2,y:150-gripHeight/2,width:gripWidth,height:gripHeight,rx:gripHeight/2});
    attrs(el('gripTexture'),{fill:'url(#'+grip.pattern+')'});
    const unitsPerCm=width/length;
    const tapeY=150-gripHeight/2-.25,tapeHeight=gripHeight+.5;
    attrs(el('centerTape'),{x:450-.17*unitsPerCm,y:tapeY,width:.34*unitsPerCm,height:tapeHeight});
    for(const [side,x] of [['left',leftGrip],['right',rightGrip]]){
      attrs(el(side+'GripTape'),{x:x-.38*unitsPerCm,y:tapeY,width:.76*unitsPerCm,height:tapeHeight});
    }
    const stickerWidth=3*unitsPerCm, stickerCenter=leftGrip-.43*unitsPerCm-stickerWidth/2;
    attrs(el('leftSticker'),{x:-insulationHeight/2,y:-stickerWidth/2,width:insulationHeight,height:stickerWidth,
      transform:'translate('+stickerCenter+' 150) scale(-1 1) rotate(90)'});
    attrs(el('gripColor'),{'stop-color':grip.highlight});attrs(el('gripDark'),{'stop-color':grip.color});
    for(const side of ['left','right']){
      const x=side==='left'?x1:x2-gw;
      const group=el(side+'wick');
      const sx=gw/100,sy=gh/60;
      attrs(group,{transform:side==='left'?'translate('+x+' '+(150-gh/2)+') scale('+sx+' '+sy+')':'translate('+(x+gw)+' '+(150-gh/2)+') scale('+(-sx)+' '+sy+')'});
      group.innerHTML=wickArt(wick.value);
    }
    // The full model remains scaled consistently; detail views are camera zooms.
    el('dimension').textContent=length+' cm';
    attrs(el('measure'),{x1,y1:224,x2,y2:224});
    attrs(el('tickL'),{x1,y1:217,x2:x1,y2:231});
    attrs(el('tickR'),{x1:x2,y1:217,x2,y2:231});
  }
  function targetCamera(){
    if(view==='grip'){const w=Math.max(300,geometry.gripWidth+85);return [450-w/2,150-w/6,w,w/3];}
    if(view==='wick'){const w=Math.max(200,geometry.gh*3.5,geometry.gw+65);const cx=geometry.x2-geometry.gw/2;return [cx-w/2,150-w/6,w,w/3];}
    if(view==='insulation'){const w=240;const cx=(geometry.x1+geometry.gw+450-geometry.gripWidth/2)/2;return [cx-w/2,150-w/6,w,w/3];}
    const w=Math.max(900,geometry.width+110);return [450-w/2,150-w/6,w,w/3];
  }
  function setView(next,instant=false){
    view=next;
    studio.dispatchEvent(new CustomEvent('staff:view',{detail:{view,instant}}));
    const names={full:T('Gesamtansicht','Full view'),grip:T('Grip im Fokus','Grip detail'),wick:T('Wick im Fokus','Wick detail'),insulation:T('Isolierung im Fokus','Insulation detail')};
    studio.querySelector('[data-view-label]').textContent=names[view];
    studio.querySelectorAll('[data-staff-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.staffView===view)));
    const from=camera.slice(),to=targetCamera();
    cancelAnimationFrame(frame);
    const apply=arr=>{camera=arr;svg.setAttribute('viewBox',arr.join(' '));};
    if(reduced||instant){apply(to);return;}
    let start=null;
    const animate=now=>{if(start===null)start=now;const p=Math.min(1,(now-start)/320),q=1-Math.pow(1-p,3);apply(from.map((v,i)=>v+(to[i]-v)*q));if(p<1)frame=requestAnimationFrame(animate);};
    frame=requestAnimationFrame(animate);
  }
  function update(instant=false){
    const core=option('weight',values.weight).core;
    const diagram=studio.querySelector('[data-core-diagram]');
    diagram.hidden=!core;
    if(core)diagram.style.setProperty('--core-length',core+'%');
    studio.querySelector('[data-dry-weight]').textContent=dryWeightEstimate(values);
    renderModel();
    setView(view,instant);
    const standard=isStandard(values);
    studio.querySelector('[data-model-label]').textContent=standard?T('Standardmodell','Standard model'):'Custom Build';
    keys.forEach(k=>studio.querySelector('[data-summary="'+k+'"]').textContent=option(k,values[k]).label);
    const price=priceFor(values);
    studio.querySelector('[data-price]').textContent=price===null?T('Auf Anfrage','On request'):new Intl.NumberFormat(de?'de-DE':'en-IE',{style:'currency',currency:'EUR'}).format(price);
    const params=new URLSearchParams({tool:'contact-staff',...values});
    request.href=(de?'/booking.html':'/en/booking.html')+'?'+params.toString()+'#message';
    request.removeAttribute('aria-disabled');
  }
  for(const key of editableKeys){
    const target=(key==='length'||key==='weight')?'full':key;
    controls[key].addEventListener('focus',()=>setView(target));
    controls[key].addEventListener('pointerdown',()=>setView(target));
    controls[key].addEventListener('change',()=>{if(!option(key,controls[key].value))return;values[key]=controls[key].value;view=target;update();});
  }
  studio.querySelectorAll('[data-staff-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.staffView)));
  studio.querySelector('.staff-reset').addEventListener('click',()=>{values={...catalogue.standard};editableKeys.forEach(k=>controls[k].value=values[k]);view='full';update();});
  update(true);
})();
