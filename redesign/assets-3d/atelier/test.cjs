// Offline unit tests for the generated page and the development checker.
// This tiny DOM fixture exercises state and markup only, not browser layout.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'), zlib=require('node:zlib');
const read=f=>fs.readFileSync(f,'utf8');
function readPngR(p){
  const b=fs.readFileSync(p);let pos=8,w=0,h=0,ct=0,chunks=[];
  while(pos<b.length){const ln=b.readUInt32BE(pos),typ=b.toString('ascii',pos+4,pos+8),d=b.subarray(pos+8,pos+8+ln);pos+=12+ln;if(typ==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9]}else if(typ==='IDAT')chunks.push(d);else if(typ==='IEND')break}
  const bpp=ct===0?1:ct===2?3:4,raw=zlib.inflateSync(Buffer.concat(chunks)),stride=w*bpp,out=Buffer.alloc(h*stride);
  for(let y=0;y<h;y++){const ft=raw[y*(stride+1)],rs=y*(stride+1)+1,rd=y*stride;for(let x=0;x<stride;x++){const v=raw[rs+x],a=x>=bpp?out[rd+x-bpp]:0,u=y>0?out[rd-stride+x]:0,c=y>0&&x>=bpp?out[rd-stride+x-bpp]:0;let val=v;if(ft===1)val=(v+a)&255;else if(ft===2)val=(v+u)&255;else if(ft===3)val=(v+((a+u)>>1))&255;else if(ft===4){const pr=a+u-c,pa=Math.abs(pr-a),pb=Math.abs(pr-u),pc=Math.abs(pr-c);val=(v+(pa<=pb&&pa<=pc?a:pb<=pc?u:c))&255}out[rd+x]=val}}
  const r=new Uint8Array(w*h);for(let i=0;i<w*h;i++)r[i]=out[i*bpp];return r;
}
const file=process.argv[2]||'index.html', page=read(file);
function fixture(opts={}){
  const elements={};
  const captured=[];
  class El{
    constructor(tag){
      Object.assign(this,{tag,style:{},attrs:{},dataset:{},value:'',children:[],clientWidth:640,clientHeight:400,className:'',offsetWidth:640,hidden:false,listeners:{},parentNode:null});
      const self=this;
      this.classList={
        add(cls){const set=new Set(self.className.split(/\s+/).filter(Boolean));set.add(cls);self.className=[...set].join(' ')},
        remove(cls){const set=new Set(self.className.split(/\s+/).filter(Boolean));set.delete(cls);self.className=[...set].join(' ')},
        toggle(cls,force){const set=new Set(self.className.split(/\s+/).filter(Boolean));const on=force===undefined?!set.has(cls):Boolean(force);if(on)set.add(cls);else set.delete(cls);self.className=[...set].join(' ');return on},
        contains(cls){return self.className.split(/\s+/).includes(cls)}
      };
    }
    set innerHTML(html){
      this.html=html;this.buttons=[];this.attrMap={};
      if(this!==elements.main&&this!==elements.tileGrid)return;
      for(const a of html.matchAll(/<(\w+)([^>]*?\bid="([\w-]+)"[^>]*)>/g)){
        const el=new El(a[1]);
        for(const x of a[2].matchAll(/\b(aria-hidden|role|aria-describedby)="([^"]*)"/g))el.attrs[x[1]]=x[2];
        if(/\bhidden\b/.test(a[2]))el.hidden=true;
        if(/\bdisabled\b/.test(a[2]))el.disabled=true;
        elements[a[3]]=el;
      }
      for(const m of html.matchAll(/<button\b([^>]*)>/g)){
        const attrStr=m[1];
        const b=new El('button');
        for(const d of attrStr.matchAll(/data-([\w-]+)="([^"]*)"/g))b.dataset[d[1]]=d[2];
        const ap=attrStr.match(/aria-pressed="([^"]*)"/);if(ap)b.attrs['aria-pressed']=ap[1];
        const ad=attrStr.match(/aria-describedby="([^"]*)"/);if(ad)b.attrs['aria-describedby']=ad[1];
        if(/\bdisabled\b/.test(attrStr))b.disabled=true;
        const idm=attrStr.match(/\bid="([\w-]+)"/);if(idm){elements[idm[1]]=b;}
        if(b.dataset.j!==undefined)this.buttons.push(b);
        else if(b.dataset.grade!==undefined)(this.attrMap['[data-grade]']??=[]).push(b);
        else if(b.dataset.type!==undefined)(this.attrMap['[data-type]']??=[]).push(b);
        else if(b.dataset.rec!==undefined)(this.attrMap['[data-rec]']??=[]).push(b);
      }
      for(const m of html.matchAll(/<a\b([^>]*data-lid="[^"]*"[^>]*)>/g)){
        const a=new El('a');
        for(const d of m[1].matchAll(/data-([\w-]+)="([^"]*)"/g))a.dataset[d[1]]=d[2];
        (this.attrMap['[data-lid]']??=[]).push(a);
      }
      for(const m of html.matchAll(/<li\b([^>]*data-lg="[^"]*"[^>]*)>/g)){
        const li=new El('li');
        for(const d of m[1].matchAll(/data-([\w-]+)="([^"]*)"/g))li.dataset[d[1]]=d[2];
        (this.attrMap['[data-lg]']??=[]).push(li);
      }
    }
    get innerHTML(){return this.html}
    set textContent(v){this.html='';this.text=v}
    get textContent(){return this.text||''}
    querySelector(sel){
      const tag=sel.replace('.','');
      return this.children.find(c=>c.tag===tag)||Object.assign(new El(tag),{parentElement:this})
    }
    querySelectorAll(sel){
      if(sel==='[data-j]')return this.buttons||[];
      return (this.attrMap&&this.attrMap[sel])||[];
    }
    append(...items){
      for(const it of items){
        this.children.push(it);
        if(it&&typeof it==='object'){it.parentNode=this;if(it.id)elements[it.id]=it;}
      }
    }
    removeChild(child){this.children=this.children.filter(c=>c!==child);if(child)child.parentNode=null}
    remove(){if(this.parentNode&&this.parentNode.removeChild)this.parentNode.removeChild(this)}
    addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
    removeEventListener(type,fn){if(this.listeners[type])this.listeners[type]=this.listeners[type].filter(f=>f!==fn)}
    replaceChildren(){this.children=[]}
    add(){}focus(){elements._focused=this}scrollIntoView(){}
    setPointerCapture(id){captured.push(id)}
    removeAttribute(name){delete this.attrs[name]}
    setAttribute(name,v){this.attrs[name]=v}
    getAttribute(name){return this.attrs[name]}
    getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight}}
    getContext(){return null}
  }
  const head=new El('head'),winListeners={};
  const globals={console,URLSearchParams,Option:El,location:{hash:''},
    window:{scrollTo(){},addEventListener(t,f){(winListeners[t]??=[]).push(f)},removeEventListener(t,f){if(winListeners[t])winListeners[t]=winListeners[t].filter(x=>x!==f)}},
    document:{head,getElementById:id=>elements[id]??=new El(id),documentElement:{},createElement:tag=>{const el=new El(tag);return el},querySelector:s=>elements[s]??=new El(s)}};
  globals.window.document=globals.document;
  if(opts.globals)Object.assign(globals,opts.globals);
  const ctx=vm.createContext(globals);
  return {run:s=>vm.runInContext(s,ctx,{displayErrors:false}),ctx,e:elements,captured,head,winListeners};
}
function app(){
  const {run,e,ctx,captured}=fixture();
  assert(!/HERO_IMAGE|ICON_IMAGE|MONO_FONT|\/\*DATABASE\*\//.test(page));
  // Stage 1 A3 & A4 static CSS/template guards
  assert(page.includes('.rotate input{height:44px}')&&!page.includes('#angle{height:44px}'));
  assert(page.includes('.syringeSvg .tickOdd{display:none}')&&page.includes('.syringeSvg .tickLbl{font-size:22px}'));
  assert(page.includes('button:not(.dot)[aria-pressed=true].linked'));
  assert(page.includes('aria-hidden="true"')&&page.includes('role="tooltip"'));
  for(const [,s] of page.matchAll(/<script>([\s\S]+?)<\/script>/g))run(s);
  const db=run('DB'),ids=Object.keys(db);
  if(file==='index.html')assert.equal(ids.length,9);
  function route(hash){ctx.location.hash='#'+hash;run('render()');assert(!/undefined|NaN/.test(e.main.innerHTML.replaceAll(/data:[^"]+/g,'')))}
  let counts={events:0,labels:0,angles:0,links:0};
  for(const lang of ['en','es']){
    run('lang="'+lang+'"');route('home');
    // Stage 1 A2: skip link translates in EN and ES
    assert.equal(e.skip.textContent,lang==='es'?'Saltar al contenido':'Skip to content');
    e.language.onclick();
    assert.equal(e.skip.textContent,lang==='es'?'Skip to content':'Saltar al contenido');
    e.language.onclick();
    assert.equal(e.skip.textContent,lang==='es'?'Saltar al contenido':'Skip to content');
    for(const [k,d] of Object.entries(db)){
      assert(e.tileGrid.innerHTML.includes('#view/'+k));
      assert(e.tileGrid.innerHTML.includes('href="#grades"'));
      route('view/'+k);
      // Task 3: inline legend present for confirmed compounds, omitted for unconfirmed (epi, nad)
      if(['epi','nad'].includes(k))assert(!e.main.innerHTML.includes('id="legend"'));
      else{
        assert(e.main.innerHTML.includes('id="legend"'));
        const items=run('LEGEND.'+k);
        for(const [,en,es] of items)assert(e.main.innerHTML.includes(run('clean('+JSON.stringify(lang==='es'?es:en)+')')),k+' legend '+en);
      }
      assert(e.main.innerHTML.includes('href="#grades"'));
      assert(e.main.innerHTML.includes(run('GRADES.'+k+'.note['+(lang==='es'?1:0)+']')));
      // Stage 3 L1/L2 offline build: Explore in 3D button only on sema/reta/epi/nad, disabled with exact EN/ES copy
      const hasLive3d=['sema','reta','epi','nad'].includes(k);
      assert.equal(e.main.innerHTML.includes('id="live3dBtn"'),hasLive3d,k+' live3dBtn');
      if(hasLive3d){
        assert.equal(e.live3dBtn.disabled,true,k+' offline live3dBtn must be disabled');
        assert(e.main.innerHTML.includes(lang==='es'?'Explorar en 3D':'Explore in 3D'),k+' live3dBtn label');
        assert(e.main.innerHTML.includes(lang==='es'?'La vista 3D en vivo está disponible en la versión en línea':'The live 3D view is available in the online version'),k+' offline note');
      }
      assert(e.main.innerHTML.includes('WADA'));
      // Stage 1 A6: anti-doping lines start capitalized for reta and epi; ghkcu keeps prefix
      if(k==='reta'||k==='epi')assert(e.main.innerHTML.includes(lang==='es'?'No figura por nombre':'Not named on the List'),k);
      if(k==='ghkcu')assert(e.main.innerHTML.includes(lang==='es'?'Uso inyectable: no figura':'Injectable use: not named'),k);
      // Stage 1 B2: sweep compounds render sweep gauge with accessible EN/ES text; spin compounds omit it
      if(d.mode==='sweep'){
        assert(e.main.innerHTML.includes('id="sweepGauge"'));
        assert(e.sweepText.value.includes(lang==='es'?'Ángulo ':'Angle '));
        assert(e.sweepText.value.includes('−'));
        assert(e.sweepText.value.includes(lang==='es'?' de ':' of ')&&e.sweepText.value.includes(lang==='es'?' a ':' to '));
      }else{
        assert(!e.main.innerHTML.includes('id="sweepGauge"'));
      }
      e.zoom.onclick();assert.equal(e.zoom.attrs['aria-pressed'],'true');
      // Task 9 + Stage 1 A1 & A5: 2x zoom drag-to-pan (including from active pin) without DOM churn or src reset
      assert(e.stage.classList.contains('zoomed'));
      assert.equal(e.resetView.disabled,false);
      const tBefore=e.molecule.style.transform;
      e.stage.onpointerdown({clientX:200,clientY:200,pointerId:1,target:{closest:()=>null}});
      e.stage.onpointermove({clientX:80,clientY:120});
      e.stage.onlostpointercapture();
      const tAfter=e.molecule.style.transform;
      assert(tAfter.includes('scale(2)'));
      if(k==='reta'){
        // Wide scene has room to pan; verify transform & pins shift with ZERO pin rebuilds and ZERO img.src resets
        e.main.querySelectorAll('[data-rec]').find(b=>b.dataset.rec==='rec_8YW4').onclick();
        const tRec=e.molecule.style.transform;
        let rebuilds=0,srcSets=0;
        const origReplace=e.pins.replaceChildren.bind(e.pins);
        e.pins.replaceChildren=()=>{rebuilds++;return origReplace()};
        let storedSrc=e.molecule.src;
        Object.defineProperty(e.molecule,'src',{configurable:true,get:()=>storedSrc,set:v=>{srcSets++;storedSrc=v}});
        // A1: drag starting on centered active pin pans and suppresses pin click
        const activePin=e.pins.children.find(p=>p.attrs['aria-pressed']==='true');
        const cap0=captured.length;
        e.stage.onpointerdown({clientX:200,clientY:200,pointerId:20,target:{closest:()=>activePin}});
        assert.equal(captured.length,cap0);
        e.stage.onpointermove({clientX:202,clientY:201});
        assert.equal(captured.length,cap0);
        e.stage.onpointermove({clientX:260,clientY:240});
        assert.equal(captured.length,cap0+1);
        e.stage.onpointermove({clientX:280,clientY:255});
        assert.equal(rebuilds,0,'must not rebuild pins during 2x pan');
        assert.equal(srcSets,0,'must not reset img.src during 2x pan');
        assert.notEqual(e.molecule.style.transform,tRec);
        const m=e.molecule.style.transform.match(/translate\(([-\d.]+)%,([-\d.]+)%\)/);
        assert(m&&+m[1]>=-100&&+m[1]<=0&&+m[2]>=-100&&+m[2]<=0,e.molecule.style.transform);
        e.stage.onpointerup();
        // Post-drag synthesized click must be suppressed (keeps transform)
        const tHeld=e.molecule.style.transform;
        activePin.onclick();
        assert.equal(e.molecule.style.transform,tHeld);
        // Tap with <=4px movement must NOT capture and must allow pin onclick
        const cap1=captured.length;
        e.stage.onpointerdown({clientX:200,clientY:200,pointerId:21,target:{closest:()=>activePin}});
        e.stage.onpointermove({clientX:202,clientY:201});
        e.stage.onpointerup();
        assert.equal(captured.length,cap1);
        delete e.molecule.src;e.molecule.src=storedSrc;
        e.pins.replaceChildren=origReplace;
      }
      e.resetView.onclick();
      assert.equal(e.zoom.attrs['aria-pressed'],'false');
      assert(!e.stage.classList.contains('zoomed'));
      assert.equal(e.resetView.disabled,true);
      assert(tBefore.includes('scale(2)')&&e.molecule.style.transform.includes('scale(1)'));
      const fBefore=+e.angle.value;
      e.stage.onpointerdown({clientX:100,clientY:100,pointerId:3,target:{closest:()=>null}});
      e.stage.onpointermove({clientX:180,clientY:100});
      e.stage.onpointerup();
      assert.notEqual(+e.angle.value,fBefore);
      e.resetView.onclick();
      assert.equal(e.main.buttons.length>0,true);
      for(let j=0;j<d.labels.length;j++){
        const btn=e.main.buttons.find(b=>+b.dataset.j===j);
        assert(btn,k+' '+j);btn.onclick();
        assert.equal(btn.attrs['aria-pressed'],'true');
        assert(e.labelTitle.textContent&&e.labelText.textContent);
        if(d.labels[j].kind==='residue')assert(e.longName.textContent,d.labels[j].text);
        assert(d.data[e.angle.value].p[j][3],k+' invisible '+j);
        counts.labels++;
      }
      for(let i=0;i<48;i++){
        e.angle.value=i;e.angle.oninput();assert.equal(e.molecule.src,d.images[i]);
        assert(e.pins.children.length<=6);counts.angles++;
      }
      // Task 2: pins are keyboard-reachable, sorted left-to-right, and bidirectionally linked
      const pin0=e.pins.children[0];
      assert.equal(pin0.tabIndex,0);
      assert(pin0.attrs['aria-pressed']==='true'||pin0.attrs['aria-pressed']==='false');
      assert(e.pins.children.every((p,idx,arr)=>idx===0||parseFloat(p.style.left)>=parseFloat(arr[idx-1].style.left)-0.001));
      const pj=+pin0.dataset.j;
      pin0.onpointerenter();
      assert(pin0.classList.contains('linked'));
      assert(e.main.buttons.filter(b=>+b.dataset.j===pj).every(b=>b.classList.contains('linked')));
      pin0.onpointerleave();
      assert(!pin0.classList.contains('linked'));
      const btn0=e.main.buttons.find(b=>+b.dataset.j===pj);
      btn0.onfocus();
      assert(pin0.classList.contains('linked'));
      btn0.onblur();
      assert(!pin0.classList.contains('linked'));
      let prevented=false;pin0.onkeydown({key:'Enter',preventDefault(){prevented=true}});
      assert(prevented&&e.pins.children.find(p=>+p.dataset.j===pj).attrs['aria-pressed']==='true');
      // Stage 1 B3: ghost pin on unrendered/non-key/occluded hover and hint when outside frame
      if(k==='sema'){
        e.angle.value=24;e.angle.oninput();
        const aibIdx=d.labels.findIndex(l=>l.id==='r8');
        const r15Idx=d.labels.findIndex(l=>l.id==='r15');
        assert(!e.pins.children.some(p=>+p.dataset.j===aibIdx),'r8 should be suppressed at frame 24');
        e.main.buttons.find(b=>+b.dataset.j===aibIdx).onfocus();
        assert.equal(e.ghostLayer.children.length,1);
        assert(e.ghostLayer.children[0].classList.contains('ghostPin'));
        e.main.buttons.find(b=>+b.dataset.j===aibIdx).onblur();
        assert.equal(e.ghostLayer.children.length,0);
        e.main.buttons.find(b=>+b.dataset.j===r15Idx).onpointerenter();
        assert.equal(e.ghostLayer.children.length,1);
        e.main.buttons.find(b=>+b.dataset.j===r15Idx).onpointerleave();
      }
      if(k==='tb5'){
        e.angle.value=47;e.angle.oninput();
        const k7Idx=d.labels.findIndex(l=>l.id==='k7');
        e.main.buttons.find(b=>+b.dataset.j===k7Idx).onfocus();
        assert.equal(e.ghostLayer.children.length,1);
        assert(e.ghostLayer.children[0].classList.contains('hiddenPoint'));
        e.main.buttons.find(b=>+b.dataset.j===k7Idx).onblur();
      }
      if(k==='reta'){
        e.main.querySelectorAll('[data-rec]').find(b=>b.dataset.rec==='rec_8YW3').onclick();
        const r85=d.labels.findIndex(l=>l.id==='rec_8YW5');
        e.main.buttons.find(b=>+b.dataset.j===r85).onfocus();
        assert.equal(e.ghostLayer.children.length,0);
        assert.equal(e.ghostHint.hidden,false);
        assert.equal(e.ghostHint.textContent,lang==='es'?'No es visible desde este ángulo: selecciónalo para girar hacia él':'Not visible from this angle — select to turn to it');
        e.main.buttons.find(b=>+b.dataset.j===r85).onblur();
        assert.equal(e.ghostHint.hidden,true);
        e.resetView.onclick();
      }
      // Task 4 + Stage 1 A6: tour controls, Reset view enabled during tour, monotonic sweep stops
      e.resetView.onclick();
      assert(e.endTour.hidden&&e.tourCount.hidden);
      assert.equal(e.resetView.disabled,true);
      e.tour.onclick();
      assert(!e.endTour.hidden&&!e.tourCount.hidden);
      assert.equal(e.resetView.disabled,false,'Reset view must stay enabled during tour');
      assert(e.tourCount.textContent.includes(lang==='es'?'Parada 1 de ':'Stop 1 of '));
      const tLen=d.labels.filter(l=>l.tier==='key').length;
      const expectedStops=k==='cjc'?tLen:Math.min(5,tLen);
      assert(e.tourCount.textContent.includes(String(expectedStops)));
      const tourFrames=[+e.angle.value];
      for(let i=1;i<expectedStops;i++){e.tour.onclick();tourFrames.push(+e.angle.value)}
      if(d.mode==='sweep'){
        for(let i=1;i<tourFrames.length;i++)assert(tourFrames[i]>=tourFrames[i-1],k+' tour reversed: '+tourFrames.join(','));
      }
      assert(e.tourCount.textContent.includes((lang==='es'?'Parada ':'Stop ')+expectedStops));
      assert(e.tour.textContent.includes(lang==='es'?'Repetir recorrido':'Restart tour'));
      e.endTour.onclick();
      assert(e.endTour.hidden&&e.tourCount.hidden);
      assert(e.tour.textContent.includes(lang==='es'?'Iniciar recorrido':'Take the tour'));
      if(+e.angle.value===run('defaultFrame("'+k+'")'))assert.equal(e.resetView.disabled,true);
      // Task 5: retatrutide receptor focus buttons zoom onto rec_8YW3 / rec_8YW4 / rec_8YW5
      if(k==='reta'){
        assert(e.main.innerHTML.includes(lang==='es'?'complejo izquierdo (8YW3)':'left (8YW3) complex only'));
        const recBtns=e.main.querySelectorAll('[data-rec]');
        assert.equal(recBtns.length,3);
        for(const rId of ['rec_8YW3','rec_8YW4','rec_8YW5']){
          const rb=recBtns.find(b=>b.dataset.rec===rId);
          assert(rb,rId);rb.onclick();
          assert.equal(e.zoom.attrs['aria-pressed'],'true');
          assert.equal(rb.attrs['aria-pressed'],'true');
          assert(e.molecule.style.transform.includes('scale(2)'));
          assert.equal(e.glowCanvas.style.transform,e.molecule.style.transform);
          assert(e.labelTitle.textContent.length>0);
        }
        // Clicking the active receptor button zooms back out to 1x
        recBtns.find(b=>b.dataset.rec==='rec_8YW5').onclick();
        assert.equal(e.zoom.attrs['aria-pressed'],'false');
        assert(e.molecule.style.transform.includes('scale(1)'));
        assert.equal(e.glowCanvas.style.transform,e.molecule.style.transform);
      }
      if(k==='sema'||k==='reta')assert(e.main.innerHTML.includes('href="#compare/sema-reta"'));
      // Stage 1 C1-C5: timeline <-> structure links both ways
      for(const [i,event] of d.events.entries()){
        route('timeline/'+k+'/'+i);
        assert(e.main.innerHTML.includes('href="#grades"'));
        assert(e.main.innerHTML.includes(run('GRADES.'+k+'.note['+(lang==='es'?1:0)+']')));
        assert(e.main.innerHTML.includes(event['headline_'+lang]));
        assert(e.main.innerHTML.includes(event['body_'+lang]));
        assert(e.main.innerHTML.includes('/'+event.pmid+'/'));
        const nct=run('trials['+event.pmid+']');
        if(nct)assert(e.main.innerHTML.includes('https://clinicaltrials.gov/study/NCT'+nct));
        const lids=event.labels?event.labels.split('|').filter(Boolean):[];
        if(lids.length){
          assert(e.main.innerHTML.includes('id="partLinks"'));
          assert(e.main.innerHTML.includes(lang==='es'?'Verlo en la estructura':'See it in the structure'));
          for(const lid of lids)assert(e.main.innerHTML.includes('href="#view/'+k+'/'+lid+'"'),k+' '+i+' '+lid);
        }else{
          assert(!e.main.innerHTML.includes('id="partLinks"'),k+' unexpected link '+i);
        }
        if(i<d.events.length-1){e.next.onclick();assert.equal(ctx.location.hash,'timeline/'+k+'/'+(i+1))}
        counts.events++;
      }
      // Verify every linked label deep-link opens viewer on that label & links back to timeline
      for(const [i,event] of d.events.entries()){
        const lids=event.labels?event.labels.split('|').filter(Boolean):[];
        for(const lid of lids){
          route('view/'+k+'/'+lid);
          const idx=d.labels.findIndex(l=>l.id===lid);
          assert(idx>=0,k+' missing label '+lid);
          assert.equal(e.main.buttons.find(b=>+b.dataset.j===idx).attrs['aria-pressed'],'true');
          assert(d.data[e.angle.value].p[idx][3],k+' deep-link hidden '+lid);
          assert.equal(e.partStudies.hidden,false);
          assert(e.partStudies.innerHTML.includes(lang==='es'?'Estudios sobre esta parte':'Studies about this part'));
          assert(e.partStudies.innerHTML.includes('href="#timeline/'+k+'/'+i+'"'));
          counts.links++;
        }
      }
      route('home');
    }
    // Verify language toggle preserves changed label on a deep-linked URL (#view/ghkcu/n_his -> pick lys -> ES/EN)
    route('view/ghkcu/n_his');
    const lysIdx=db.ghkcu.labels.findIndex(l=>l.id==='lys');
    e.main.buttons.find(b=>+b.dataset.j===lysIdx).onclick();
    e.language.onclick();
    assert.equal(e.main.buttons.find(b=>+b.dataset.j===lysIdx).attrs['aria-pressed'],'true');
    e.language.onclick();
    // Task 1: library grade and structure filters (including split grades and empty D state)
    route('home');
    const gradeBtn=g=>e.main.querySelectorAll('[data-grade]').find(b=>b.dataset.grade===g);
    const typeBtn=t=>e.main.querySelectorAll('[data-type]').find(b=>b.dataset.type===t);
    const tileCount=()=>(e.tileGrid.innerHTML.match(/class="tile"/g)||[]).length;
    assert.equal(tileCount(),9);
    gradeBtn('A').onclick();assert.equal(tileCount(),1);assert(e.tileGrid.innerHTML.includes('#view/sema'));
    gradeBtn('B').onclick();assert.equal(tileCount(),4);
    for(const bk of ['ghkcu','reta','cjc','nad'])assert(e.tileGrid.innerHTML.includes('#view/'+bk));
    gradeBtn('C').onclick();assert.equal(tileCount(),6);
    for(const ck of ['ghkcu','bpc','ipa','tb5','epi','nad'])assert(e.tileGrid.innerHTML.includes('#view/'+ck));
    gradeBtn('D').onclick();assert.equal(tileCount(),0);assert(e.tileGrid.innerHTML.includes('resetLibFilters'));
    e.resetLibFilters.onclick();assert.equal(tileCount(),9);
    typeBtn('cryoem').onclick();assert.equal(tileCount(),2);
    gradeBtn('B').onclick();assert.equal(tileCount(),1);assert(e.tileGrid.innerHTML.includes('#view/reta'));
    typeBtn('xray').onclick();gradeBtn('all').onclick();assert.equal(tileCount(),1);assert(e.tileGrid.innerHTML.includes('#view/ghkcu'));
    typeBtn('sequence').onclick();assert.equal(tileCount(),4);
    typeBtn('computed').onclick();assert.equal(tileCount(),2);
    typeBtn('all').onclick();assert.equal(tileCount(),9);
    assert(e.tileGrid.innerHTML.includes('B '+(lang==='es'?'tópico':'topical'))&&e.tileGrid.innerHTML.includes('C '+(lang==='es'?'inyectable':'injectable')));
    assert(e.tileGrid.innerHTML.includes('B precursor')&&e.tileGrid.innerHTML.includes('C IV'));
    assert(e.tileGrid.innerHTML.includes(lang==='es'?'señal de seguridad':'safety signal'));
    route('grades');assert(e.main.innerHTML.includes('id="grades"'));
    // Task 6 + Stage 1 A3: #compare/sema-reta side-by-side compare view + onpointerup stops drag
    route('compare/sema-reta');
    assert(e.main.innerHTML.includes('cmpGrid')&&e.main.innerHTML.includes('cmpTable'));
    for(const pdb of ['7KI0','8YW3','8YW4','8YW5'])assert(e.main.innerHTML.includes(pdb),pdb);
    assert(e.main.innerHTML.includes(lang==='es'?'Aprobada':'Approved'));
    assert(e.main.innerHTML.includes(lang==='es'?'En investigación':'Investigational'));
    assert(e.main.innerHTML.includes('GLP-1, GIP, '+(lang==='es'?'glucagón':'glucagon')));
    assert(!/\b(better|strongest|winner|superior|mejor|más fuerte)\b/i.test(e.main.innerHTML));
    const sf0=+e['cmpAngle-sema'].value,rf0=+e['cmpAngle-reta'].value;
    e['cmpRight-sema'].onclick();assert.equal(e['cmpImg-sema'].src,db.sema.images[sf0+1]);
    e['cmpLeft-reta'].onclick();assert.equal(e['cmpImg-reta'].src,db.reta.images[rf0-1]);
    const cs0=+e['cmpAngle-sema'].value;
    e['cmpStage-sema'].onpointerdown({clientX:100,pointerId:9});
    e['cmpStage-sema'].onpointermove({clientX:180});
    e['cmpStage-sema'].onpointerup();
    const cs1=+e['cmpAngle-sema'].value;
    assert.notEqual(cs1,cs0);
    e['cmpStage-sema'].onpointermove({clientX:260});
    assert.equal(+e['cmpAngle-sema'].value,cs1,'onpointerup must end compare drag');
    for(const category of ['all','human','animal','lab','structure']){
      route('research/'+category);
      const hits=Object.values(db).flatMap(d=>d.events).filter(x=>category==='all'||x.type===category);
      assert.equal((e.main.innerHTML.match(/class="study"/g)||[]).length,hits.length);
      for(const event of hits)assert(e.main.innerHTML.includes(event['headline_'+lang]));
    }
    route('calculator');
    const update=(...values)=>{values.forEach((v,i)=>e['value'+i].value=v);e.value0.oninput()};
    update('15','3','400');assert(e.answer.innerHTML.includes(lang==='en'?'0.08 mL':'0,08 mL'));
    assert(e.syringe.innerHTML.includes('<svg')&&e.syringe.innerHTML.includes('role="img"')&&e.syringe.innerHTML.includes('width="32.00"')&&e.syringe.innerHTML.includes('u100Hatch'));
    assert(e.syringe.innerHTML.includes('viewBox="0 0 448 86"')&&e.syringe.innerHTML.includes('class="tickLbl tickOdd"'));
    assert(e.syringe.innerHTML.includes(lang==='en'?'8 units':'8 unidades')&&e.syringe.innerHTML.includes('100'));
    update('','3','400');assert(!e.answer.innerHTML&&!e.syringe.innerHTML);
    update('15','0','400');assert(!e.answer.innerHTML&&!e.syringe.innerHTML);
    update('15','3','400');update('15','3','20000');assert(!e.answer.innerHTML&&!e.syringe.innerHTML);
    update('15','3','400');update('15','3','10000');assert(!e.answer.innerHTML&&!e.syringe.innerHTML);
    update('15','3','400');update('15','3',lang==='en'?'1,000':'1.000');assert(!e.answer.innerHTML&&!e.syringe.innerHTML);
    update('15','3','400');e.language.onclick();assert(e.answer.innerHTML.includes(lang==='es'?'0.08 mL':'0,08 mL'));
    assert(e.syringe.innerHTML.includes(lang==='es'?'8 units':'8 unidades'));
    e.language.onclick();e.clear.onclick();assert(!e.answer.innerHTML&&!e.syringe.innerHTML);
  }
  // Stage 1 B1 & B2: inertia coasts <= 600 ms (wraps on spin, clamps + nudges on sweep), off under reduced motion
  for(const red of [false,true]){
    let clock=100,nextId=1,rafQ=new Map();
    const globals={
      matchMedia:()=>({matches:red}),
      performance:{now:()=>clock},
      requestAnimationFrame:cb=>{const id=nextId++;rafQ.set(id,cb);return id},
      cancelAnimationFrame:id=>{rafQ.delete(id)}
    };
    const f=fixture({globals});
    for(const [,s] of page.matchAll(/<script>([\s\S]+?)<\/script>/g))f.run(s);
    // Test spin wrap on ghkcu
    f.ctx.location.hash='#view/ghkcu';f.run('render()');
    f.e.angle.value=46;f.e.angle.oninput();
    f.e.stage.onpointerdown({clientX:100,clientY:100,pointerId:1,target:{closest:()=>null}});
    clock=120;f.e.stage.onpointermove({clientX:130,clientY:100});
    clock=140;f.e.stage.onpointermove({clientX:160,clientY:100});
    f.e.stage.onpointerup();
    const relGhk=+f.e.angle.value;
    if(red){assert.equal(rafQ.size,0,'no inertia under reduced motion')}
    else{
      assert(rafQ.size>0,'inertia must schedule rAF');
      let ticks=0;
      while(rafQ.size&&ticks<80){clock+=16;const batch=[...rafQ.values()];rafQ.clear();for(const cb of batch)cb(clock);ticks++}
      assert.equal(rafQ.size,0,'inertia must stop');
      assert(clock-140<=640,'inertia must stop within ~600 ms, took '+(clock-140));
      assert.notEqual(+f.e.angle.value,relGhk,'spin inertia must keep turning');
      assert(+f.e.angle.value>=0&&+f.e.angle.value<=47,'spin frame wraps cleanly');
    }
    // Test sweep clamp + elastic nudge on sema
    f.ctx.location.hash='#view/sema';f.run('render()');
    f.e.angle.value=45;f.e.angle.oninput();
    clock=500;
    f.e.stage.onpointerdown({clientX:100,clientY:100,pointerId:2,target:{closest:()=>null}});
    clock=520;f.e.stage.onpointermove({clientX:150,clientY:100});
    clock=540;f.e.stage.onpointermove({clientX:210,clientY:100});
    f.e.stage.onpointerup();
    assert.equal(+f.e.angle.value,47);
    assert.equal(f.e.stage.classList.contains('nudge-right'),!red);
    f.e.angle.value=0;f.e.angle.oninput();
    clock=700;
    f.e.stage.onpointerdown({clientX:200,clientY:100,pointerId:3,target:{closest:()=>null}});
    clock=720;f.e.stage.onpointermove({clientX:140,clientY:100});
    f.e.stage.onpointerup();
    assert.equal(+f.e.angle.value,0);
    assert.equal(f.e.stage.classList.contains('nudge-left'),!red);
  }
  for(const [x,state] of [['1 1 1000','ok'],['1 1 1000.001','mass'],['10 1.000000001 10000','range'],['1 0.1 1','ok'],['1 2 750','range'],['0 4 40','invalid'],['.1 1 .5','ok'],['4x 4 40','invalid'],['1e6 1 10','invalid'],['1 -1 4','invalid'],['1 0.1 0.0000000001','invalid']]){
    assert.equal(run('calculate('+JSON.stringify(x.split(' '))+').state'),state,x);
  }
  assert.equal(run('numberText(0.000001,"en")'),'0.000001');
  // Stage 2 G1-G5: offline masks bundled, group lookup, hit-testing on real frame-0 mask pixels, drag no-select, empty-region ghost pin fallback, touch hint, compare glow (EN & ES)
  if(file==='index.html'){
    for(const k of ids){
      assert(db[k].masks&&db[k].masks.images.length===48,k+' offline masks');
      assert(db[k].masks.images[0].startsWith('data:image/png;base64,'));
    }
  }
  const ghkArr=readPngR('../renders/masks/ghkcu/000.png');
  const retaArr=readPngR('../renders/masks/reta/000.png');
  const semaArr=readPngR('../renders/masks/sema/024.png');
  const reta24Arr=readPngR('../renders/masks/reta/024.png');
  const findPx=(arr,idx)=>{for(let y=0;y<375;y++)for(let x=0;x<600;x++)if(arr[y*600+x]===idx)return [x,y];throw new Error('idx not found '+idx)};
  for(const lang of ['en','es']){
    for(const touch of [false,true]){
      const f=fixture({globals:{matchMedia:q=>({matches:q.includes('reduce')?true:(touch&&q.includes('coarse'))})}});
      for(const [,s] of page.matchAll(/<script>([\s\S]+?)<\/script>/g))f.run(s);
      f.run('lang="'+lang+'"');
      const mdb=f.run('DB');
      // Group lookup (nested regions)
      assert.deepEqual(Array.from(f.run('maskIndicesFor(DB.ghkcu.masks,"his")')).sort((a,b)=>a-b),[6,10]);
      assert.equal(f.run('labelAtPixel(DB.ghkcu.masks,10)'),'n_his');
      assert.equal(f.run('maskIndicesFor(DB.reta.masks,"pep_8YW3").length'),27);
      // Pre-seed real decoded frame arrays (simulating decoded PNGs in headless Node)
      f.ctx.__seed={ghkcu:ghkArr,reta0:retaArr,reta24:reta24Arr,sema24:semaArr};
      f.run('getMaskState("ghkcu").meta=DB.ghkcu.masks;getMaskState("ghkcu").frames[0]=__seed.ghkcu;getMaskState("ghkcu").active=true;');
      f.run('getMaskState("reta").meta=DB.reta.masks;getMaskState("reta").frames[0]=__seed.reta0;getMaskState("reta").frames[24]=__seed.reta24;getMaskState("reta").active=true;');
      f.run('getMaskState("sema").meta=DB.sema.masks;getMaskState("sema").frames[24]=__seed.sema24;getMaskState("sema").active=true;');
      // Open ghkcu at frame 0
      f.ctx.location.hash='#view/ghkcu';f.run('render()');
      assert.equal(f.e.glowCanvas.attrs['aria-hidden'],'true');
      assert.equal(f.e.glowTip.attrs.role,'tooltip');
      const expHint=touch?(lang==='es'?'Toca la molécula para ver el nombre de sus partes':'Tap the molecule to name its parts'):(lang==='es'?'Señala la molécula para ver el nombre de sus partes':'Point at the molecule to name its parts');
      assert(f.e.main.innerHTML.includes('id="pointHint">'+expHint+'</small>'),expHint);
      // Real frame-0 pixel belonging to 'lys'
      const lysIdx=mdb.ghkcu.masks.ids.indexOf('lys');
      const lysLabelJ=mdb.ghkcu.labels.findIndex(l=>l.id==='lys');
      const [lx,ly]=findPx(ghkArr,lysIdx);
      const pxX=(lx+0.5)/600*640,pxY=(ly+0.5)/375*400;
      // Hover tooltip: shown for pointer, suppressed for touch
      f.e.stage.onpointermove({clientX:pxX,clientY:pxY,pointerType:touch?'touch':'mouse',target:{closest:()=>null}});
      if(touch){
        assert.equal(f.e.glowTip.hidden,true,'no tooltip on touch');
      }else{
        assert.equal(f.e.glowTip.hidden,false,'tooltip shown on hover');
        assert.equal(f.e.glowTip.textContent,lang==='es'?'Extremo de lisina':'Lysine tail');
        assert.equal(f.e.glowCanvas.dataset.glow,'lys');
        assert.equal(f.e.glowCanvas.dataset.empty,'0');
      }
      // Drag (>4px) starting on 'lys' pixel rotates and must NOT select 'lys'
      const f0=+f.e.angle.value;
      f.e.stage.onpointerdown({clientX:pxX,clientY:pxY,pointerId:1,target:{closest:()=>null}});
      f.e.stage.onpointermove({clientX:pxX+60,clientY:pxY,pointerType:touch?'touch':'mouse'});
      f.e.stage.onpointerup({clientX:pxX+60,clientY:pxY});
      assert.notEqual(+f.e.angle.value,f0,'drag must rotate');
      assert.equal(f.e.main.buttons.find(b=>+b.dataset.j===lysLabelJ).attrs['aria-pressed'],'false','drag must not select lys');
      // Tap (<=4px) on 'lys' pixel at frame 0 selects 'lys'
      f.e.angle.value=0;f.e.angle.oninput();
      f.e.stage.onpointerdown({clientX:pxX,clientY:pxY,pointerId:2,target:{closest:()=>null}});
      f.e.stage.onpointermove({clientX:pxX+2,clientY:pxY+1,pointerType:touch?'touch':'mouse'});
      f.e.stage.onpointerup({clientX:pxX+2,clientY:pxY+1});
      assert.equal(f.e.main.buttons.find(b=>+b.dataset.j===lysLabelJ).attrs['aria-pressed'],'true','tap must select lys');
      assert.equal(f.e.glowCanvas.dataset.glow,'lys');
      assert.equal(f.e.glowCanvas.dataset.empty,'0');
      // Empty region fallback on reta frame 0 (r1 is never rendered in cartoon)
      f.ctx.location.hash='#view/reta';f.run('render()');
      f.e.angle.value=0;f.e.angle.oninput();
      const r1J=mdb.reta.labels.findIndex(l=>l.id==='r1');
      f.e.main.buttons.find(b=>+b.dataset.j===r1J).onfocus();
      assert.equal(f.e.glowCanvas.dataset.glow,'r1');
      assert.equal(f.e.glowCanvas.dataset.empty,'1');
      assert.equal(f.e.ghostLayer.children.length,1,'empty mask must fall back to ghost pin');
      // Zoomed onto rec_8YW5 -> r1 is off-frame -> ghostHint appears
      f.e.main.querySelectorAll('[data-rec]').find(b=>b.dataset.rec==='rec_8YW5').onclick();
      f.e.angle.value=0;f.e.angle.oninput();
      f.e.main.buttons.find(b=>+b.dataset.j===r1J).onfocus();
      assert.equal(f.e.glowCanvas.dataset.empty,'1');
      assert.equal(f.e.ghostHint.hidden,false,'off-frame empty mask must show ghostHint');
      f.e.main.buttons.find(b=>+b.dataset.j===r1J).onblur();
      // Compare view glow & pointer hit-test + drag no-select
      f.ctx.location.hash='#compare/sema-reta';f.run('render()');
      assert.equal(f.e['cmpGlow-sema'].attrs['aria-hidden'],'true');
      assert.equal(f.e['cmpTip-reta'].attrs.role,'tooltip');
      const recIdx=mdb.sema.masks.ids.indexOf('rec');
      const [rx,ry]=findPx(semaArr,recIdx);
      const rpx=(rx+0.5)/600*640,rpy=(ry+0.5)/375*400;
      f.e['cmpStage-sema'].onpointermove({clientX:rpx,clientY:rpy,pointerType:touch?'touch':'mouse'});
      if(!touch){assert.equal(f.e['cmpTip-sema'].hidden,false);assert.equal(f.e['cmpGlow-sema'].dataset.glow,'rec')}
      else{assert.equal(f.e['cmpTip-sema'].hidden,true)}
      // Drag on compare rotates and does not lock selection
      f.e['cmpStage-sema'].onpointerdown({clientX:rpx,clientY:rpy,pointerId:3});
      f.e['cmpStage-sema'].onpointermove({clientX:rpx+60,clientY:rpy});
      f.e['cmpStage-sema'].onpointerup({clientX:rpx+60,clientY:rpy});
      assert.equal(f.e['cmpPart-sema'].hidden,true,'compare drag must not select');
      // Tap on compare selects 'rec' and links to #view/sema/rec
      f.e['cmpAngle-sema'].value=24;f.e['cmpAngle-sema'].oninput();
      f.e['cmpStage-sema'].onpointerdown({clientX:rpx,clientY:rpy,pointerId:4});
      f.e['cmpStage-sema'].onpointerup({clientX:rpx,clientY:rpy});
      assert.equal(f.e['cmpPart-sema'].hidden,false);
      assert(f.e['cmpPart-sema'].innerHTML.includes('#view/sema/rec'));
      assert(f.e['cmpPart-sema'].innerHTML.includes(lang==='es'?'Receptor GLP-1':'GLP-1 receptor'));
    }
  }
  console.log('Page checks passed',counts);return ids;
}
async function webCheck(){
  const webFile='web/index.html',html=read(webFile);
  assert(!/HERO_IMAGE|ICON_IMAGE|MONO_FONT|\/\*DATABASE\*\//.test(html));
  assert(!html.includes('data:image/webp;base64'));
  const {run,e,ctx}=fixture();
  const requested=[];
  const loadedImages=[];
  ctx.fetch=async url=>{
    requested.push(url);
    if(url.endsWith('.json'))return {ok:true,json:async()=>JSON.parse(read('web/'+url))};
    return {ok:true,blob:async()=>({url})};
  };
  ctx.Image=class{set src(v){loadedImages.push(v);if(this.onload)this.onload()}};
  for(const [,s] of html.matchAll(/<script>([\s\S]+?)<\/script>/g))run(s);
  const db=run('DB');
  assert.equal(Object.keys(db).length,9);
  for(const k of Object.keys(db)){
    assert(db[k].lazy===true&&!db[k].images&&!db[k].labels&&!db[k].data&&!db[k].masks);
    assert(e.tileGrid.innerHTML.includes(db[k].thumb));
  }
  assert.equal(requested.length,0,'no lazy fetches on #home');
  // Opening #view/ghkcu (no deep-link, no hover/select) fetches ONLY labels.json, zero masks
  ctx.location.hash='#view/ghkcu';run('render()');
  await new Promise(r=>setTimeout(r,10));
  assert.deepEqual(requested,['ghkcu/labels.json'],'no mask fetch before hover/select');
  // First hover on cu button fetches ghkcu/masks.json and ghkcu/masks.png lazily
  e.main.buttons.find(b=>+b.dataset.j===0).onpointerenter();
  await new Promise(r=>setTimeout(r,10));
  assert(requested.includes('ghkcu/masks.json')&&requested.includes('ghkcu/masks.png'),requested.join(','));
  // Opening a viewer with a deep-link (#view/sema/r26) fetches labels.json on demand, selects r26, fetches sema masks, then preloads frames
  ctx.location.hash='#view/sema/r26';run('render()');
  assert(e.main.innerHTML.includes('src="sema/024.webp"'));
  assert(requested.includes('sema/labels.json'));
  await new Promise(r=>setTimeout(r,10));
  assert(db.sema.labels&&db.sema.data);
  const r26Idx=db.sema.labels.findIndex(l=>l.id==='r26');
  assert.equal(e.main.buttons.find(b=>+b.dataset.j===r26Idx).attrs['aria-pressed'],'true');
  assert.equal(e.partStudies.hidden,false);
  assert(requested.includes('sema/masks.json')&&requested.includes('sema/masks.png'),requested.join(','));
  assert.equal(loadedImages.length,94);
  assert(!loadedImages.includes('sema/024.webp'));
  // Timeline with linked labels loads labels.json on demand and upgrades link text (no masks fetched)
  const preTl=requested.length;
  ctx.location.hash='#timeline/ghkcu/0';run('render()');
  await new Promise(r=>setTimeout(r,10));
  assert.equal(requested.length,preTl,'ghkcu labels already cached, no extra fetches');
  assert(e.main.innerHTML.includes('Copper (Cu²⁺) →'),'timeline renders cached ghkcu label text directly');
  // Compare view fetches reta/labels.json (sema cached, zero reta masks until hover/tap)
  ctx.location.hash='#compare/sema-reta';run('render()');
  await new Promise(r=>setTimeout(r,10));
  assert(requested.includes('reta/labels.json'));
  assert(!requested.includes('reta/masks.json'),'no reta mask fetch on compare load before hover/tap');
  assert(e['cmpImg-sema'].src.endsWith('.webp')&&e['cmpImg-reta'].src.endsWith('.webp'));
  // Hovering compare pane triggers lazy reta mask fetch
  e['cmpStage-reta'].onpointermove({clientX:320,clientY:200,pointerType:'mouse'});
  await new Promise(r=>setTimeout(r,10));
  assert(requested.includes('reta/masks.json')&&requested.includes('reta/masks.png'));
  console.log('Web lazy-load checks passed',requested,loadedImages.length+' preloaded for ghkcu+sema+reta');
}
async function live3dCheck(){
  const webFile='web/index.html',html=read(webFile);
  assert(!html.includes('<script src="vendor/molstar')&&!html.includes('<link rel="stylesheet" href="vendor/molstar'));
  assert(!html.includes('<script src="live3d.js')&&!html.includes('<link rel="stylesheet" href="live3d.css'));
  const liveSrc=read('live3d.js');
  for(const lang of ['en','es']){
    const loadedUrls=[],calls={create:0,dispose:0,clear:0,loadUrls:[],focus:[],highlight:0,clearHi:0,camReset:[],cellUpdates:[],providersCleared:0,canvasAttrs:{}};
    let hoverCb=null,clickCb=null,reducedFlag=true,touchFlag=false;
    const makeFakeLib=()=>{
      const atoms=[
        {auth_asym_id:'P',label_asym_id:'P',auth_seq_id:7,auth_comp_id:'HIS',label_atom_id:'CA',type_symbol:'C',id:2,sourceIndex:1},
        {auth_asym_id:'P',label_asym_id:'P',auth_seq_id:8,auth_comp_id:'AIB',label_atom_id:'CA',type_symbol:'C',id:12,sourceIndex:11},
        {auth_asym_id:'P',label_asym_id:'P',auth_seq_id:26,auth_comp_id:'LYS',label_atom_id:'CB',type_symbol:'C',id:144,sourceIndex:143},
        {auth_asym_id:'P',label_asym_id:'P',auth_seq_id:101,auth_comp_id:'WF1',label_atom_id:'C08',type_symbol:'C',id:3419,sourceIndex:3418},
        {auth_asym_id:'R',label_asym_id:'R',auth_seq_id:50,auth_comp_id:'LEU',label_atom_id:'CA',type_symbol:'C',id:500,sourceIndex:499},
        {auth_asym_id:'R',label_asym_id:'R',auth_seq_id:200,auth_comp_id:'ALA',label_atom_id:'CA',type_symbol:'C',id:2000,sourceIndex:1999}
      ];
      const unit={elements:[0,1,2,3,4,5]};
      const struct={units:[unit]};
      const Loci=Object.assign((s,els)=>({__loci:true,structure:s,elements:els}),{
        is:l=>Boolean(l&&l.__loci),
        isEmpty:l=>!l||!l.elements||!l.elements.length,
        Empty:()=>({__loci:true,elements:[]}),
        getFirstLocation:l=>l.elements[0]?{unit:l.elements[0].unit,element:l.elements[0].indices[0]}:null
      });
      const SP={
        chain:{auth_asym_id:loc=>atoms[loc.element].auth_asym_id,label_asym_id:loc=>atoms[loc.element].label_asym_id},
        residue:{auth_seq_id:loc=>atoms[loc.element].auth_seq_id,label_seq_id:loc=>atoms[loc.element].auth_seq_id},
        atom:{id:loc=>atoms[loc.element].id,sourceIndex:loc=>atoms[loc.element].sourceIndex,auth_comp_id:loc=>atoms[loc.element].auth_comp_id,label_comp_id:loc=>atoms[loc.element].auth_comp_id,label_atom_id:loc=>atoms[loc.element].label_atom_id,type_symbol:loc=>atoms[loc.element].type_symbol}
      };
      const SE=Object.assign((s,els)=>({__loci:true,structure:s,elements:els}),{Loci,Location:{create:s=>({structure:s,unit:null,element:0}),is:()=>true},Bundle:{fromLoci:l=>({l})}});
      const Queries={generators:{atoms:({atomTest})=>({atomTest})}};
      const StructureQuery={run:(q,s)=>({q,s})};
      const StructureSelection={toLociWithSourceUnits:({q,s})=>{const hits=[];for(let i=0;i<atoms.length;i++)if(q.atomTest({element:{unit,element:i}}))hits.push(i);return hits.length?SE.Loci(s,[{unit,indices:Int32Array.from(hits)}]):SE.Loci.Empty()}};
      return {structure:{StructureElement:SE,StructureProperties:SP,Queries,StructureQuery,StructureSelection},plugin:{PluginConfig:{Structure:{DefaultRepresentationPreset:'preset-key'}}},atoms,unit,struct};
    };
    const fakeLib=makeFakeLib();
    const {run,e,ctx,head,winListeners}=fixture({globals:{matchMedia:q=>({matches:q.includes('reduce')?reducedFlag:(touchFlag&&q.includes('coarse'))})}});
    ctx.fetch=async url=>{loadedUrls.push(url);return {ok:true,json:async()=>JSON.parse(read('web/'+url))}};
    ctx.Image=class{set src(v){if(this.onload)this.onload()}};
    const fakeCanvas={
      attrs:{},
      setAttribute(k,v){this.attrs[k]=v;calls.canvasAttrs[k]=v},
      getAttribute(k){return this.attrs[k]},
      getContext:()=>({})
    };
    const origCreate=ctx.document.createElement;
    ctx.document.createElement=tag=>{
      if(tag==='canvas')return fakeCanvas;
      const el=origCreate(tag);
      if(tag==='div'){const origQS=el.querySelector.bind(el);el.querySelector=s=>s==='canvas'&&el.id==='live3dHost'?fakeCanvas:origQS(s)}
      if(tag==='link'){Object.defineProperty(el,'href',{get:()=>el._h,set:v=>{el._h=v;loadedUrls.push(v)}})}
      if(tag==='script'){Object.defineProperty(el,'src',{get:()=>el._s,set:v=>{el._s=v;loadedUrls.push(v);queueMicrotask(()=>{if(v==='live3d.js'){run(liveSrc);if(el.onload)el.onload()}else if(v==='vendor/molstar/molstar.js'){ctx.window.molstar=ctx.molstar=stubMolstar;if(el.onload)el.onload()}})}})}
      return el;
    };
    const childMap=new Map([['rec-comp',['rec-rep']]]);
    const stubPlugin={
      state:{data:{
        tree:{children:childMap},
        transforms:{get:r=>({ref:r})},
        cells:new Map(),
        updateCellState:(ref,patch)=>{calls.cellUpdates.push({ref,patch})},
        build:()=>({delete(){return this},commit:async()=>{}})
      }},
      builders:{structure:{
        representation:{registerPreset(){},addRepresentation:async(comp)=>({ref:comp.ref==='rec-comp'?'rec-rep':'other-rep'})},
        tryCreateComponent:async(_sr,spec,key)=>({ref:key==='vial-receptor'?'rec-comp':key}),
        tryCreateComponentStatic:async()=>({ref:'all-comp'})
      }},
      representation:{structure:{themes:{colorThemeRegistry:{has:()=>false,add(){}}}}},
      managers:{
        lociLabels:{clearProviders(){calls.providersCleared++}},
        structure:{hierarchy:{current:{structures:[{cell:{transform:{ref:'s0'},obj:{data:fakeLib.struct}},components:[]}]}}},
        interactivity:{lociHighlights:{highlightOnly:()=>{calls.highlight++},clearHighlights:()=>{calls.clearHi++}}},
        camera:{focusLoci:(loci,opts)=>{calls.focus.push({loci,opts})},reset:(_a,d)=>{calls.camReset.push(d)}}
      },
      canvas3d:{setProps(){},requestCameraReset:o=>{calls.camReset.push(o.durationMs)}},
      behaviors:{interaction:{
        hover:{subscribe:cb=>{hoverCb=cb;return {unsubscribe(){hoverCb=null}}}},
        click:{subscribe:cb=>{clickCb=cb;return {unsubscribe(){clickCb=null}}}}
      }},
      clear:async()=>{calls.clear++}
    };
    const stubMolstar={
      lib:fakeLib,
      Viewer:{create:async(_host,opts)=>{
        calls.create++;
        assert.equal(opts.layoutShowControls,false);
        assert.equal(opts.layoutShowSequence,false);
        assert.equal(opts.layoutShowRemoteState,false);
        assert.equal(opts.volumeStreamingDisabled,true);
        assert(opts.disabledExtensions.includes('wwpdb-chemical-component-dictionary'));
        assert(opts.disabledExtensions.includes('pdbe-structure-quality-report'));
        return {
          plugin:stubPlugin,
          loadStructureFromUrl:async(url,fmt)=>{calls.loadUrls.push({url,fmt});return {structure:{ref:'s0'}}},
          dispose:()=>{calls.dispose++}
        };
      }}
    };
    // Only return head CSS links if actually appended; patch live3dHost.querySelector('canvas')
    const origGetId=ctx.document.getElementById;
    ctx.document.getElementById=id=>{
      if(id==='live3d-css'||id==='molstar-local-css')return head.children.find(c=>c.id===id)||null;
      const el=origGetId(id);if(id==='live3dHost')el.querySelector=s=>s==='canvas'?fakeCanvas:null;return el;
    };
    for(const [,s] of html.matchAll(/<script>([\s\S]+?)<\/script>/g))run(s);
    run('lang="'+lang+'"');
    // 1. Lazy loading: zero Mol*/live3d/structure requests on #home and #view/sema before click
    ctx.location.hash='#home';run('render()');
    await new Promise(r=>setTimeout(r,10));
    assert(!loadedUrls.some(u=>/live3d|molstar|structures\//.test(u)),'no live3d before click on #home');
    // 2. Button appears only for sema, reta, epi, nad
    for(const k of ['ghkcu','bpc','tb5','ipa','cjc','sema','reta','epi','nad']){
      ctx.location.hash='#view/'+k;run('render()');
      await new Promise(r=>setTimeout(r,10));
      assert.equal(e.main.innerHTML.includes('id="live3dBtn"'),['sema','reta','epi','nad'].includes(k),k+' web btn');
    }
    ctx.location.hash='#view/sema';run('render()');
    await new Promise(r=>setTimeout(r,10));
    assert(!loadedUrls.some(u=>/live3d|molstar|structures\//.test(u)),'no live3d before click on #view/sema');
    // 3. Click Explore in 3D loads live3d.css, live3d.js, molstar.css, molstar.js, and 7KI0-RP.cif
    e.live3dBtn.onclick();
    await new Promise(r=>setTimeout(r,20));
    assert(loadedUrls.includes('live3d.css')&&loadedUrls.includes('live3d.js'));
    assert(loadedUrls.includes('vendor/molstar/molstar.css')&&loadedUrls.includes('vendor/molstar/molstar.js'));
    assert.equal(calls.loadUrls[0].url,'structures/7KI0-RP.cif.txt');
    assert.equal(calls.providersCleared,1,'Mol* hover label providers cleared');
    assert.equal(calls.canvasAttrs['aria-label'],lang==='es'?'Modelo 3D interactivo de Semaglutida':'Interactive 3D model of Semaglutide');
    assert.equal(e.live3dCaption.textContent,lang==='es'?'Modelo en vivo de PDB 7KI0 (crio-ME, 2,5 Å). No se muestra la proteína G unida bajo el receptor.':'Live model from PDB 7KI0 (cryo-EM, 2.5 Å). The G protein bound below the receptor is not shown.');
    assert.equal(e.live3dCredit.textContent,lang==='es'?'Visor 3D: Mol* (licencia MIT)':'3D viewer: Mol* (MIT licence)');
    // 4. Pick -> label mapping table (sema, reta, epi, nad + unmapped)
    const V=ctx.window.VialLive3D;
    for(const [c,cc,pick,exp] of [
      ['sema','',{authAsymId:'P',authSeqId:7,authCompId:'HIS'},'r7'],
      ['sema','',{authAsymId:'P',authSeqId:8,authCompId:'AIB'},'r8'],
      ['sema','',{authAsymId:'P',authSeqId:26,authCompId:'LYS'},'r26'],
      ['sema','',{authAsymId:'P',authSeqId:36,authCompId:'ARG'},'r36'],
      ['sema','',{authAsymId:'P',authSeqId:101,authCompId:'WF1'},'r26'],
      ['sema','',{authAsymId:'P',authSeqId:6,authCompId:'ALA'},''],
      ['sema','',{authAsymId:'P',authSeqId:37,authCompId:'GLY'},''],
      ['sema','',{authAsymId:'R',authSeqId:29,authCompId:'VAL'},'rec'],
      ['sema','',{authAsymId:'R',authSeqId:128,authCompId:'TRP'},'rec'],
      ['sema','',{authAsymId:'R',authSeqId:129,authCompId:'ALA'},''],
      ['sema','',{authAsymId:'R',authSeqId:28,authCompId:'GLY'},''],
      ['reta','8YW3',{authAsymId:'P',authSeqId:1,authCompId:'TYR'},'r1'],
      ['reta','8YW3',{authAsymId:'P',authSeqId:13,authCompId:'2ML'},'r13'],
      ['reta','8YW3',{authAsymId:'P',authSeqId:30,authCompId:'GLY'},'r30'],
      ['reta','8YW3',{authAsymId:'P',authSeqId:31,authCompId:'GLY'},''],
      ['reta','8YW3',{authAsymId:'R',authSeqId:50,authCompId:'ALA'},'rec_8YW3'],
      ['reta','8YW4',{authAsymId:'P',authSeqId:5,authCompId:'THR'},'pep_8YW4'],
      ['reta','8YW4',{authAsymId:'R',authSeqId:50,authCompId:'THR'},'rec_8YW4'],
      ['reta','8YW5',{authAsymId:'P',authSeqId:5,authCompId:'THR'},'pep_8YW5'],
      ['reta','8YW5',{authAsymId:'R',authSeqId:50,authCompId:'VAL'},'rec_8YW5'],
      ['epi','',{atomSerial:2},'r1'],
      ['epi','',{atomSerial:1},'r2'],
      ['epi','',{atomSerial:11},'r3'],
      ['epi','',{atomSerial:12},'r4'],
      ['epi','',{atomSerial:99},''],
      ['nad','',{atomSerial:1},'pp'],
      ['nad','',{atomSerial:24},'riba'],
      ['nad','',{atomSerial:17},'ade'],
      ['nad','',{atomSerial:28},'ribn'],
      ['nad','',{atomSerial:18},'nic'],
      ['nad','',{atomSerial:99},''],
      ['sema','',null,'']
    ]){
      assert.equal(V.mapPickToLabelId(c,cc,pick),exp,`${c}/${cc} ${JSON.stringify(pick)}`);
    }
    // Check epi (49) and nad (71) partition completeness
    for(let s=1;s<=49;s++)assert(['r1','r2','r3','r4'].includes(V.mapPickToLabelId('epi','',{atomSerial:s})),'epi '+s);
    for(let s=1;s<=71;s++)assert(['ade','riba','pp','ribn','nic'].includes(V.mapPickToLabelId('nad','',{atomSerial:s})),'nad '+s);
    // 5. Stubbed Mol* hover & click events -> tooltip & sidebar selection
    const lociAt=idx=>fakeLib.structure.StructureElement.Loci(fakeLib.struct,[{unit:fakeLib.unit,indices:Int32Array.from([idx])}]);
    hoverCb({current:{loci:lociAt(3)}}); // WF1 -> r26
    assert.equal(e.live3dTip.hidden,false);
    assert.equal(e.live3dTip.textContent,lang==='es'?'Lys 26 + conector':'Lys 26 + linker');
    hoverCb({current:{loci:lociAt(5)}}); // R:200 unmapped -> tooltip hidden
    assert.equal(e.live3dTip.hidden,true);
    touchFlag=true;
    hoverCb({current:{loci:lociAt(3)}});
    assert.equal(e.live3dTip.hidden,true,'touch suppresses hover tooltip');
    touchFlag=false;
    clickCb({current:{loci:lociAt(3)}}); // WF1 click selects r26 in sidebar
    const r26Idx=run('DB.sema.labels.findIndex(l=>l.id==="r26")');
    assert.equal(e.main.buttons.find(b=>+b.dataset.j===r26Idx).attrs['aria-pressed'],'true');
    assert.equal(e.partStudies.hidden,false,'Stage 1 study links update on 3D pick');
    // 6. Sidebar selection -> Mol* highlight & focus (durationMs=0 under reduced motion)
    const f0=calls.focus.length,h0=calls.highlight;
    const r8Idx=run('DB.sema.labels.findIndex(l=>l.id==="r8")');
    e.main.buttons.find(b=>+b.dataset.j===r8Idx).onclick();
    assert.equal(calls.highlight,h0+1);
    assert.equal(calls.focus.length,f0+1);
    assert.equal(calls.focus.at(-1).opts.durationMs,0,'reduced motion uses durationMs=0');
    // 7. Show/hide receptor updates subtree (component + representation)
    e.live3dToggleRec.onclick();
    assert.equal(e.live3dToggleRec.attrs['aria-pressed'],'false');
    assert(calls.cellUpdates.some(u=>u.ref==='rec-comp'&&u.patch.isHidden===true));
    assert(calls.cellUpdates.some(u=>u.ref==='rec-rep'&&u.patch.isHidden===true));
    // 8. Esc closes, disposes, and returns focus to #live3dBtn
    const d0=calls.dispose;
    for(const fn of winListeners.keydown||[])fn({key:'Escape',preventDefault(){}});
    assert.equal(calls.dispose,d0+1,'Esc disposes Mol*');
    assert.equal(e.stage.hidden,false);
    assert.equal(e._focused,e.live3dBtn,'Esc restores focus to Explore in 3D button');
    // 9. Disposal on route change (#home) and compound switch (#view/reta -> #view/epi)
    e.live3dBtn.onclick();
    await new Promise(r=>setTimeout(r,15));
    ctx.location.hash='#home';run('render()');
    assert.equal(calls.dispose,d0+2,'route change disposes Mol*');
    ctx.location.hash='#view/reta';run('render()');
    await new Promise(r=>setTimeout(r,15));
    e.live3dBtn.onclick();
    await new Promise(r=>setTimeout(r,15));
    assert.equal(calls.loadUrls.at(-1).url,'structures/8YW3-RP.cif.txt');
    // Switch reta complex via receptor buttons
    e.main.querySelectorAll('[data-rec]').find(b=>b.dataset.rec==='rec_8YW4').onclick();
    await new Promise(r=>setTimeout(r,15));
    assert.equal(calls.clear,1);
    assert.equal(calls.loadUrls.at(-1).url,'structures/8YW4-RP.cif.txt');
    assert(e.live3dCaption.textContent.includes('8YW4'));
    ctx.location.hash='#view/epi';run('render()');
    assert.equal(calls.dispose,d0+3,'compound switch disposes Mol*');
    // 10. WebGL unavailable / creation error fallback keeps renders visible
    await new Promise(r=>setTimeout(r,10));
    fakeCanvas.getContext=()=>null;
    e.live3dBtn.onclick();
    await new Promise(r=>setTimeout(r,15));
    assert.equal(e.live3dErr.hidden,false);
    assert.equal(e.live3dErr.textContent,lang==='es'?'Tu navegador no puede mostrar la vista 3D en vivo':"Your browser can't show the live 3D view");
    assert.equal(e.stage.hidden,false);
    assert.equal(e.live3dBtn.disabled,false);
    assert(head.children.length>=2,'lazy head links injected only after click');
  }
  console.log('Live 3D stubbed checks passed (EN & ES)');
}
async function checker(keys){
  const sharp=process.env.QA_IMAGES?require('sharp'):null;
  const dir='../renders/turn/',script=read(dir+'labels-preview.html').split('<script>')[1].split('</script>')[0];
  const thumbs=[];
  for(const k of keys){
    const {run,e,ctx}=fixture();
    ctx.location.search='?k='+k+'&f=24';
    ctx.fetch=async f=>({ok:true,json:async()=>JSON.parse(read(dir+f))});
    await run(script);
    for(const f of [0,24,47]){
      e.fr.value=f;e.fr.oninput();assert(e.info.value.startsWith(k+' · frame '+f));
      assert(e.ov.innerHTML.includes('circle')&&!e.ov.innerHTML.includes('NaN'));
      if(sharp){
        const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750"><style>text{font-size:17px;fill:white;text-anchor:middle}</style>'+e.ov.innerHTML+'</svg>');
        const shot=await sharp(dir+e.img.src).composite([{input:svg}]).png().toBuffer();
        const im=await sharp(shot).resize(416,260).png().toBuffer();
        thumbs.push({input:im,left:416*(thumbs.length%3),top:260*Math.floor(thumbs.length/3)});
      }
    }
    e.det.checked=true;e.det.onchange();assert.equal(e.aside.children.length,run('L.labels.length'));
  }
  if(sharp)await sharp({create:{width:1248,height:260*keys.length,channels:3,background:'white'}}).composite(thumbs).png().toFile('../review-dec19/'+process.env.QA_IMAGES+'.png');
  console.log('Checker passed at 0,24,47',keys);
}
if(process.argv[2]==='web'){
  webCheck().then(()=>live3dCheck()).catch(e=>{console.error(e);process.exitCode=1});
}else{
  checker(process.argv[3]?process.argv.slice(3):app()).then(()=>fs.existsSync('web/index.html')?webCheck().then(()=>live3dCheck()):null).catch(e=>{console.error(e);process.exitCode=1});
}
