(function(root){
// Each URL addresses a curated subset. Direct links into a study use its
// index within a compound, preserving two distinct publications in 2026.
const trials={
  27633186:'01720446',33567185:'03548935',35441470:'03548935',37952131:'03574597',
  38785209:'03819153',40305708:'04822181',36354040:'04143802',37366315:'04881760',
  38858523:'04881760',42814954:'05929066',43001755:'05931367',25331030:'00672074'
};
function trialLink(e){
  const id=trials[e.pmid];
  return id?' · '+external('https://clinicaltrials.gov/study/NCT'+id,'NCT'+id):'';
}
function archive(filter){
  const types={all:t('All','Todos'),...kinds()};
  const type=Object.hasOwn(types,filter)?filter:'all';
  const studies=ids.flatMap(k=>DB[k].events.map((event,index)=>({...event,index})))
    .filter(e=>type==='all'||e.type===type).sort((a,b)=>a.year-b.year);
  const rows=studies.map(e=>`<a class="study" href="${timelineUrl(e.scene,e.index)}" data-itv-nav="1">
    <time>${e.year}</time><div><b>${nameOf(e.scene)}</b><span>${e['headline_'+lang]}</span></div>
    <small>${types[e.type]}</small><span aria-hidden="true">↗</span></a>`).join('');
  main.innerHTML=`<section class="wrap block">
    <div class="eyebrow"><i></i>${studies[0].year} – ${studies.at(-1).year} · ${studies.length} ${t('publications','publicaciones')}</div>
    <h1>${t('Research timeline','Cronología de estudios')}</h1>
    <div class="bar"><p class="lead">${t('Follow one compound or compare the types of evidence behind different claims.','Sigue un compuesto o compara los tipos de evidencia que respaldan distintas afirmaciones.')}</p>
    <label class="choose">${t('Jump to a compound','Ir a un compuesto')}
    <select id="jump"><option value="">${t('Choose…','Elegir…')}</option>${ids.map(k=>`<option value="${k}">${nameOf(k)}</option>`).join('')}</select></label></div>
    <nav class="filters" aria-label="${t('Study type','Tipo de estudio')}">${Object.keys(types).map(key=>`<a href="${researchUrl(key)}" data-itv-nav="1" ${key===type?'aria-current="true"':''}>${types[key]}</a>`).join('')}</nav>
    <div class="catalog">${rows}</div></section>`;
  $('jump').onchange=e=>{if(ids.includes(e.target.value))navTo(timelineUrl(e.target.value,0));};
}

function gradesPage(){
  const tiers=[
    ['A',t('Approved drug, robust human RCTs','Fármaco aprobado, ECA humanos sólidos'),t('Large randomized trials, regulatory approval, well-characterized benefits and risks.','Grandes ensayos aleatorizados, aprobación regulatoria, beneficios y riesgos bien caracterizados.')],
    ['B',t('Some human data, limited or lower quality','Algunos datos en personas, limitados o de menor calidad'),t('Real human studies exist but are small, short, mixed, or not yet through phase 3.','Existen estudios en personas, pero son pequeños, breves, mixtos o sin fase 3 terminada.')],
    ['C',t('Preclinical only','Solo preclínica'),t('Animal or in-vitro work only, with no rigorous human efficacy trials.','Solo estudios en animales o in vitro, sin ensayos rigurosos de eficacia en humanos.')],
    ['D',t('Theoretical or anecdotal','Teórica o anecdótica'),t('Mechanistic speculation or forum reports. No meaningful direct evidence either way.','Especulación mecanística o informes en foros. Sin evidencia directa relevante.')]
  ];
  main.innerHTML=`<section class="wrap block">
    <div class="eyebrow"><i></i>${t('Evidence scale','Escala de evidencia')} · A–D</div>
    <h1>${t('How to read a grade','Cómo leer un nivel')}</h1>
    <p class="lead">${t('Grade a specific claim for a specific use. Evidence for one route or condition may tell us little about another.','Cada nivel describe una afirmación y un uso concretos. La evidencia de una vía o enfermedad puede decir poco sobre otra.')}</p>
    <div class="grades">${tiers.map(([g,h,d])=>`<a class="gradeCard" href="${libraryUrl()}" data-itv-grade="${g}"><b>${g}</b><strong>${h}</strong><span>${d}</span></a>`).join('')}</div>
    <div class="proof"><div class="eyebrow">${t('Calibration','Calibración')}</div><div>
      <p>${t('Semaglutide is graded Tier A on purpose: a scale that only ever graded poorly would be anti-peptide rather than pro-evidence. Where evidence differs by route (GHK-Cu, NAD+), grades are split rather than averaged.','La semaglutida tiene nivel A a propósito: una escala que solo pusiera notas bajas sería contraria a los péptidos y no favorable a la evidencia. Cuando la evidencia varía por vía (GHK-Cu, NAD+), se separan los niveles en vez de promediarlos.')}</p>
      <div class="actions"><a class="primary" href="${siteUrl('/science')}" data-itv-nav="1">${t('Browse science library','Ver biblioteca científica')} <b>→</b></a><a class="under" href="${siteUrl('/methodology')}" data-itv-nav="1">${t('Read methodology','Leer metodología')} →</a></div>
    </div></div>
  </section>`;
  main.querySelectorAll('[data-itv-grade]').forEach(a=>{
    a.onclick=e=>{
      e.preventDefault();
      libGrade=a.dataset.itvGrade;
      navTo(libraryUrl());
    };
  });
}

const $=id=>document.getElementById(id);
let main=$('home-mount');
let activeMountId='';
let onRouteNav=null,onPartSync=null,activeViewId='home';
const SLUGS={bpc:'bpc-157',ghkcu:'ghk-cu',sema:'semaglutide',reta:'retatrutide',ipa:'ipamorelin',tb5:'tb-500',cjc:'cjc-1295',epi:'epitalon',nad:'nad-plus'};
const VIEW_IDS={bpc:'bpc157',ghkcu:'ghkcu',sema:'sema',reta:'reta',ipa:'ipa',tb5:'tb5',cjc:'cjc',epi:'epi',nad:'nad'};
const KEY_BY_VIEW=Object.fromEntries(Object.entries(VIEW_IDS).map(([k,v])=>[v,k]));
function siteUrl(slug,params,hash){
  const q=new URLSearchParams();
  if(lang==='es')q.set('lang','es');
  if(params)for(const [pk,pv] of Object.entries(params))if(pv!==undefined&&pv!==null&&pv!=='')q.set(pk,String(pv));
  const qs=q.toString();
  return slug+(qs?'?'+qs:'')+(hash?'#'+hash:'');
}
const compoundUrl=(k,lid)=>siteUrl('/'+SLUGS[k],lid?{part:lid}:null);
const timelineUrl=(k,s)=>siteUrl('/timeline',{compound:k,step:s});
const researchUrl=cat=>siteUrl('/timeline',cat&&cat!=='all'?{filter:cat}:null);
const compareUrl=()=>siteUrl('/compare');
const gradesUrl=()=>siteUrl('/grades');
const calcUrl=()=>siteUrl('/calculator');
const libraryUrl=()=>siteUrl('/',null,'library');
function navTo(url){if(onRouteNav)onRouteNav(url);else if(typeof location!=='undefined')location.href=url;}
function syncPart(k,lid){if(onPartSync&&activeViewId===VIEW_IDS[k])onPartSync(k,lid);}
function retaComplexForLabel(lid){
  if(lid==='rec_8YW4'||lid==='pep_8YW4')return '8YW4';
  if(lid==='rec_8YW5'||lid==='pep_8YW5')return '8YW5';
  if(lid==='rec_8YW3'||lid==='pep_8YW3'||/^r\d+$/.test(lid))return '8YW3';
  return '';
}
const unrenderedMsg=()=>t("This residue isn't drawn in the 3D model, so its position is marked.","Este residuo no aparece dibujado en el modelo 3D, por eso se marca su posición.");
const ids=Object.keys(DB);
let lang='en', current='ghkcu', step=0, frame=0, chosen=0, details=false, zoom=1, panX=0, panY=0, tourStep=-1, cuOpen=false, libGrade='all', libType='all', glowSel=false;
const compareFrames={}, cmpSel={};
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:true};
const t=(en,es)=>lang==='es'?es:en;
const names={sema:'Semaglutida',reta:'Retatrutida',ipa:'Ipamorelina',epi:'Epitalón'};
const nameOf=k=>lang==='es'&&names[k]||DB[k].name;
const clean=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pub=id=>'https://pubmed.ncbi.nlm.nih.gov/'+id+'/';
const external=(url,text)=>`<a class="source" href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
const structureKey=k=>k==='ghkcu'?'xray':['sema','reta'].includes(k)?'cryoem':['epi','nad'].includes(k)?'computed':'sequence';
const structureType=k=>({xray:t('X-ray crystal','Cristalografía'),cryoem:t('Cryo-EM','Crio-ME'),computed:t('Computed model','Modelo calculado'),sequence:t('Sequence diagram','Esquema de secuencia')})[structureKey(k)];
// Evidence grades copied verbatim from reference/live-site-routes.js page titles.
const GRADES={
  bpc:{tiers:['C'],badge:['C','C'],note:['Tier C, preclinical only','Nivel C, solo preclínico']},
  ghkcu:{tiers:['B','C'],badge:['B topical · C injectable','B tópico · C inyectable'],note:['Tier B topical, Tier C injectable','Nivel B tópico, Nivel C inyectable']},
  sema:{tiers:['A'],badge:['A','A'],note:['Tier A, approved with robust RCTs','Nivel A, aprobada con ECA sólidos']},
  reta:{tiers:['B'],badge:['B','B'],note:['Tier B, real trials but not approved','Nivel B, ensayos reales pero sin aprobación']},
  ipa:{tiers:['C'],badge:['C','C'],note:['Tier C, limited human data','Nivel C, datos humanos limitados']},
  tb5:{tiers:['C'],badge:['C','C'],note:['Tier C, preclinical only','Nivel C, solo preclínico']},
  cjc:{tiers:['B'],badge:['B · safety signal','B · señal de seguridad'],note:['Tier B, real human data, serious safety signal','Nivel B, datos humanos reales, señal de seguridad grave']},
  epi:{tiers:['C'],badge:['C','C'],note:['Tier C, animal data, single-lab evidence base','Nivel C, datos en animales, base de evidencia de un solo laboratorio']},
  nad:{tiers:['B','C'],badge:['B precursor · C IV','B precursor · C IV'],note:['Not a peptide · Tier B precursor / Tier C IV','No es un péptido · nivel B precursor / nivel C vía IV']}
};
const gradeBadge=(k,withNote=false)=>{
  const g=GRADES[k],badge=t(...g.badge),note=t(...g.note);
  const label=t(`Evidence grade: ${note}. How to read a grade`,`Nivel de evidencia: ${note}. Cómo leer un nivel`);
  const text=withNote?`<b>${clean(note)}</b>`:`<b>${clean(t('Grade','Nivel'))} ${clean(badge)}</b>`;
  return `<a class="gradePill${g.tiers.length>1?' split':''}${k==='cjc'?' caution':''}" href="${gradesUrl()}" data-itv-nav="1" aria-label="${clean(label)}">${text}<span aria-hidden="true">↗</span></a>`;
};
const defaultFrame=k=>DB[k].mode==='spin'?0:['bpc','tb5','ipa'].includes(k)?4:24;
const pad3=i=>String(i).padStart(3,'0');
const image=(k,i)=>DB[k].images?DB[k].images[i]:`assets/${k}/${pad3(i)}.webp`;
const scenePromises={},preloaded=new Set();
const LIVE3D_SET=new Set(['sema','reta','epi','nad']);
const isWebBuild=()=>ids.some(k=>DB[k].lazy);
let live3dCtrl=null,live3dLoadP=null,live3dCompound='',live3dComplex='8YW3',live3dCallbacks=null;
function disposeLive3D(){
  live3dCallbacks=null;
  if(live3dCtrl){const c=live3dCtrl;live3dCtrl=null;live3dCompound='';c.dispose()}
}
function loadLive3DAssets(){
  if(typeof window!=='undefined'&&window.VialLive3D)return Promise.resolve(window.VialLive3D);
  if(live3dLoadP)return live3dLoadP;
  live3dLoadP=new Promise((res,rej)=>{
    if(typeof document==='undefined'||!document.head){rej(new Error('No document'));return}
    if(!$('live3d-css')){
      const l=document.createElement('link');l.id='live3d-css';l.rel='stylesheet';l.href='assets/live3d.css';
      document.head.append(l);
    }
    const s=document.createElement('script');s.src='assets/live3d.js';s.async=true;
    s.onload=()=>window.VialLive3D?res(window.VialLive3D):rej(new Error('live3d missing'));
    s.onerror=()=>{live3dLoadP=null;rej(new Error('live3d load failed'))};
    document.head.append(s);
  });
  return live3dLoadP;
}
let viewTicket=0,anim=0;
const cmpAnims={};
const nowMs=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
function stopAnim(){
  if(typeof cancelAnimationFrame==='function'){
    if(anim){cancelAnimationFrame(anim);anim=0}
    for(const ck of Object.keys(cmpAnims)){if(cmpAnims[ck]){cancelAnimationFrame(cmpAnims[ck]);delete cmpAnims[ck]}}
  }
}
const fmtDeg=n=>{const r=Math.round(n);return (r<0?'−'+Math.abs(r):String(r))+'°'};
function startInertia(mode,startFrame,velocity,onFrame,onEdge,isAlive,setId){
  if(reduced.matches||typeof requestAnimationFrame!=='function'||Math.abs(velocity)<=0.002)return;
  const tau=160,maxMs=600,t0=nowMs();
  const tick=now=>{
    if(!isAlive())return;
    const elapsed=Math.min(maxMs,Math.max(0,now-t0));
    const raw=startFrame+velocity*tau*(1-Math.exp(-elapsed/tau));
    if(mode==='sweep'){
      if(raw<=0){onFrame(0);if(raw<-0.15&&onEdge)onEdge(-1);setId(0);return}
      if(raw>=47){onFrame(47);if(raw>47.15&&onEdge)onEdge(1);setId(0);return}
    }
    onFrame(Math.round(raw));
    if(elapsed<maxMs&&Math.abs(velocity*Math.exp(-elapsed/tau))>0.0005)setId(requestAnimationFrame(tick));
    else setId(0);
  };
  setId(requestAnimationFrame(tick));
}
function ensureScene(k){
  const d=DB[k];
  if(!d.lazy||(d.labels&&d.data))return Promise.resolve(d);
  if(scenePromises[k])return scenePromises[k];
  scenePromises[k]=fetch(`assets/${k}/labels.json`).then(r=>{
    if(!r.ok)throw new Error('labels '+r.status);
    return r.json();
  }).then(lab=>{Object.assign(d,lab);return d}).catch(err=>{delete scenePromises[k];throw err});
  return scenePromises[k];
}
const MW=600,MH=375,maskState={};
const glowLut=new Uint8Array(256),glowMask=new Uint8Array(MW*MH);
let scratchC,scratchX;
const isTouchUI=()=>typeof matchMedia==='function'&&matchMedia('(hover: none) and (pointer: coarse)').matches;
const pointHintText=()=>isTouchUI()?t('Tap the molecule to name its parts','Toca la molécula para ver el nombre de sus partes'):t('Point at the molecule to name its parts','Señala la molécula para ver el nombre de sus partes');
const getMaskState=k=>maskState[k]??={meta:null,metaP:null,frames:new Array(48),frameP:{},active:false};
function decodeMaskImg(im){
  if(typeof document==='undefined'||!document.createElement)return null;
  if(!scratchC){scratchC=document.createElement('canvas');scratchC.width=MW;scratchC.height=MH;scratchX=scratchC.getContext&&scratchC.getContext('2d',{willReadFrequently:true})}
  if(!scratchX||!scratchX.drawImage||!scratchX.getImageData)return null;
  scratchX.clearRect(0,0,MW,MH);scratchX.drawImage(im,0,0,MW,MH);
  const data=scratchX.getImageData(0,0,MW,MH).data,out=new Uint8Array(MW*MH);
  for(let i=0,p=0;p<out.length;i+=4,p++)out[p]=data[i];
  return out;
}
function loadMaskImg(src){
  return new Promise((res,rej)=>{
    if(typeof Image!=='function'){res(null);return}
    const im=new Image();
    im.onload=()=>res(decodeMaskImg(im));
    im.onerror=()=>rej(new Error('mask img'));
    im.src=src;
  });
}
function ensureMasks(k){
  const st=getMaskState(k),d=DB[k];st.active=true;
  if(st.meta)return Promise.resolve(st.meta);
  if(st.metaP)return st.metaP;
  if(!d.lazy&&d.masks){st.meta=d.masks;return Promise.resolve(st.meta)}
  st.metaP=fetch(`assets/${k}/masks.json`).then(r=>{if(!r.ok)throw new Error('masks '+r.status);return r.json()}).then(m=>{st.meta=m;return m}).catch(err=>{st.metaP=null;throw err});
  return st.metaP;
}
// Web build: one PNG atlas per compound (<k>/masks.png, 8-bit grey, 600 x 48*375, every row filter 0), fetched
// once. Its IDAT is inflated directly (no canvas), so the region indices stay exact.
function loadPackedMasks(k){
  const st=getMaskState(k);
  if(st.binP)return st.binP;
  st.binP=fetch(`assets/${k}/masks.png`).then(r=>{
    if(!r.ok)throw new Error('masks.png '+r.status);
    if(typeof DecompressionStream!=='function'||typeof r.arrayBuffer!=='function')return null;
    return r.arrayBuffer().then(buf=>{
      const v=new DataView(buf),parts=[];let pos=8;
      while(pos+8<=buf.byteLength){
        const len=v.getUint32(pos),type=String.fromCharCode(v.getUint8(pos+4),v.getUint8(pos+5),v.getUint8(pos+6),v.getUint8(pos+7));
        if(type==='IDAT')parts.push(new Uint8Array(buf,pos+8,len));
        if(type==='IEND')break;
        pos+=12+len;
      }
      return new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    }).then(raw=>{
      const src=new Uint8Array(raw),row=MW+1,rows=src.length/row,out=new Uint8Array(rows*MW);
      for(let y=0;y<rows;y++){if(src[y*row]!==0)return null;out.set(src.subarray(y*row+1,(y+1)*row),y*MW)}
      return out;
    });
  }).catch(err=>{st.binP=null;throw err});
  return st.binP;
}
function ensureMaskFrame(k,f){
  const st=getMaskState(k),d=DB[k];
  if(st.frames[f])return Promise.resolve(st.frames[f]);
  if(st.frameP[f])return st.frameP[f];
  let p;
  if(!d.lazy&&d.masks&&d.masks.images)p=loadMaskImg(d.masks.images[f]);
  else if(d.lazy)p=loadPackedMasks(k).then(all=>all&&all.length>=(f+1)*MW*MH?all.subarray(f*MW*MH,(f+1)*MW*MH):null);
  else p=Promise.resolve(null);
  st.frameP[f]=p.then(arr=>{if(arr)st.frames[f]=arr;else delete st.frameP[f];return arr}).catch(err=>{delete st.frameP[f];throw err});
  return st.frameP[f];
}
function maskIndicesFor(meta,target){
  if(!meta||!meta.groups)return [];
  const names=Array.isArray(target)?target:[target],seen=new Set();
  for(const id of names)for(const idx of meta.groups[id]||[])seen.add(idx);
  return [...seen];
}
const labelAtPixel=(meta,idx)=>idx>0&&meta&&meta.ids&&meta.ids[idx]?meta.ids[idx]:'';
function maskPoint(stage,clientX,clientY,z,dx,dy){
  const r=stage.getBoundingClientRect?stage.getBoundingClientRect():{left:0,top:0,width:stage.clientWidth||MW,height:stage.clientHeight||MH};
  if(!r.width||!r.height)return null;
  const sx=(clientX-r.left)/r.width,sy=(clientY-r.top)/r.height,u=(sx-dx)/z,w=(sy-dy)/z;
  if(u<0||u>=1||w<0||w>=1)return null;
  return [Math.floor(u*MW),Math.floor(w*MH),sx,sy];
}
function positionTip(tip,text,sx,sy){
  tip.textContent=text;tip.hidden=false;
  const left=Math.max(4,Math.min(96,sx*100));
  const fx=sx>0.72?'-100%':sx<0.28?'0%':'-50%';
  const fy=sy<0.16?'16px':'calc(-100% - 14px)';
  tip.style.left=left+'%';tip.style.top=(sy*100)+'%';
  tip.style.transform=`translate(${fx},${fy})`;
}
function clearGlow(canvas){
  if(!canvas)return;
  const ctx=canvas.getContext&&canvas.getContext('2d');
  if(ctx&&canvas._dirtyBox){const [x0,y0,x1,y1]=canvas._dirtyBox;ctx.clearRect(x0,y0,x1-x0+1,y1-y0+1);canvas._dirtyBox=null}
  canvas._glowKey='';canvas.dataset.glow='';canvas.dataset.empty='';
  canvas.classList.toggle('on',false);
}
const bindLink=(el,j,getL,setL)=>{el.onpointerenter=el.onfocus=()=>setL(j);el.onpointerleave=el.onblur=()=>{if(getL()===j)setL(-1)}};
const pushSample=(d,rawF)=>{const now=nowMs();d.samples.push({t:now,f:rawF});while(d.samples.length>2&&now-d.samples[0].t>120)d.samples.shift();if(d.samples.length>6)d.samples.shift()};
const calcVel=s=>{if(!s||s.length<2)return 0;const a=s[0],b=s[s.length-1],dt=b.t-a.t;return dt>0&&nowMs()-b.t<=100?Math.max(-0.08,Math.min(0.08,(b.f-a.f)/dt)):0};
function withMask(k,f,alive,fn){
  const st=getMaskState(k);
  if(st.meta&&st.frames[f]){fn(st);return}
  ensureMasks(k).then(()=>ensureMaskFrame(k,f)).then(()=>{if(alive())fn(getMaskState(k))}).catch(()=>{});
}
function bindLegend(root,onLg){
  if(!root||!root.querySelectorAll)return;
  root.querySelectorAll('[data-lg]').forEach(el=>{
    const sw=el.dataset.lg;
    el.onpointerenter=()=>onLg(sw);
    el.onpointerleave=()=>onLg('');
  });
}
function renderGlow(canvas,k,f,arr,indices,keyStr){
  if(!canvas||!arr)return -1;
  const fullKey=k+':'+f+':'+keyStr;
  if(canvas._glowKey===fullKey)return canvas.dataset.empty==='1'?0:1;
  const ctx=canvas.getContext&&canvas.getContext('2d');
  glowLut.fill(0);
  for(const idx of indices)if(idx>0&&idx<256)glowLut[idx]=1;
  let hits=0,minX=MW,minY=MH,maxX=-1,maxY=-1;
  for(let y=0,p=0;y<MH;y++)for(let x=0;x<MW;x++,p++){
    const on=glowLut[arr[p]];glowMask[p]=on;
    if(on){hits++;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y}
  }
  if(ctx&&canvas._dirtyBox){const [ox,oy,ax,ay]=canvas._dirtyBox;ctx.clearRect(ox,oy,ax-ox+1,ay-oy+1);canvas._dirtyBox=null}
  canvas._glowKey=fullKey;canvas.dataset.glow=keyStr;
  if(!hits){canvas.dataset.empty='1';canvas.classList.toggle('on',false);return 0}
  canvas.dataset.empty='0';canvas.classList.toggle('on',true);
  if(!ctx||!ctx.createImageData||!ctx.putImageData)return hits;
  const bx0=Math.max(0,minX-2),by0=Math.max(0,minY-2),bx1=Math.min(MW-1,maxX+2),by1=Math.min(MH-1,maxY+2);
  const imgData=canvas._imgData??=ctx.createImageData(MW,MH),px=imgData.data;
  for(let y=by0;y<=by1;y++)for(let x=bx0;x<=bx1;x++){
    const p=y*MW+x,o=p*4;
    let r=0,g=0,b=0,a=0;
    if(glowMask[p]){
      const rim=(x>0&&!glowMask[p-1])||(x<MW-1&&!glowMask[p+1])||(y>0&&!glowMask[p-MW])||(y<MH-1&&!glowMask[p+MW]);
      if(rim){r=252;g=168;b=96;a=175}else{r=200;g=92;b=38;a=68}
    }else{
      let near=0;
      for(let dy=-2;dy<=2&&near!==1;dy++){
        const ny=y+dy;if(ny<0||ny>=MH)continue;
        for(let dx=-2;dx<=2;dx++){
          const nx=x+dx,d2=dx*dx+dy*dy;
          if(nx<0||nx>=MW||d2>5||!glowMask[ny*MW+nx])continue;
          if(d2<=2){near=1;break}near=2;
        }
      }
      if(near===1){r=188;g=74;b=24;a=238}else if(near===2){r=224;g=118;b=56;a=98}
    }
    px[o]=r;px[o+1]=g;px[o+2]=b;px[o+3]=a;
  }
  ctx.putImageData(imgData,0,0,bx0,by0,bx1-bx0+1,by1-by0+1);
  canvas._dirtyBox=[bx0,by0,bx1,by1];
  return hits;
}
function preloadFrames(k){
  const d=DB[k];
  if(!d.lazy||preloaded.has(k)||typeof Image!=='function')return;
  preloaded.add(k);
  const def=defaultFrame(k),queue=[];
  for(let i=0;i<48;i++)if(i!==def)queue.push(i);
  let cursor=0;
  const next=()=>{
    if(cursor>=queue.length)return;
    const idx=queue[cursor++],im=new Image();
    im.onload=im.onerror=next;
    im.src=image(k,idx);
  };
  for(let n=0;n<4;n++)next();
}
const kinds=()=>({lab:t('Laboratory','Laboratorio'),human:t('Human study','Estudio en personas'),animal:t('Animal study','Estudio en animales'),structure:t('Structure','Estructura')});
function citation(k){
  if(k==='ghkcu') return `Martí-Gastaldo C, Warren JE, Briggs ME, Armstrong JA, Thomas KM, Rosseinsky MJ (2015). ${external('https://doi.org/10.5517/cc108dwk','CCDC 931608')} · ${external('https://doi.org/10.1002/chem.201502098','Chem. Eur. J. 21, 16027')}`;
  if(k==='sema'||k==='reta')return (k==='sema'?['7KI0']:['8YW3','8YW4','8YW5']).map(id=>external('https://www.rcsb.org/structure/'+id,'PDB '+id)).join(' · ');
  if(k==='cjc')return external('https://pubchem.ncbi.nlm.nih.gov/compound/91971820','PubChem 91971820')+' · '+external(pub(15817669),'Jetté et al.');
  if(k==='epi'||k==='nad')return external('https://pubchem.ncbi.nlm.nih.gov/compound/'+(k==='epi'?'Epitalon':'NAD%2B'),'PubChem');
  return external(pub(DB[k].events[0].pmid),'PMID '+DB[k].events[0].pmid);
}
function guide(k){
  const text={
    ghkcu:t('The solid unit contains one peptide and copper. Dashed contacts link units into chains in this crystal. In water at neutral pH, researchers observed a single copper ion per peptide. The major lysine position (75%) is shown. Hydrogens are omitted.','La unidad sólida contiene un péptido y cobre. Las líneas discontinuas unen las unidades en cadenas en el cristal. En agua a pH neutro se observó un ion de cobre por péptido. Se muestra la posición principal de la lisina (75 %). Se omiten los hidrógenos.')+' '+external(pub(6291585),'PMID 6291585'),
    sema:t('The teal ribbon starts deep inside the receptor. The model resolves positions 7–36 and part of the linker. The fatty acid is unresolved. The G protein is omitted. Here a contact means the closest heavy atoms are less than 4 Å apart.','La cinta verde azulada comienza dentro del receptor. El modelo resuelve las posiciones 7–36 y parte del conector. El ácido graso no se resolvió. Se omite la proteína G. El contacto indica que los átomos pesados más próximos están a menos de 4 Å.'),
    reta:t('Three separate complexes. The strip follows the left peptide, positions 1–30 in 8YW3. The centre model lacks much of the outer receptor. The images do not measure relative potency. G proteins are omitted.','Tres complejos distintos. La secuencia corresponde al péptido izquierdo, posiciones 1–30 en 8YW3. Falta gran parte del dominio externo central. Las imágenes no miden la potencia relativa. Se omiten las proteínas G.'),
    bpc:t('Each bead is one of the 15 amino acids in BPC-157, in order: Gly-Glu-Pro-Pro-Pro-Gly-Lys-Pro-Ala-Asp-Asp-Ala-Gly-Leu-Val. The layout is a sequence diagram, not a measured 3D shape.','Cada esfera es uno de los 15 aminoácidos del BPC-157, en orden: Gly-Glu-Pro-Pro-Pro-Gly-Lys-Pro-Ala-Asp-Asp-Ala-Gly-Leu-Val. Es un esquema de secuencia, no una forma 3D medida.'),
    ipa:t('Five residues in order: Aib, His, D-2-Nal, D-Phe and Lys, ending in an amide. Three differ from the standard building blocks of proteins: Aib and the two mirror-image (D) residues. The layout is a sequence diagram, not a measured 3D shape.','Cinco residuos en orden: Aib, His, D-2-Nal, D-Phe y Lys, con un extremo amida. Tres difieren de los componentes habituales de las proteínas: Aib y los dos residuos especulares (D). Es un esquema de secuencia, no una forma 3D medida.'),
    tb5:t('The diagram shows the seven-residue fragment identified in a TB-500 sample. The full thymosin beta-4 protein is a different research subject.','El esquema muestra el fragmento de siete residuos identificado en una muestra de TB-500. La timosina beta-4 completa es otra molécula.'),
    cjc:t('Read across, back, then across again. The chain has 30 residues. The copper-coloured tag represents the albumin-binding modification on Lys 30.','Lee hacia la derecha, luego a la izquierda y de nuevo a la derecha. La cadena tiene 30 residuos. El extremo de color cobre representa la modificación que se une a la albúmina en Lys 30.'),
    epi:t('This calculated shape shows four amino acids, in order from alanine to glycine.','Esta forma calculada muestra cuatro aminoácidos, desde la alanina hasta la glicina.'),
    nad:t('A coenzyme with two halves joined by phosphates. This is one calculated shape.','Una coenzima con dos mitades unidas por fosfatos. Se muestra una forma calculada.')
  };
  return [text[k],['bpc','tb5','ipa','cjc'].includes(k)?t('Each bead marks an amino acid. Curves are illustrative.','Cada esfera marca un aminoácido. Las curvas son ilustrativas.'):''].filter(Boolean).join(' ');
}
function home(){
  const heroHost=$('home-hero-mount'),libHost=$('home-lib-mount'),vigHost=$('home-vignette-mount');
  const heroHtml=`<section class="hero"><div class="wrap spread">
    <div class="intro"><div class="eyebrow"><i></i>${t('Independent research library','Biblioteca independiente')}</div>
    <h1>${t('Peptide claims. <br><em>What do the studies show?</em>','Péptidos. <br><em>¿Qué dicen los estudios?</em>')}</h1>
    <p class="lead">${t('Look inside each molecule. Then follow the studies, from the first lab results to the questions still open.','Explora cada molécula. Sigue los estudios desde el laboratorio hasta las preguntas que siguen abiertas.')}</p>
    <div class="actions"><a class="primary" href="${libraryUrl()}" data-itv-nav="1">${t('Explore the library','Ver la biblioteca')} <b>↓</b></a><a class="under" href="${timelineUrl('ghkcu',2)}" data-itv-nav="1">${t('Read a study','Ver un estudio')} →</a></div>
    </div>
    <figure class="heroArt"><div class="photo"><img width="1200" height="750" src="assets/hero.webp" alt="${t('GHK-Cu crystal with copper at the junction of three teal nitrogen atoms','Cristal de GHK-Cu con cobre unido a tres átomos de nitrógeno')}">
    <button class="callout-pin" aria-expanded="${cuOpen}" aria-controls="cuNote" aria-label="${t('Copper ion: show what holds it','Ion de cobre: ver qué lo sujeta')}"><span>Cu²⁺</span></button></div>
    <figcaption><span><b>01</b> / GHK-Cu · CCDC 931608</span><a href="${compoundUrl('ghkcu')}" data-itv-nav="1">${t('Rotate','Girar')} ↗</a></figcaption>
    <div id="cuNote" ${cuOpen?'':'hidden'}>${t('Three nitrogen atoms hold the copper ion. The dashed links reach neighbouring units in the crystal.','Tres átomos de nitrógeno sujetan el ion de cobre. Las líneas discontinuas llegan a las unidades vecinas del cristal.')}</div></figure>
  </div></section>`;
  const vigHtml=`<section class="wrap vignette"><div><div class="eyebrow">${t('Reading the evidence','Lectura de la evidencia')} · 2006</div>
    <h2>${t('Did GHK-Cu reduce wrinkles?','¿Redujo las arrugas el GHK-Cu?')}</h2></div>
    <div><p class="lead">${DB.ghkcu.events[2]['body_'+lang]}</p><div class="actions">${external(pub(16847171),'Miller et al.')}<a class="under" href="${timelineUrl('ghkcu',2)}" data-itv-nav="1">${t('See the timeline','Ver la cronología')} →</a></div></div>
  </section>`;
  const libHtml=`<section class="wrap block" id="library"><div class="bar"><div><div class="eyebrow">01 — 0${ids.length}</div><h2>${t('Molecule library','Biblioteca molecular')}</h2></div>
  <p>${t('Rotate a structure and follow its research. The images use different scales.','Gira una estructura y sigue sus estudios. Las imágenes usan escalas distintas.')}</p></div>
  <div class="libFilters">
    <div class="filterGroup" role="group" aria-label="${t('Filter by evidence grade','Filtrar por nivel de evidencia')}"><span class="filterLabel">${t('Grade','Nivel')}</span>${['all','A','B','C','D'].map(g=>`<button type="button" data-grade="${g}" aria-pressed="${libGrade===g}">${g==='all'?t('All','Todos'):g}</button>`).join('')}</div>
    <div class="filterGroup" role="group" aria-label="${t('Filter by structure type','Filtrar por tipo de estructura')}"><span class="filterLabel">${t('Structure','Estructura')}</span>${[['all',t('All','Todas')],['xray',t('X-ray crystal','Cristalografía')],['cryoem',t('Cryo-EM','Crio-ME')],['sequence',t('Sequence diagram','Esquema de secuencia')],['computed',t('Computed model','Modelo calculado')]].map(([id,lbl])=>`<button type="button" data-type="${id}" aria-pressed="${libType===id}">${lbl}</button>`).join('')}</div>
    <output id="libCount" aria-live="polite"></output>
  </div>
  <div class="tiles" id="tileGrid"></div>
  <p class="credit">${citation('ghkcu')}</p></section>
  <section class="method" id="grades"><div class="wrap block"><h2>${t('How to read a grade','Cómo leer un nivel')}</h2><p class="lead">${t('Grade a specific claim for a specific use. Evidence for one route or condition may tell us little about another.','Cada nivel describe una afirmación y un uso concretos. La evidencia de una vía o enfermedad puede decir poco sobre otra.')}</p><div class="grades">${[t('Approved use backed by large randomized trials','Uso aprobado con grandes ensayos aleatorizados'),t('Limited human evidence','Evidencia limitada en personas'),t('Preclinical evidence','Evidencia preclínica'),t('Theory or anecdotes','Teoría o anécdotas')].map((s,i)=>`<a class="gradeCard" href="${gradesUrl()}" data-itv-nav="1"><b>${'ABCD'[i]}</b>${s}</a>`).join('')}</div></div></section>`;
  if(heroHost&&libHost){
    heroHost.innerHTML=heroHtml;
    libHost.innerHTML=libHtml;
    if(vigHost)vigHost.innerHTML=vigHtml;
  }else if(main){
    main.innerHTML=heroHtml+libHtml+vigHtml;
  }
  const pinRoot=heroHost||main;
  const libRoot=libHost||main;
  const pin=pinRoot.querySelector('.callout-pin');
  if(pin)pin.onclick=()=>{const n=$('cuNote');n.hidden=!n.hidden;cuOpen=!n.hidden;pin.setAttribute('aria-expanded',String(cuOpen))};
  function drawTiles(){
    const shown=ids.filter(k=>(libGrade==='all'||GRADES[k].tiers.includes(libGrade))&&(libType==='all'||structureKey(k)===libType));
    $('libCount').textContent=t(`${shown.length} of ${ids.length} compounds`,`${shown.length} de ${ids.length} compuestos`);
    const grid=$('tileGrid');
    if(!shown.length){
      grid.innerHTML=`<div class="emptyTiles"><p>${t('No compounds in this library match the selected filters.','Ningún compuesto de esta biblioteca coincide con los filtros seleccionados.')}</p><button type="button" id="resetLibFilters">${t('Reset filters','Restablecer filtros')}</button></div>`;
      $('resetLibFilters').onclick=()=>{libGrade='all';libType='all';updateLibButtons();drawTiles()};
      return;
    }
    grid.innerHTML=shown.map(k=>{
      const i=ids.indexOf(k);
      return `<article class="tile"><a class="tileLink" href="${compoundUrl(k)}" data-itv-nav="1"><div class="thumb"><img alt="" width="1200" height="750" loading="lazy" src="${image(k,defaultFrame(k))}"><small>0${i+1}</small></div><div class="tileTitle"><strong>${nameOf(k)}</strong><span aria-hidden="true">↗</span></div><small>${structureType(k)} · ${DB[k].events[0].year}–${DB[k].events.at(-1).year}</small></a><div class="tileGrade">${gradeBadge(k)}</div></article>`;
    }).join('');
  }
  function updateLibButtons(){
    libRoot.querySelectorAll('[data-grade]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.grade===libGrade)));
    libRoot.querySelectorAll('[data-type]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.type===libType)));
  }
  libRoot.querySelectorAll('[data-grade]').forEach(btn=>btn.onclick=()=>{libGrade=btn.dataset.grade;updateLibButtons();drawTiles()});
  libRoot.querySelectorAll('[data-type]').forEach(btn=>btn.onclick=()=>{libType=btn.dataset.type;updateLibButtons();drawTiles()});
  drawTiles();
}
function options(){
  return `<label class="choose">${t('Compound','Compuesto')} <select id="select">${ids.map(k=>`<option value="${k}" ${k===current?'selected':''}>${nameOf(k)}</option>`).join('')}</select></label>`;
}
const eventLabels=e=>e&&e.labels?e.labels.split('|').filter(Boolean):[];
const linkName=(k,lid)=>{const lab=DB[k].labels&&DB[k].labels.find(l=>l.id===lid);return lab?labelCopy(k,lab)[0]:lid};
function timeline(){
  const d=DB[current], events=d.events, e=events[step], first=step===0,last=step===events.length-1,k=current,ticket=++viewTicket;
  const lids=eventLabels(e);
  const partBar=lids.length?`<div class="partLinks" id="partLinks"><div class="filterLabel">${t('See it in the structure','Verlo en la estructura')}</div><div class="partList">${lids.map(lid=>`<a class="partBtn" href="${compoundUrl(k,lid)}" data-itv-nav="1" data-lid="${clean(lid)}">${clean(linkName(k,lid))} →</a>`).join('')}</div></div>`:'';
  main.innerHTML=`<section class="wrap block"><div class="bar"><div><a href="${researchUrl('all')}" data-itv-nav="1" class="back">← ${t("All studies","Todos los estudios")}</a><h1>${t('Research timeline','Cronología de estudios')}</h1><div class="gradeLine">${clean(nameOf(current))} · ${gradeBadge(current,true)}</div></div>${options()}</div>
    <p class="lead">${t('Selected publications by year. Each stop links to the original study.','Publicaciones seleccionadas por año. Cada punto enlaza con el estudio original.')}</p>
    <nav class="rail" aria-label="${t('Publications','Publicaciones')}">${events.map((x,i)=>`<a href="${timelineUrl(current,i)}" data-itv-nav="1" ${step===i?'aria-current="step"':''}><b>${x.year}</b><i></i><span>${x['headline_'+lang]}</span></a>`).join('')}</nav>
    <article class="paper"><div class="year"><div class="eyebrow">${nameOf(current)}</div>${e.year}<small>${kinds()[e.type]}</small></div>
    <div class="story" aria-live="polite"><h2>${e['headline_'+lang]}</h2><p class="lead">${e['body_'+lang]}</p>${external(pub(e.pmid),t('Original study','Estudio original')+' · PMID '+e.pmid)}${trialLink(e)}
    ${e.type==='structure'?'<p class="credit">'+citation(current)+'</p>':''}${partBar}</div></article>
    <div class="pager"><button id="prev" ${first?'disabled':''}>← ${t('Previous','Anterior')}</button><small>${step+1} / ${events.length}</small><button id="next" ${last?'disabled':''}>${t('Next','Siguiente')} →</button></div>
    <div class="actions"><a href="${compoundUrl(current)}" data-itv-nav="1" class="under">${t('Explore the structure','Ver la estructura')} →</a></div>
    </section>`;
  if(lids.length&&d.lazy&&!d.labels){
    ensureScene(k).then(()=>{
      if(viewTicket!==ticket||current!==k||!$('partLinks'))return;
      main.querySelectorAll('[data-lid]').forEach(a=>{a.textContent=linkName(k,a.dataset.lid)+' →'});
    }).catch(()=>{});
  }
  $('select').onchange=e=>navTo(timelineUrl(e.target.value,0));
  $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
  main.querySelector('.rail').onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      e.preventDefault();move(({ArrowLeft:-1,ArrowRight:1,Home:-step,End:events.length-step-1})[e.key]);
    }
  };
  function move(delta){navTo(timelineUrl(current,Math.max(0,Math.min(events.length-1,step+delta))));}
  const active=main.querySelector('[aria-current="step"]');
  active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.clientWidth/2+active.offsetWidth/2;
}
const spanish={
  cu:['Cobre (Cu²⁺)','Tres átomos de nitrógeno sujetan el ion de cobre.'],
  n_his:['Nitrógeno de la histidina','En el anillo, a 1,97 Å del cobre.'],
  n_amide:['Nitrógeno del enlace peptídico','Entre la glicina y la histidina, a 1,95 Å del cobre.'],
  n_gly:['Glicina','Su nitrógeno se encuentra a 2,01 Å del cobre.'],
  his:['Anillo de histidina','Uno de sus nitrógenos se une al cobre.'],
  lys:['Extremo de lisina','El extremo libre queda lejos del cobre.'],
  coo:['Grupo ácido','Un oxígeno se acerca al cobre vecino en el cristal.'],
  ctx_o1:['Oxígeno vecino','Contacto a 1,98 Å en el cristal.'],ctx_o2:['Quinto contacto','Contacto a 2,52 Å en el cristal.'],
  ctx_cu:['Enlace en el cristal','El cobre vecino forma parte de otra unidad del cristal.'],
  rec:['Receptor GLP-1','El dominio externo se sitúa sobre la membrana. El péptido entra en el receptor.'],
  rec_8YW3:['Receptor GLP-1','Verde. La semaglutida también se une a este receptor.'],
  rec_8YW4:['Receptor GIP','Melocotón. Falta gran parte del dominio externo en este modelo.'],
  rec_8YW5:['Receptor de glucagón','Azul. El péptido penetra en el receptor bajo este dominio.'],
  ade:['Adenina','La base del lado de la adenosina.'],riba:['Ribosa','El azúcar unido a la adenina.'],
  pp:['Dos fosfatos','El puente que une las dos mitades.'],ribn:['Ribosa','El azúcar unido a la nicotinamida.'],
  nic:['Nicotinamida','El anillo que participa en la transferencia de electrones.']
};
const ROLE_ES={
  'glycine: the first residue':'glicina: el primer residuo',
  'three prolines in a row: a stiff kink in the chain':'tres prolinas seguidas: un codo rígido en la cadena',
  'the only positively charged residue':'el único residuo con carga positiva',
  'two acidic residues side by side: negative charge':'dos residuos ácidos juntos: carga negativa',
  'valine: the last residue':'valina: el último residuo',
  'acidic: negative charge':'ácido: carga negativa',
  'proline: kinks the chain':'prolina: dobla la cadena',
  'glycine: smallest, flexible':'glicina: la más pequeña, flexible',
  'water-avoiding (hydrophobic)':'evita el agua (hidrófobo)',
  'the identified seven-residue fragment carries an acetyl group here':'el fragmento de siete residuos identificado lleva aquí un grupo acetilo',
  'two positive charges side by side':'dos cargas positivas juntas',
  'the one negative charge':'la única carga negativa',
  'glutamine: the last residue':'glutamina: el último residuo',
  'basic: positive charge':'básico: carga positiva',
  'polar, uncharged':'polar, sin carga',
  'aminoisobutyric acid: an unnatural amino acid':'ácido aminoisobutírico: un aminoácido no natural',
  'histidine':'histidina',
  'unnatural, mirror-image (D-form), with a large double ring':'no natural, especular (forma D), con un gran anillo doble',
  'mirror-image (D-form) phenylalanine':'fenilalanina especular (forma D)',
  'lysine, with an amide cap on the end':'lisina, con un extremo amida',
  'tyrosine: the receptor-activating start':'tirosina: el inicio que activa el receptor',
  "swapped: mirror-image alanine, so the DPP-4 enzyme can't cut here":'sustituida: alanina especular, para que la enzima DPP-4 no corte aquí',
  'swapped: natural GHRH has asparagine here':'sustituida: la GHRH natural tiene asparagina aquí',
  'swapped: natural GHRH has glycine here':'sustituida: la GHRH natural tiene glicina aquí',
  'swapped: natural GHRH has methionine, which oxidises easily':'sustituida: la GHRH natural tiene metionina, que se oxida con facilidad',
  'added lysine carrying the DAC hook, which binds albumin in blood: half-life of days':'lisina añadida que lleva el gancho DAC, que se une a la albúmina en sangre: vida media de días',
  'ring-bearing (aromatic)':'con anillo (aromático)',
  'alanine':'alanina',
  'glutamic acid: negative charge':'ácido glutámico: carga negativa',
  'aspartic acid: negative charge':'ácido aspártico: carga negativa',
  'glycine':'glicina'
};
function labelCopy(k,l){
  if(l.id==='ctx_cu')return t(['Crystal neighbour','This copper belongs to the next unit in the crystal.'],spanish.ctx_cu);
  if(lang==='es'&&spanish[l.id]) return spanish[l.id];
  if(l.id.startsWith('pep_')){
    const rec={pep_8YW3:t('GLP-1 receptor','receptor GLP-1'),pep_8YW4:t('GIP receptor','receptor GIP'),pep_8YW5:t('glucagon receptor','receptor de glucagón')}[l.id];
    return [nameOf(k)+(rec?t(' · on the ',' · en el ')+rec:''),t(l.sub,'Cada vista muestra una copia distinta del mismo péptido unida a un receptor.')];
  }
  const num=Number(l.id.slice(1)), title=l.text.replace(/^Start · /,'').replace(/^End · /,'');
  if(k==='reta'&&l.kind==='residue')return [title,t(l.sub,'Complejo izquierdo · posiciones 1–30 del modelo 8YW3.')];
  if(k==='sema'&&l.kind==='residue'){
    const sub={7:'La cadena comienza en el interior del receptor.',8:'La sustitución ayuda a resistir la degradación por DPP-4.',26:'El color cobre señala la unión y parte del conector. No se resolvió el ácido graso.',34:'Aquí la arginina sustituye a la lisina.'};
    const distance=l.sub.match(/([0-9.]+) Å from/);
    const spanishDistance=distance?'A '+distance[1].replace('.',',')+' Å del receptor.':'Contacto con el receptor a menos de 4 Å.';
    return [t(l.text,title.replace('linker','conector')),t(l.sub.replace('. · touching the receptor','. Within 4 Å of the receptor.').replace('. · ','. '),[sub[num],spanishDistance].filter(Boolean).join(' '))];
  }
  if(l.kind==='residue'){
    // Plain-language role from labels.json (Spanish below). A range label ("Pro 3–5") is anchored on one residue,
    // so its button names that residue and the description gives the range.
    const range=title.match(/^(.+?) (\d+)–(\d+)$/);
    const plain=range?range[1]+' '+num:title;
    const role=t(l.sub,ROLE_ES[l.sub]||l.sub);
    const span=range?t(' Residues '+range[2]+'–'+range[3]+'.',' Residuos '+range[2]+'–'+range[3]+'.'):'';
    const where={
      'cjc.k1':t('Start at the upper left and follow the beads to the right.','Empieza arriba a la izquierda y sigue las esferas hacia la derecha.'),
      'cjc.k8':t('The last bead before the chain curves into the next row.','La última esfera antes de la curva hacia la siguiente fila.'),
      'cjc.k15':t('Near the middle of the sequence, on the second row.','Cerca del centro de la secuencia, en la segunda fila.'),
      'cjc.k27':t('Three more residues follow before the copper-coloured tag.','Siguen tres residuos antes del extremo de color cobre.')
    }[k+'.'+l.id]||'';
    const total=DB[k].labels.filter(x=>x.kind==='residue').length;
    const pos=t('Position '+num+' of '+total+'.','Posición '+num+' de '+total+'.');
    return [plain,[role.charAt(0).toUpperCase()+role.slice(1)+'.'+span,where,pos].filter(Boolean).join(' ')];
  }
  return [l.text,l.sub];
}
function bestAngle(d,j,target=defaultFrame(d.scene),weight=0.45){
  let best=-Infinity,index=target;
  d.data.forEach(({p},i)=>{
    const [x,y,dist,v]=p[j];
    const clearance=Math.min(80,...p.map(([u,w,,visible],a)=>a===j||!visible||d.labels[a].tier!=='key'?Infinity:Math.hypot((x-u)*1200,(y-w)*750)));
    const gap=Math.abs(i-target),off=d.mode==='spin'?Math.min(gap,48-gap):gap;
    const score=1000*v+clearance-weight*off-dist*0.2;
    if(score>best){best=score;index=i}
  });
  return index;
}
// Inline colour legend entries confirmed from labels.json, guide(), milestones.tsv and rendered frames.
// epi and nad element colours (and white carbon spheres in ghkcu) are omitted because repo text/data do not name them.
const LEGEND={
  ghkcu:[['copper','Copper ion (Cu²⁺)','Ion de cobre (Cu²⁺)'],['teal','Nitrogen','Nitrógeno'],['peach','Oxygen','Oxígeno'],['dashed','Crystal-only links','Enlaces solo del cristal'],['faded','Neighbouring crystal unit','Unidad vecina del cristal']],
  sema:[['ribbon','Semaglutide peptide (7–36)','Péptido semaglutida (7–36)'],['surface','GLP-1 receptor','Receptor GLP-1'],['line-copper','Lys 26 attachment & linker','Unión en Lys 26 y conector']],
  reta:[['ribbon','Retatrutide peptide','Péptido retatrutida'],['surface-green','GLP-1 receptor (8YW3)','Receptor GLP-1 (8YW3)'],['surface-peach','GIP receptor (8YW4)','Receptor GIP (8YW4)'],['surface-blue','Glucagon receptor (8YW5)','Receptor de glucagón (8YW5)']],
  bpc:[['white','Glycine','Glicina'],['sage','Hydrophobic or proline (Pro, Ala, Leu, Val)','Hidrófobo o prolina (Pro, Ala, Leu, Val)'],['peach','Acidic · negative charge (Glu, Asp)','Ácido · carga negativa (Glu, Asp)'],['blue','Basic · positive charge (Lys)','Básico · carga positiva (Lys)']],
  tb5:[['sage','Hydrophobic (Leu)','Hidrófobo (Leu)'],['blue','Basic · positive charge (Lys)','Básico · carga positiva (Lys)'],['cream','Polar, uncharged (Thr, Gln)','Polar, sin carga (Thr, Gln)'],['peach','Acidic · negative charge (Glu)','Ácido · carga negativa (Glu)']],
  ipa:[['sage','Aib (unnatural amino acid)','Aib (aminoácido no natural)'],['blue','His 2, Lys 5','His 2, Lys 5'],['lavender','Ring-bearing (D-2-Nal, D-Phe)','Con anillo (D-2-Nal, D-Phe)']],
  cjc:[['sage','Hydrophobic or D-Ala (Ala, Ile, Leu, Val, D-Ala)','Hidrófobo o D-Ala (Ala, Ile, Leu, Val, D-Ala)'],['peach','Acidic · negative charge (Asp)','Ácido · carga negativa (Asp)'],['blue','Basic · positive charge (Arg, Lys)','Básico · carga positiva (Arg, Lys)'],['cream','Polar, uncharged (Thr, Gln, Ser)','Polar, sin carga (Thr, Gln, Ser)'],['lavender','Ring-bearing · aromatic (Tyr, Phe)','Con anillo · aromático (Tyr, Phe)'],['tag-copper','DAC albumin-binding tag (Lys 30)','Etiqueta DAC de unión a albúmina (Lys 30)']]
};
const LEGEND_MAP={
  ghkcu:{copper:['cu'],teal:['n_his','n_amide','n_gly'],faded:['ctx_cu']},
  sema:{surface:['rec'],'line-copper':['r26'],ribbon:[]},
  reta:{ribbon:['pep_8YW3','pep_8YW4','pep_8YW5'],'surface-green':['rec_8YW3'],'surface-peach':['rec_8YW4'],'surface-blue':['rec_8YW5']},
  cjc:{'tag-copper':['k30']}
};
function legendIdsFor(k,sw){
  if(k==='sema'&&sw==='ribbon')return DB.sema.labels?DB.sema.labels.filter(l=>l.kind==='residue').map(l=>l.id):[];
  return (LEGEND_MAP[k]&&LEGEND_MAP[k][sw])||[];
}
function legendMarkup(k,withId=true){
  const items=LEGEND[k];
  if(!items||!items.length)return '';
  const map=LEGEND_MAP[k]||{};
  return `<ul class="legend"${withId?' id="legend"':''} aria-label="${t('Colour legend','Leyenda de colores')}">${items.map(([sw,en,es])=>`<li${map[sw]!==undefined?` data-lg="${sw}"`:''}><span class="swatch sw-${sw}" aria-hidden="true"></span><span>${clean(t(en,es))}</span></li>`).join('')}</ul>`;
}
function view(targetLabel='',preserveState=false){
  stopAnim();
  const k=current,d=DB[k],ticket=++viewTicket;
  if(d.lazy&&(!d.labels||!d.data)){
    main.innerHTML=`<section class="wrap block"><div class="bar"><div><a href="${libraryUrl()}" data-itv-nav="1" class="back">← ${t('Library','Biblioteca')}</a><h1>${nameOf(k)}</h1><div class="gradeLine">${gradeBadge(k,true)}</div></div>${options()}</div>
    <div class="viewer"><div><div class="stageWrap"><div id="stage"><img draggable="false" id="molecule" width="1200" height="750" src="${image(k,defaultFrame(k))}" alt="${nameOf(k)} · ${structureType(k)}"><div id="pins"></div></div></div>
    ${legendMarkup(k)}</div>
    <aside><div class="eyebrow"><i></i>${structureType(k)}</div>
    <div class="focus" aria-live="polite"><h2 id="labelTitle">${t('Loading structure…','Cargando estructura…')}</h2><p id="labelText">${t('Fetching label anchors and remaining angles.','Cargando etiquetas y ángulos restantes.')}</p></div>
    <a class="primary" href="${timelineUrl(k,0)}" data-itv-nav="1">${t('Research timeline','Cronología')} <b>→</b></a>
    ${k==='sema'||k==='reta'?`<a class="compareLink under" href="${compareUrl()}" data-itv-nav="1">${k==='sema'?t('Compare with retatrutide','Comparar con retatrutida'):t('Compare with semaglutide','Comparar con semaglutida')} →</a>`:''}
    </aside></div>
    <div class="proof"><div class="eyebrow">${t('How to read this image','Cómo leer esta imagen')}</div><div>${guide(k)}<p class="credit">${citation(k)}${k==='sema'?' · '+external('https://www.accessdata.fda.gov/drugsatfda_docs/nda/2021/215256Orig1s000PharmR.pdf#page=11','FDA · p. 11'):''}</p></div></div>${sports(k)}</section>`;
    $('select').onchange=e=>navTo(compoundUrl(e.target.value));
    ensureScene(k).then(()=>{if(viewTicket===ticket&&current===k)view(targetLabel,preserveState)}).catch(()=>{
      if(viewTicket===ticket&&$('labelTitle')){$('labelTitle').textContent=t('Could not load labels','No se pudieron cargar las etiquetas');$('labelText').textContent=t('Check that the compound folder and labels.json are available.','Comprueba que la carpeta del compuesto y labels.json estén disponibles.')}
    });
    return;
  }
  preloadFrames(k);
  const labs=d.labels;
  const keys=labs.map((_,j)=>j).filter(j=>labs[j].tier==='key');
  const sequence=labs.map((_,j)=>j).filter(j=>labs[j].kind==='residue').sort((a,b)=>Number(labs[a].id.slice(1))-Number(labs[b].id.slice(1)));
  const strip=k==='ghkcu'?['n_gly','his','lys'].map(id=>labs.findIndex(l=>l.id===id)):sequence;
  const tour=k==='cjc'?keys:keys.slice(0,5);
  const targetIdx=!preserveState&&targetLabel?labs.findIndex(l=>l.id===targetLabel):-1;
  if(targetIdx>=0){chosen=targetIdx;tourStep=-1;zoom=1;panX=0;panY=0;frame=bestAngle(d,chosen);glowSel=true}
  else if(!labs[chosen])chosen=keys[0];
  const button=(j,cls='')=>`<button class="${cls}" data-j="${j}">${clean(labelCopy(k,labs[j])[0])}</button>`;
  const recBar=k==='reta'?`<div class="recFocus" role="group" aria-label="${t('Focus receptor complex','Enfocar complejo receptor')}"><span class="filterLabel">${t('Focus complex','Enfocar complejo')}</span><div class="recButtons">${[['rec_8YW3','GLP-1','GLP-1'],['rec_8YW4','GIP','GIP'],['rec_8YW5','Glucagon','Glucagón']].map(([id,en,es])=>`<button type="button" data-rec="${id}" aria-pressed="${zoom===2&&labs[chosen].id===id}">${t(en,es)}</button>`).join('')}</div><small class="recNote">${t('The sequence strip follows the left (8YW3) complex only.','La secuencia corresponde únicamente al complejo izquierdo (8YW3).')}</small></div>`:'';
  const hasLive=LIVE3D_SET.has(k),webMode=isWebBuild();
  const keptPanel=preserveState&&live3dCtrl&&live3dCompound===k?live3dCtrl.panel:null;
  if(keptPanel&&keptPanel.parentNode&&keptPanel.parentNode.removeChild)keptPanel.parentNode.removeChild(keptPanel);
  const liveBtn=hasLive?(webMode?`<button type="button" id="live3dBtn">${t('Explore in 3D','Explorar en 3D')}</button>`:`<button type="button" id="live3dBtn" disabled aria-describedby="live3dNote">${t('Explore in 3D','Explorar en 3D')}</button>`):'';
  const liveNote=hasLive?(webMode?`<small class="hint" id="live3dErr" role="status" aria-live="polite" hidden></small>`:`<small class="hint" id="live3dNote">${t('The live 3D view is available in the online version','La vista 3D en vivo está disponible en la versión en línea')}</small>`):'';
  const sweepBar=d.mode==='sweep'?`<div class="sweepGauge" id="sweepGauge"><svg class="sweepSvg" viewBox="0 0 260 38" width="260" height="38" aria-hidden="true"><path d="M 24 28 Q 130 6 236 28" fill="none" stroke="#c2d0ca" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="28" r="3.5" fill="#435e5b"/><circle cx="236" cy="28" r="3.5" fill="#435e5b"/><line id="sweepTick" x1="130" y1="8" x2="130" y2="24" stroke="#075e62" stroke-width="2" stroke-linecap="round"/><circle id="sweepDot" cx="130" cy="17" r="5.5" fill="#075e62" stroke="#fff" stroke-width="1.5"/></svg><output id="sweepText" class="sweepText" aria-live="polite"></output></div>`:'';
  main.innerHTML=`<section class="wrap block"><div class="bar"><div><a href="${libraryUrl()}" data-itv-nav="1" class="back">← ${t('Library','Biblioteca')}</a><h1>${nameOf(k)}</h1><div class="gradeLine">${gradeBadge(k,true)}</div></div>${options()}</div>
  <div class="viewer"><div><div class="stageWrap" id="stageWrap"><div id="stage"><img draggable="false" id="molecule" width="1200" height="750" alt="${nameOf(k)} · ${structureType(k)}"><canvas class="glowCanvas" id="glowCanvas" width="600" height="375" aria-hidden="true"></canvas><div id="ghostLayer" aria-hidden="true"></div><div id="pins"></div><div id="glowTip" class="glowTip" role="tooltip" hidden></div><div id="ghostHint" class="ghostHint" role="status" aria-live="polite" hidden></div></div></div>
  ${sweepBar}
  ${recBar}
  ${legendMarkup(k)}
  <div class="rotate" id="rotateRow"><button id="left" aria-label="${t('Previous angle','Ángulo anterior')}">←</button><input id="angle" type="range" min="0" max="47" aria-label="${t('Rotate structure','Girar estructura')}"><button id="right" aria-label="${t('Next angle','Ángulo siguiente')}">→</button><output id="degrees"></output></div>
  <div class="viewControls" id="viewControls"><button type="button" id="zoom" aria-pressed="false">${t('Magnify selection','Ampliar selección')} ×2</button><button type="button" id="resetView">${t('Reset view','Restablecer vista')}</button>${liveBtn}</div>${liveNote}<small class="hint" id="stageHint">${t('Drag to rotate or use the arrow keys on the slider.','Arrastra para girar o usa las flechas en el control.')}</small><small class="hint" id="pointHint">${pointHintText()}</small>
  ${strip.length?`<div class="eyebrow stripTitle">${k==='reta'?t('Left complex · modelled positions','Complejo izquierdo · posiciones modeladas'):t('Sequence · select a position','Secuencia · elige una posición')}</div><div class="strip">${strip.map(j=>button(j)).join('')}</div>`:''}
  </div><aside><div class="eyebrow"><i></i>${structureType(k)}</div>
  <div class="focus" aria-live="polite"><small id="longName"></small><h2 id="labelTitle"></h2><p id="labelText"></p><small class="unrenderedNote" id="unrenderedNote" hidden></small></div>
  <div id="partStudies" class="partStudies" hidden></div>
  <div class="tourBar"><button type="button" id="tour"></button><span id="tourCount" role="status" aria-live="polite" hidden></span><button type="button" id="endTour" hidden>${t('End tour','Terminar recorrido')}</button></div><div class="labels">${keys.map(j=>button(j)).join('')}</div>
  ${keys.length<labs.length?`<details id="extra"><summary>${t('All labels','Todas las etiquetas')} (${labs.length})</summary><div class="labels">${labs.map((_,j)=>button(j)).join('')}</div></details>`:''}
  <a class="primary" href="${timelineUrl(k,0)}" data-itv-nav="1">${t('Research timeline','Cronología')} <b>→</b></a>
  ${k==='sema'||k==='reta'?`<a class="compareLink under" href="${compareUrl()}" data-itv-nav="1">${k==='sema'?t('Compare with retatrutide','Comparar con retatrutida'):t('Compare with semaglutide','Comparar con semaglutida')} →</a>`:''}
  </aside></div>
  <div class="proof"><div class="eyebrow">${t('How to read this image','Cómo leer esta imagen')}</div><div>${guide(k)}<p class="credit">${citation(k)}${k==='sema'?' · '+external('https://www.accessdata.fda.gov/drugsatfda_docs/nda/2021/215256Orig1s000PharmR.pdf#page=11','FDA · p. 11'):''}</p></div></div>${sports(k)}</section>`;
  $('select').onchange=e=>navTo(compoundUrl(e.target.value));
  const stage=$('stage'),angle=$('angle'),pins=$('pins'),glowCanvas=$('glowCanvas'),glowTip=$('glowTip');
  $('zoom').onclick=()=>{
    zoom=zoom===1?2:1;panX=0;panY=0;
    $('zoom').setAttribute('aria-pressed',String(zoom===2));show(frame);
  };
  $('resetView').onclick=()=>{syncPart(k,'');
    zoom=1;panX=0;panY=0;tourStep=-1;glowSel=false;pointerJ=-1;legendKey='';glowEmpty=false;
    if(glowTip)glowTip.hidden=true;
    clearGlow(glowCanvas);
    $('zoom').setAttribute('aria-pressed','false');syncTour();glide(defaultFrame(k));
  };
  let linked=-1,pointerJ=-1,legendKey='',glowEmpty=false,glowLoaded=false,selEmpty=false,lastHover=null;
  function activeGlowSpec(){
    if(pointerJ>=0)return {key:labs[pointerJ].id,ids:[labs[pointerJ].id]};
    if(legendKey)return {key:'lg:'+legendKey,ids:legendIdsFor(k,legendKey)};
    if(linked>=0)return {key:labs[linked].id,ids:[labs[linked].id]};
    if(glowSel)return {key:labs[chosen].id,ids:[labs[chosen].id]};
    return null;
  }
  function syncGlow(allowFetch=true){
    const spec=activeGlowSpec();
    if(!spec){glowEmpty=false;glowLoaded=false;selEmpty=false;clearGlow(glowCanvas);updateGhost();return}
    const st=getMaskState(k);
    if(!st.active&&!allowFetch){glowEmpty=false;glowLoaded=false;clearGlow(glowCanvas);updateGhost();return}
    if(st.meta&&st.frames[frame]){
      const hits=renderGlow(glowCanvas,k,frame,st.frames[frame],maskIndicesFor(st.meta,spec.ids),spec.key);
      glowEmpty=hits===0;glowLoaded=true;
      if(!legendKey&&pointerJ<0&&linked<0&&glowSel)selEmpty=glowEmpty;
      updateGhost();
      return;
    }
    if(!allowFetch)return;
    const f0=frame;
    withMask(k,f0,()=>viewTicket===ticket&&current===k&&frame===f0,()=>{
      if(lastHover&&!isTouchUI())applyHoverPoint(lastHover.x,lastHover.y);
      else syncGlow(false);
    });
  }
  function hideTip(){if(glowTip){glowTip.hidden=true;glowTip.textContent=''}}
  function applyHoverPoint(clientX,clientY){
    const st=getMaskState(k);
    if(!st.meta||!st.frames[frame])return;
    const [dx,dy]=calcPan(),pt=maskPoint(stage,clientX,clientY,zoom,dx,dy);
    const lid=pt?labelAtPixel(st.meta,st.frames[frame][pt[1]*MW+pt[0]]):'';
    const j=lid?labs.findIndex(l=>l.id===lid):-1;
    if(j>=0){pointerJ=j;if(glowTip)positionTip(glowTip,labelCopy(k,labs[j])[0],pt[2],pt[3]);if(linked!==j)setLinked(j);else syncGlow(false)}
    else{pointerJ=-1;hideTip();if(linked>=0)setLinked(-1);else syncGlow(false)}
  }
  function selectAtPoint(clientX,clientY){
    const f0=frame,[dx,dy]=calcPan(),z0=zoom,t0=ticket;
    withMask(k,f0,()=>viewTicket===t0&&current===k&&frame===f0,st=>{
      const pt=maskPoint(stage,clientX,clientY,z0,dx,dy);
      const lid=pt?labelAtPixel(st.meta,st.frames[f0][pt[1]*MW+pt[0]]):'';
      const j=lid?labs.findIndex(l=>l.id===lid):-1;
      if(j>=0){tourStep=-1;glowSel=true;hideTip();pick(j,false,true)}
    });
  }
  function updateGhost(){
    const gl=$('ghostLayer'),gh=$('ghostHint'),un=$('unrenderedNote');
    if(un){
      const showUn=selEmpty&&glowSel&&!(live3dCtrl&&live3dCompound===k);
      un.hidden=!showUn;
      un.textContent=showUn?unrenderedMsg():'';
    }
    if(!gl||!gh)return;
    const gJ=linked>=0?linked:(glowSel&&glowEmpty?chosen:-1);
    const isDrawn=gJ>=0&&Array.from(pins.children).some(el=>+el.dataset.j===gJ);
    const emptySingle=glowLoaded&&glowEmpty&&!legendKey&&gJ>=0;
    if(gJ<0){gl.replaceChildren();gh.hidden=true;gh.textContent='';return}
    const [dx,dy]=calcPan(),[u,w,,v]=d.data[frame].p[gJ];
    const x=u*zoom+dx,y=w*zoom+dy;
    if(x<0.01||x>0.99||y<0.01||y>0.99){
      gl.replaceChildren();
      gh.hidden=false;
      gh.textContent=t('Not visible from this angle — select to turn to it','No es visible desde este ángulo: selecciónalo para girar hacia él');
      return;
    }
    if(isDrawn){
      gl.replaceChildren();
      gh.hidden=!emptySingle;
      gh.textContent=emptySingle?unrenderedMsg():'';
      return;
    }
    gh.hidden=!emptySingle;
    gh.textContent=emptySingle?unrenderedMsg():'';
    let el=gl.children[0];
    if(!el){el=document.createElement('span');gl.append(el)}
    el.className='dot ghostPin'+(v?'':' hiddenPoint');
    el.dataset.j=String(gJ);
    el.style.left=x*100+'%';el.style.top=y*100+'%';
    el.setAttribute('aria-hidden','true');
  }
  function applyLinked(){
    main.querySelectorAll('[data-j]').forEach(btn=>btn.classList.toggle('linked',+btn.dataset.j===linked));
    Array.from(pins.children).forEach(el=>el.classList.toggle('linked',+el.dataset.j===linked));
    updateGhost();
  }
  function setLinked(j){linked=j;applyLinked();syncGlow(j>=0)}
  function nudgeEdge(dir){
    if(reduced.matches||d.mode!=='sweep')return;
    const cls=dir<0?'nudge-left':'nudge-right';
    stage.classList.toggle('nudge-left',false);
    stage.classList.toggle('nudge-right',false);
    void stage.offsetWidth;
    stage.classList.toggle(cls,true);
  }
  stage.onanimationend=()=>{stage.classList.toggle('nudge-left',false);stage.classList.toggle('nudge-right',false)};
  function updateSweepGauge(degrees){
    if(d.mode!=='sweep'||!$('sweepText'))return;
    const minDeg=d.data[0].angle,maxDeg=d.data[47].angle;
    $('sweepText').value=t(`Angle ${fmtDeg(degrees)} of ${fmtDeg(minDeg)} to ${fmtDeg(maxDeg)}`,`Ángulo ${fmtDeg(degrees)} de ${fmtDeg(minDeg)} a ${fmtDeg(maxDeg)}`);
    const tArc=frame/47,u=1-tArc;
    const bx=u*u*24+2*u*tArc*130+tArc*tArc*236;
    const by=u*u*28+2*u*tArc*6+tArc*tArc*28;
    const dot=$('sweepDot'),tick=$('sweepTick');
    if(dot){dot.setAttribute('cx',bx.toFixed(1));dot.setAttribute('cy',by.toFixed(1));dot.setAttribute('fill',frame===0||frame===47?'#a04d28':'#075e62')}
    if(tick){tick.setAttribute('x1',bx.toFixed(1));tick.setAttribute('x2',bx.toFixed(1));tick.setAttribute('y1',(by-9).toFixed(1));tick.setAttribute('y2',(by+6).toFixed(1));tick.setAttribute('stroke',frame===0||frame===47?'#a04d28':'#075e62')}
  }
  function glide(to){   // step through the frames between, so the reader sees the molecule turn
    stopAnim();
    let from=frame,delta=to-from;
    if(d.mode==='spin'){delta=((delta%48)+72)%48-24}
    if(reduced.matches||!delta){show(to);return}
    const t0=nowMs(),ms=Math.min(600,120+Math.abs(delta)*18);
    const tick=now=>{if(viewTicket!==ticket||current!==k)return;const f=Math.min(1,(now-t0)/ms),e=f<.5?2*f*f:1-((-2*f+2)**2)/2;show(from+Math.round(delta*e));if(f<1)anim=requestAnimationFrame(tick);else anim=0};
    anim=requestAnimationFrame(tick);
  }
  function updateResetDisabled(){
    $('resetView').disabled=zoom===1&&panX===0&&panY===0&&frame===defaultFrame(k)&&tourStep<0;
  }
  function calcPan(){
    const [cx,cy]=d.data[frame].p[chosen];
    const baseDx=Math.max(1-zoom,Math.min(0,.5-zoom*cx));
    const baseDy=Math.max(1-zoom,Math.min(0,.5-zoom*cy));
    const dx=Math.max(1-zoom,Math.min(0,baseDx+panX));
    const dy=Math.max(1-zoom,Math.min(0,baseDy+panY));
    if(zoom===1){panX=0;panY=0}else{panX=dx-baseDx;panY=dy-baseDy}
    return [dx,dy];
  }
  function updatePanView(){
    const p=d.data[frame].p,[dx,dy]=calcPan();
    const tr='translate('+dx*100+'%,'+dy*100+'%) scale('+zoom+')';
    $('molecule').style.transform=tr;
    if(glowCanvas)glowCanvas.style.transform=tr;
    Array.from(pins.children).forEach(el=>{
      const [u,w]=p[+el.dataset.j];
      el.style.left=(u*zoom+dx)*100+'%';
      el.style.top=(w*zoom+dy)*100+'%';
    });
    updateResetDisabled();
    updateGhost();
  }
  function syncTour(){
    $('tour').textContent=(tourStep<0?t('Take the tour','Iniciar recorrido'):tourStep===tour.length-1?t('Restart tour','Repetir recorrido'):t('Next stop','Siguiente parada'))+' →';
    $('tourCount').hidden=tourStep<0;
    $('tourCount').textContent=tourStep<0?'':t(`Stop ${tourStep+1} of ${tour.length}`,`Parada ${tourStep+1} de ${tour.length}`);
    $('endTour').hidden=tourStep<0;
    updateResetDisabled();
  }
  function syncLiveChrome(open){
    if($('stage'))$('stage').hidden=open;
    for(const id of ['sweepGauge','rotateRow','viewControls','stageHint','pointHint'])if($(id))$(id).hidden=open;
    if(k==='reta')main.querySelectorAll('[data-rec]').forEach(btn=>btn.setAttribute('aria-pressed',String(open?btn.dataset.rec==='rec_'+live3dComplex:(zoom===2&&labs[chosen].id===btn.dataset.rec))));
  }
  function pick(j,instant,updateUrl=false){
    chosen=j;panX=0;panY=0;selEmpty=false;
    if(updateUrl)syncPart(k,labs[j].id);
    const lastVis=tour.length>1&&d.mode==='sweep'?d.data.reduce((m,r,i)=>r.p[tour[tour.length-1]][3]?i:m,0):47;
    const target=tourStep>=0?Math.round(d.mode==='spin'?tourStep*48/tour.length:(tour.length>1?tourStep/(tour.length-1):0.5)*lastVis):defaultFrame(k);
    const to=tourStep>=0?bestAngle(d,j,target,2.5):bestAngle(d,j);
    const [title,body]=labelCopy(k,labs[j]);
    $('longName').textContent=labs[j].kind==='residue'?identify(labs[j].text):'';
    $('labelTitle').textContent=title;$('labelText').textContent=body;
    const ps=$('partStudies');
    if(ps){
      const lid=labs[j].id;
      const hits=d.events.map((ev,idx)=>({ev,idx})).filter(({ev})=>eventLabels(ev).includes(lid));
      if(hits.length){
        ps.hidden=false;
        ps.innerHTML=`<div class="filterLabel">${t('Studies about this part','Estudios sobre esta parte')}</div><div class="partList">${hits.map(({ev,idx})=>`<a class="partBtn" href="${timelineUrl(k,idx)}" data-itv-nav="1">${ev.year} · ${clean(ev['headline_'+lang])} →</a>`).join('')}</div>`;
      }else{ps.hidden=true;ps.innerHTML=''}
    }
    main.querySelectorAll('[data-j]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.j===j)));
    syncTour();
    const sb=main.querySelector('.strip [aria-pressed="true"]'),sp=sb&&sb.parentElement;
    if(sp&&sb.getBoundingClientRect&&sp.getBoundingClientRect){const a=sb.getBoundingClientRect(),b=sp.getBoundingClientRect();sp.scrollLeft+=a.left+a.width/2-(b.left+b.width/2)}
    if(live3dCtrl&&live3dCompound===k){
      const lid=labs[j].id;
      if(k==='reta'){
        const tc=retaComplexForLabel(lid);
        if(tc&&tc!==live3dComplex){
          live3dComplex=tc;
          syncLiveChrome(true);
          live3dCtrl.switchComplex(tc,lid);
          return;
        }
      }
      if(!instant)live3dCtrl.focusLabel(lid);
      return;
    }
    if(instant){frame=to;show(frame)}else glide(to);
  }
  let suppressPinClick=false;
  function show(i){
    frame=d.mode==='spin'?((i%48)+48)%48:Math.min(47,Math.max(0,i));
    const {p,angle:degrees}=d.data[frame];
    const img=$('molecule');
    if(img.dataset.frame!==String(frame)){img.src=image(k,frame);img.dataset.frame=String(frame)}
    angle.value=frame;
    $('degrees').value=degrees+'°';angle.setAttribute('aria-valuetext',degrees+'°');
    $('left').disabled=d.mode!=='spin'&&frame===0;
    $('right').disabled=d.mode!=='spin'&&frame===47;
    updateSweepGauge(degrees);
    const focusedPin=typeof document!=='undefined'&&document.activeElement&&pins.contains&&pins.contains(document.activeElement)?+document.activeElement.dataset.j:-1;
    pins.replaceChildren();
    const placed=[];
    const [dx,dy]=calcPan();
    stage.classList.toggle('zoomed',zoom===2);
    $('stageHint').textContent=zoom===2?t('Drag to pan while magnified. Reset view or zoom out to rotate.','Arrastra para desplazar con zoom. Restablece o quita el zoom para girar.'):t('Drag to rotate or use the arrow keys on the slider.','Arrastra para girar o usa las flechas en el control.');
    updateResetDisabled();
    const tr='translate('+dx*100+'%,'+dy*100+'%) scale('+zoom+')';
    img.style.transform=tr;
    if(glowCanvas)glowCanvas.style.transform=tr;
    const drawn=[];
    for(const j of [chosen,...keys.filter(j=>j!==chosen)]){
      const [u,w,,v]=p[j],x=u*zoom+dx,y=w*zoom+dy;
      if(placed.length>=6)break;
      if(j!==chosen&&(x<0.035||x>0.965||y<0.06||y>0.94))continue;
      if(j!==chosen&&(!v||placed.some(([a,b])=>Math.hypot((a-x)*stage.clientWidth,(b-y)*stage.clientHeight)<34)))continue;
      placed.push([x,y]);
      drawn.push({j,x,y,v});
    }
    // Append pins left-to-right (then top-to-bottom) for predictable keyboard tab order.
    drawn.sort((a,b)=>a.x-b.x||a.y-b.y);
    for(const {j,x,y,v} of drawn){
      const el=document.createElement('button');
      const pinTitle=labelCopy(k,labs[j])[0];
      el.type='button';
      el.className='dot'+(j===chosen?' active':'')+(v?'':' hiddenPoint')+(j===linked?' linked':'');
      el.dataset.j=String(j);
      el.style.left=x*100+'%';el.style.top=y*100+'%';
      el.setAttribute('aria-label',pinTitle);
      el.setAttribute('aria-pressed',String(j===chosen));
      el.tabIndex=0;
      el.title=pinTitle;
      el.onclick=()=>{if(suppressPinClick){suppressPinClick=false;return}tourStep=-1;glowSel=true;pick(j,false,true)};
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tourStep=-1;glowSel=true;pick(j,false,true)}};
      bindLink(el,j,()=>linked,setLinked);
      pins.append(el);
    }
    applyLinked();
    syncGlow(getMaskState(k).active||glowSel);
    if(k==='reta')main.querySelectorAll('[data-rec]').forEach(btn=>btn.setAttribute('aria-pressed',String(zoom===2&&labs[chosen].id===btn.dataset.rec)));
    if(focusedPin>=0){const fEl=Array.from(pins.children).find(el=>+el.dataset.j===focusedPin);if(fEl)fEl.focus()}
    $('labelTitle').textContent=labelCopy(k,labs[chosen])[0]+(p[chosen][3]?'':t(' · behind',' · detrás'));
  }
  main.querySelectorAll('[data-j]').forEach(btn=>{
    const j=+btn.dataset.j;
    btn.onclick=()=>{tourStep=-1;glowSel=true;pick(j,false,true)};
    bindLink(btn,j,()=>linked,setLinked);
  });
  bindLegend(main,sw=>{legendKey=sw;syncGlow(Boolean(sw))});
  if(hasLive&&webMode){
    live3dCallbacks={
      onSelect:lid=>{const idx=labs.findIndex(l=>l.id===lid);if(idx>=0){tourStep=-1;glowSel=true;pick(idx,true,true)}},
      onClose:()=>{live3dCtrl=null;live3dCompound='';syncLiveChrome(false);if($('live3dBtn'))$('live3dBtn').disabled=false;show(frame)},
      onError:msg=>{live3dCtrl=null;live3dCompound='';syncLiveChrome(false);if($('live3dBtn'))$('live3dBtn').disabled=false;if($('live3dErr')){$('live3dErr').textContent=msg;$('live3dErr').hidden=false}}
    };
  }
  if(hasLive&&webMode&&$('live3dBtn')){
    $('live3dBtn').onclick=()=>{
      const btn=$('live3dBtn'),errEl=$('live3dErr');
      if(live3dCtrl&&live3dCompound===k)return;
      if(errEl){errEl.hidden=true;errEl.textContent=''}
      btn.disabled=true;
      const t0=ticket;
      loadLive3DAssets().then(V=>{
        if(viewTicket!==t0||current!==k)return;
        const ctrl=V.createController({
          compound:k,complexCode:live3dComplex,lang,getName:nameOf,
          getLabelText:lid=>{const lab=labs.find(l=>l.id===lid);return lab?labelCopy(k,lab)[0]:''},
          isReduced:()=>reduced.matches,isTouch:isTouchUI,
          onSelect:lid=>live3dCallbacks&&live3dCallbacks.onSelect(lid),
          onClose:()=>live3dCallbacks&&live3dCallbacks.onClose(),
          onError:msg=>live3dCallbacks&&live3dCallbacks.onError(msg),
          getReturnFocus:()=>$('live3dBtn')
        });
        live3dCtrl=ctrl;live3dCompound=k;
        $('stageWrap').append(ctrl.panel);
        syncLiveChrome(true);
        ctrl.start();
      }).catch(()=>{
        if(viewTicket!==t0||current!==k)return;
        btn.disabled=false;
        if(errEl){errEl.textContent=t("Your browser can't show the live 3D view",'Tu navegador no puede mostrar la vista 3D en vivo');errEl.hidden=false}
      });
    };
  }
  if(k==='reta'){
    main.querySelectorAll('[data-rec]').forEach(btn=>{
      const j=labs.findIndex(l=>l.id===btn.dataset.rec);
      btn.onclick=()=>{
        if(j<0)return;
        tourStep=-1;
        if(live3dCtrl&&live3dCompound==='reta'){
          const code=btn.dataset.rec.replace('rec_','');
          live3dComplex=code;
          pick(j,true,true);
          syncLiveChrome(true);
          live3dCtrl.switchComplex(code,btn.dataset.rec);
          return;
        }
        if(zoom===2&&chosen===j){zoom=1;panX=0;panY=0;$('zoom').setAttribute('aria-pressed','false');show(frame);return}
        zoom=2;panX=0;panY=0;glowSel=true;$('zoom').setAttribute('aria-pressed','true');
        pick(j,false,true);
      };
      if(j>=0)bindLink(btn,j,()=>linked,setLinked);
    });
  }
  $('tour').onclick=()=>{tourStep=(tourStep+1)%tour.length;glowSel=true;pick(tour[tourStep],false,true)};
  $('endTour').onclick=()=>{tourStep=-1;syncTour();$('tour').focus({preventScroll:true})};
  $('left').onclick=()=>{stopAnim();show(frame-1)};$('right').onclick=()=>{stopAnim();show(frame+1)};
  angle.oninput=()=>{stopAnim();show(+angle.value)};
  let drag;
  stage.onpointerdown=e=>{
    suppressPinClick=false;
    const onBtn=e.target&&e.target.closest&&e.target.closest('button');
    if(zoom!==2&&onBtn)return;
    stopAnim();hideTip();
    stage.classList.toggle('nudge-left',false);
    stage.classList.toggle('nudge-right',false);
    drag=zoom===2?{mode:'pan',x:e.clientX,y:e.clientY||0,px:panX,py:panY,moved:false,captured:false,lost:false,pointerId:e.pointerId,btn:onBtn}:{mode:'rot',x:e.clientX,y:e.clientY||0,f:frame,edgeHit:0,moved:false,captured:false,lost:false,pointerId:e.pointerId,btn:null,samples:[{t:nowMs(),f:frame}]};
    if(!onBtn&&zoom===2){stage.setPointerCapture(e.pointerId);if(drag)drag.captured=true}
  };
  stage.onpointermove=e=>{
    if(!drag){
      if(e.pointerType==='touch'||isTouchUI())return;
      if(e.target&&e.target.closest&&e.target.closest('button')){lastHover=null;if(pointerJ>=0){pointerJ=-1;hideTip()}return}
      lastHover={x:e.clientX,y:e.clientY};
      const st=getMaskState(k),f0=frame;
      if(st.meta&&st.frames[f0])applyHoverPoint(e.clientX,e.clientY);
      else withMask(k,f0,()=>viewTicket===ticket&&current===k&&frame===f0,()=>{if(lastHover&&!isTouchUI())applyHoverPoint(lastHover.x,lastHover.y)});
      return;
    }
    const dist=Math.hypot(e.clientX-drag.x,(e.clientY||0)-drag.y);
    if(drag.mode==='pan'){
      if(drag.btn&&!drag.moved&&dist<=4)return;
      if(!drag.moved){if(dist<=4)return;drag.moved=true;pointerJ=-1;hideTip();if(!drag.captured){stage.setPointerCapture(drag.pointerId);drag.captured=true}}
      panX=drag.px+(e.clientX-drag.x)/(stage.clientWidth||1);
      panY=drag.py+(e.clientY-drag.y)/(stage.clientHeight||1);
      updatePanView();
    }else{
      if(!drag.moved){
        if(dist<=4)return;
        drag.moved=true;pointerJ=-1;hideTip();
        if(!drag.captured){stage.setPointerCapture(drag.pointerId);drag.captured=true}
      }
      const rawF=drag.f+(e.clientX-drag.x)*48/(stage.clientWidth||1);
      if(d.mode==='sweep'){
        if(rawF<0&&drag.edgeHit!==-1){drag.edgeHit=-1;nudgeEdge(-1)}
        else if(rawF>47&&drag.edgeHit!==1){drag.edgeHit=1;nudgeEdge(1)}
        else if(rawF>=0&&rawF<=47){drag.edgeHit=0}
      }
      show(Math.round(rawF));pushSample(drag,rawF);
    }
  };
  stage.onpointerleave=()=>{
    lastHover=null;
    if(pointerJ>=0||!glowTip.hidden){pointerJ=-1;hideTip();if(linked>=0)setLinked(-1);else syncGlow(false)}
  };
  const endDrag=(e,lost=false)=>{
    if(!drag)return;
    const d0=drag;drag=null;
    if(!lost&&!d0.moved&&!d0.btn){
      const ex=e&&e.clientX!==undefined?e.clientX:d0.x,ey=e&&e.clientY!==undefined?e.clientY:d0.y;
      selectAtPoint(ex,ey);
      return;
    }
    if(d0.mode==='pan'&&d0.moved){if(d0.btn)suppressPinClick=true;show(frame)}
    else if(d0.mode==='rot'&&d0.moved){const v=calcVel(d0.samples);if(v)startInertia(d.mode,frame,v,show,nudgeEdge,()=>viewTicket===ticket&&current===k,id=>anim=id)}
  };
  stage.onpointerup=e=>endDrag(e,false);
  stage.onlostpointercapture=e=>endDrag(e,true);
  if($('extra')){$('extra').open=details;$('extra').ontoggle=e=>details=e.target.open}
  const f=frame,px=panX,py=panY;pick(chosen,true);panX=px;panY=py;show(f);$('zoom').setAttribute('aria-pressed',String(zoom===2));
  if(keptPanel){$('stageWrap').append(keptPanel);live3dCtrl.setLanguage(lang);syncLiveChrome(true)}
  if(glowSel)syncGlow(true);
  window.onresize=()=>show(frame);
}
function compare(){
  const pair=['sema','reta'];
  const pane=ck=>`<article class="cmpPane" id="cmpPane-${ck}">
    <div class="cmpHead"><div><h2>${nameOf(ck)}</h2><div class="gradeLine">${gradeBadge(ck)}</div></div><a class="under" href="${compoundUrl(ck)}" data-itv-nav="1">${t('Open viewer','Abrir visor')} →</a></div>
    <div class="cmpStage" id="cmpStage-${ck}"><img draggable="false" id="cmpImg-${ck}" width="1200" height="750" alt="${nameOf(ck)} · ${structureType(ck)}"><canvas class="glowCanvas" id="cmpGlow-${ck}" width="600" height="375" aria-hidden="true"></canvas><div class="glowTip" id="cmpTip-${ck}" role="tooltip" hidden></div></div>
    <div class="rotate cmpRotate"><button type="button" id="cmpLeft-${ck}" aria-label="${clean(nameOf(ck)+' · '+t('Previous angle','Ángulo anterior'))}">←</button><input id="cmpAngle-${ck}" type="range" min="0" max="47" aria-label="${clean(nameOf(ck)+' · '+t('Rotate structure','Girar estructura'))}"><button type="button" id="cmpRight-${ck}" aria-label="${clean(nameOf(ck)+' · '+t('Next angle','Ángulo siguiente'))}">→</button><output id="cmpDeg-${ck}"></output></div>
    <small class="cmpPart" id="cmpPart-${ck}" role="status" aria-live="polite" hidden></small>
    ${legendMarkup(ck,false)}
    <p class="credit">${citation(ck)}</p>
  </article>`;
  main.innerHTML=`<section class="wrap block">
    <div class="bar"><div><a href="#library" class="back">← ${t('Library','Biblioteca')}</a><h1>${t('Semaglutide vs retatrutide','Semaglutida frente a retatrutida')}</h1></div></div>
    <p class="lead">${t('Two cryo-EM views, one for each compound. Rotate each model independently to compare receptors, structure sources and approval status.','Dos vistas de crio-ME, una por compuesto. Gira cada modelo por separado para comparar receptores, fuentes estructurales y estado de aprobación.')}</p>
    <div class="cmpGrid">${pair.map(pane).join('')}</div>
    <small class="hint cmpHint">${pointHintText()}</small>
    <div class="tableWrap"><table class="cmpTable">
      <caption>${t('Factual summary','Resumen de datos')}</caption>
      <thead><tr><th scope="col">${t('Attribute','Dato')}</th><th scope="col">${nameOf('sema')}</th><th scope="col">${nameOf('reta')}</th></tr></thead>
      <tbody>
        <tr><th scope="row">${t('Receptors targeted','Receptores')}</th><td>GLP-1</td><td>${t('GLP-1, GIP, glucagon','GLP-1, GIP, glucagón')}</td></tr>
        <tr><th scope="row">${t('Structure source (PDB)','Fuente estructural (PDB)')}</th><td>${external('https://www.rcsb.org/structure/7KI0','PDB 7KI0')} · ${t('cryo-EM, 2.5 Å','crio-ME, 2,5 Å')}</td><td>${['8YW3','8YW4','8YW5'].map(id=>external('https://www.rcsb.org/structure/'+id,'PDB '+id)).join(', ')} · ${t('cryo-EM, three separate complexes','crio-ME, tres complejos distintos')}</td></tr>
        <tr><th scope="row">${t('Approval status','Estado de aprobación')}</th><td>${t('Approved','Aprobada')}</td><td>${t('Investigational (not approved)','En investigación (no aprobada)')}</td></tr>
        <tr><th scope="row">${t('Evidence grade','Nivel de evidencia')}</th><td>${gradeBadge('sema',true)}</td><td>${gradeBadge('reta',true)}</td></tr>
      </tbody>
    </table></div>
    <p class="cmpNote">${t('These structures come from separate models and use different scales. The views do not measure relative potency or rank efficacy.','Estas estructuras proceden de modelos distintos y usan escalas diferentes. Las vistas no miden la potencia relativa ni ordenan la eficacia.')}</p>
  </section>`;
  const cmpTicket=viewTicket;
  for(const ck of pair){
    const d=DB[ck],stage=$('cmpStage-'+ck),img=$('cmpImg-'+ck),angle=$('cmpAngle-'+ck),deg=$('cmpDeg-'+ck),glowC=$('cmpGlow-'+ck),tip=$('cmpTip-'+ck),partEl=$('cmpPart-'+ck),paneEl=$('cmpPane-'+ck);
    let hoverLid='',cmpLg='',lastH=null;
    const stopCmp=()=>{if(typeof cancelAnimationFrame==='function'&&cmpAnims[ck]){cancelAnimationFrame(cmpAnims[ck]);delete cmpAnims[ck]}};
    const hideCmpTip=()=>{if(tip){tip.hidden=true;tip.textContent=''}};
    function renderCmpPart(){
      const lid=cmpSel[ck]||'';
      if(!partEl)return;
      if(!lid){partEl.hidden=true;partEl.innerHTML='';return}
      const lab=d.labels&&d.labels.find(l=>l.id===lid);
      const txt=lab?labelCopy(ck,lab)[0]:lid;
      partEl.hidden=false;
      partEl.innerHTML=`<span>${clean(txt)}</span><a href="${compoundUrl(ck,lid)}" data-itv-nav="1">${t('Open part','Ver parte')} →</a>`;
    }
    function syncCmpGlow(allowFetch=true){
      const key=hoverLid||cmpLg&&'lg:'+cmpLg||cmpSel[ck]||'';
      if(!key){clearGlow(glowC);return}
      const st=getMaskState(ck),f=compareFrames[ck]??defaultFrame(ck);
      if(!st.active&&!allowFetch){clearGlow(glowC);return}
      if(st.meta&&st.frames[f]){
        const gIds=hoverLid?[hoverLid]:cmpLg?legendIdsFor(ck,cmpLg):[cmpSel[ck]];
        renderGlow(glowC,ck,f,st.frames[f],maskIndicesFor(st.meta,gIds),key);
        return;
      }
      if(!allowFetch)return;
      withMask(ck,f,()=>viewTicket===cmpTicket&&(compareFrames[ck]??defaultFrame(ck))===f,()=>{
        if(lastH&&!isTouchUI())applyCmpHover(lastH.x,lastH.y);
        else syncCmpGlow(false);
      });
    }
    function applyCmpHover(clientX,clientY){
      const st=getMaskState(ck),f=compareFrames[ck]??defaultFrame(ck);
      if(!st.meta||!st.frames[f])return;
      const pt=maskPoint(stage,clientX,clientY,1,0,0);
      const lid=pt?labelAtPixel(st.meta,st.frames[f][pt[1]*MW+pt[0]]):'';
      hoverLid=lid;
      if(lid&&tip){const lab=d.labels&&d.labels.find(l=>l.id===lid);positionTip(tip,lab?labelCopy(ck,lab)[0]:lid,pt[2],pt[3])}
      else hideCmpTip();
      syncCmpGlow(false);
    }
    function selectCmpAt(clientX,clientY){
      const f=compareFrames[ck]??defaultFrame(ck);
      withMask(ck,f,()=>viewTicket===cmpTicket&&(compareFrames[ck]??defaultFrame(ck))===f,st=>{
        const pt=maskPoint(stage,clientX,clientY,1,0,0);
        if(!pt)return;
        const lid=labelAtPixel(st.meta,st.frames[f][pt[1]*MW+pt[0]]);
        cmpSel[ck]=lid&&cmpSel[ck]===lid?'':lid;
        hoverLid=lid;hideCmpTip();renderCmpPart();syncCmpGlow(false);
      });
    }
    function showCmp(i){
      const f=Math.min(47,Math.max(0,i));
      compareFrames[ck]=f;
      if(img.dataset.frame!==String(f)){img.src=image(ck,f);img.dataset.frame=String(f)}
      angle.value=f;
      const degrees=d.data&&d.data[f]?d.data[f].angle+'°':'';
      deg.value=degrees;
      if(degrees)angle.setAttribute('aria-valuetext',degrees);
      $('cmpLeft-'+ck).disabled=f===0;
      $('cmpRight-'+ck).disabled=f===47;
      syncCmpGlow(getMaskState(ck).active||Boolean(cmpSel[ck]));
    }
    bindLegend(paneEl,sw=>{cmpLg=sw;syncCmpGlow(Boolean(sw))});
    $('cmpLeft-'+ck).onclick=()=>{stopCmp();showCmp(compareFrames[ck]-1)};
    $('cmpRight-'+ck).onclick=()=>{stopCmp();showCmp(compareFrames[ck]+1)};
    angle.oninput=()=>{stopCmp();showCmp(+angle.value)};
    let drag;
    stage.onpointerdown=e=>{stopCmp();hideCmpTip();drag={x:e.clientX,y:e.clientY||0,f:compareFrames[ck],moved:false,captured:false,pointerId:e.pointerId,samples:[{t:nowMs(),f:compareFrames[ck]}]}};
    stage.onpointermove=e=>{
      if(!drag){
        if(e.pointerType==='touch'||isTouchUI())return;
        lastH={x:e.clientX,y:e.clientY};
        const st=getMaskState(ck),f=compareFrames[ck]??defaultFrame(ck);
        if(st.meta&&st.frames[f])applyCmpHover(e.clientX,e.clientY);
        else withMask(ck,f,()=>viewTicket===cmpTicket&&(compareFrames[ck]??defaultFrame(ck))===f,()=>{if(lastH&&!isTouchUI())applyCmpHover(lastH.x,lastH.y)});
        return;
      }
      if(!drag.moved){
        if(Math.hypot(e.clientX-drag.x,(e.clientY||0)-drag.y)<=4)return;
        drag.moved=true;hoverLid='';hideCmpTip();
        if(!drag.captured){stage.setPointerCapture(drag.pointerId);drag.captured=true}
      }
      const rawF=drag.f+(e.clientX-drag.x)*48/(stage.clientWidth||1);
      showCmp(Math.round(rawF));pushSample(drag,rawF);
    };
    stage.onpointerleave=()=>{lastH=null;if(hoverLid||!tip.hidden){hoverLid='';hideCmpTip();syncCmpGlow(false)}};
    const endCmp=(e,lost=false)=>{
      if(!drag)return;
      const d0=drag;drag=null;
      if(!lost&&!d0.moved){
        const ex=e&&e.clientX!==undefined?e.clientX:d0.x,ey=e&&e.clientY!==undefined?e.clientY:d0.y;
        selectCmpAt(ex,ey);
        return;
      }
      if(d0.moved){const v=calcVel(d0.samples);if(v)startInertia(d.mode,compareFrames[ck],v,showCmp,null,()=>viewTicket===cmpTicket,id=>{if(id)cmpAnims[ck]=id;else delete cmpAnims[ck]})}
    };
    stage.onpointerup=e=>endCmp(e,false);
    stage.onlostpointercapture=e=>endCmp(e,true);
    renderCmpPart();
    showCmp(compareFrames[ck]??defaultFrame(ck));
    if(d.lazy&&(!d.labels||!d.data)){
      ensureScene(ck).then(()=>{
        if($('cmpDeg-'+ck)&&d.data){
          const f=compareFrames[ck]??defaultFrame(ck);
          $('cmpDeg-'+ck).value=d.data[f].angle+'°';
          $('cmpAngle-'+ck).setAttribute('aria-valuetext',d.data[f].angle+'°');
          renderCmpPart();
          preloadFrames(ck);
        }
      }).catch(()=>{});
    }else{preloadFrames(ck)}
  }
}
function syringeSvg(units,f,over=false){
  const u=Math.max(0,Math.min(100,units));
  const x0=24,w=400,fillW=u*4,mx=x0+fillW;
  const ticks=[];
  for(let i=0;i<=100;i++){
    const x=x0+i*4;
    if(i%10===0){
      const odd=i%20!==0;
      ticks.push(`<line x1="${x}" y1="28" x2="${x}" y2="50" stroke="#132e2d" stroke-width="1.5"/><text class="tickLbl${odd?' tickOdd':''}" x="${x}" y="74" text-anchor="middle">${i}</text>`);
    }else if(i%5===0){
      ticks.push(`<line x1="${x}" y1="33" x2="${x}" y2="46" stroke="#344c49" stroke-width="1.1"/>`);
    }else{
      ticks.push(`<line x1="${x}" y1="38" x2="${x}" y2="44" stroke="#627874" stroke-width="0.7"/>`);
    }
  }
  const unitWord=t('units','unidades');
  const hatchId=over?'u100HatchOver':'u100Hatch';
  const hatchColor=over?'#8a6420':'#075e62';
  const strokeColor=over?'#634610':'#053f42';
  const desc=over
    ?t(`U-100 volume scale from 0 to 100 units, capped at 100 because ${f(units)} units exceeds one full draw.`,`Escala de volumen U-100 de 0 a 100 unidades, llena al tope porque ${f(units)} unidades superan una extracción.`)
    :t(`U-100 volume scale from 0 to 100 units, filled to ${f(units)} units (${f(units)} percent of 1 mL).`,`Escala de volumen U-100 de 0 a 100 unidades, llena hasta ${f(units)} unidades (${f(units)} por ciento de 1 mL).`);
  return `<figure class="syringeBox${over?' over':''}">
    <div class="syringeHead"><span>${t('U-100 volume scale (0–100 units = 1 mL)','Escala de volumen U-100 (0–100 unidades = 1 mL)')}</span><b>${f(units)} / 100 ${unitWord}</b></div>
    <svg class="syringeSvg" viewBox="0 0 448 86" width="448" height="86" role="img" aria-label="${clean(desc)}">
      <title>${clean(desc)}</title>
      <defs><pattern id="${hatchId}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${hatchColor}"/><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,.35)" stroke-width="2.5"/></pattern></defs>
      <rect x="${x0}" y="20" width="${w}" height="24" rx="4" fill="#e6ede8" stroke="#132e2d" stroke-width="1.5"/>
      <rect x="${x0}" y="20" width="${fillW.toFixed(2)}" height="24" rx="3" fill="url(#${hatchId})" stroke="${strokeColor}" stroke-width="1"/>
      ${ticks.join('')}
      <line x1="${mx.toFixed(2)}" y1="12" x2="${mx.toFixed(2)}" y2="50" stroke="${over?'#8a6420':'#a04d28'}" stroke-width="2.2"/>
      <polygon points="${(mx-6).toFixed(2)},8 ${(mx+6).toFixed(2)},8 ${mx.toFixed(2)},17" fill="${over?'#8a6420':'#a04d28'}" stroke="#fff" stroke-width="1"/>
    </svg>
  </figure>`;
}
function calculator(){
  const fields=[[t('Labelled mass','Masa indicada'),'mg'],[t('Final solution volume','Volumen final de solución'),'mL'],[t('Amount to convert','Cantidad para convertir'),'mcg']];
  main.innerHTML=`<section class="wrap block"><div class="eyebrow">${t('Toolkit · unit conversion','Herramientas · conversión de unidades')}</div>
  <h1>${t('Dose calculator','Calculadora de dosis')}</h1>
  <p class="lead">${t('Check the arithmetic for values you supply. This tool cannot choose a dose, verify vial contents or confirm that a volume can be measured safely.','Comprueba los cálculos con tus propios datos. Esta herramienta no elige una dosis, verifica el contenido ni determina si el volumen puede medirse de forma segura.')}</p>
  <div class="calculator"><div class="inputs">${fields.map(([s,u],i)=>`<label>${s}<span><input autocomplete="off" inputmode="decimal" id="value${i}" maxlength="19" aria-describedby="format" type="text"><b>${u}</b></span></label>`).join('')}
  <small id="format">${t('Use a decimal point. Leave out thousands separators.','Usa coma decimal. Omite los separadores de miles.')}</small><button id="clear">${t('Clear all','Borrar todo')} ↺</button></div>
  <div class="result"><div class="eyebrow">${t('Volume equivalent','Volumen equivalente')}</div><div id="answer" role="status" aria-live="polite" aria-atomic="true"></div><div id="syringe"></div></div>
  </div><div class="proof"><div class="eyebrow">${t('Check the units','Verifica las unidades')}</div><div>${t('Mass in mg × 1,000 ÷ final mL gives mcg/mL. Divide the amount in mcg by that concentration to get mL. On the U-100 scale only, 1 mL equals 100 markings of one unit. Scale units measure volume here. They do not specify the mass of a drug.','La masa en mg × 1000 ÷ el volumen final en mL da mcg/mL. Divide la cantidad en mcg por la concentración para obtener mL. Solo en la escala U-100, 1 mL equivale a 100 unidades. Estas unidades expresan volumen y no indican la masa del fármaco.')}
  <p>${external('https://www.fda.gov/drugs/human-drug-compounding/fda-alerts-health-care-providers-compounders-and-patients-dosing-errors-associated-compounded',t('FDA alert on conversion errors','Alerta de la FDA sobre errores de conversión'))}</p></div></div></section>`;
  const inputs=fields.map((_,i)=>$('value'+i));
  function update(){
    const out=$('answer'),syr=$('syringe'),values=inputs.map(input=>input.value);
    const wrong=values.some(v=>v.includes(lang==='es'?'.':','));
    const r=wrong?{state:'invalid'}:calculate(values);
    const msg={
      blank:t('Enter all three values to see a result.','Introduce los tres valores para ver el resultado.'),
      invalid:t('Use positive numbers with up to nine decimal places. Check the decimal separator.','Usa números positivos con hasta nueve decimales. Revisa la coma decimal.'),
      mass:t('The amount exceeds the total labelled mass. Check mg and mcg.','La cantidad supera la masa total indicada. Revisa mg y mcg.'),
      range:t('The calculated volume exceeds 1 mL, outside this display’s 0–100 unit range. Check the inputs and units.','El volumen supera 1 mL y queda fuera del intervalo mostrado de 0 a 100 unidades. Revisa los datos y las unidades.')
    };
    if(r.state!=='ok'&&r.state!=='range'){out.textContent=msg[r.state];syr.innerHTML='';return}
    const f=n=>numberText(n,lang);
    const over=r.state==='range'||r.units>100;
    const warnHtml=over?`<div class="warn-inline" id="calcWarn" role="alert">${t(`This dose needs ${f(r.units)} units — more than a U-100 syringe (100 units / 1 mL) can hold in a single draw. Lower the dose, use a more concentrated reconstitution, or split it across draws.`,`Esta dosis necesita ${f(r.units)} unidades — más de lo que una jeringa U-100 (100 unidades / 1 mL) admite en una sola extracción. Baja la dosis, usa una reconstitución más concentrada o divídela en varias extracciones.`)}</div>`:'';
    out.innerHTML=`<strong>≈ ${f(r.vol)} mL</strong><dl><dt>${t('Concentration','Concentración')}</dt><dd>${f(r.conc)} mcg/mL</dd><dt>${t('U-100 equivalent','Equivalente U-100')}</dt><dd>${f(r.units)} ${t('units','unidades')}</dd><dt>${t('Mass per scale unit','Masa por unidad')}</dt><dd>${f(r.per)} mcg</dd></dl>
    ${warnHtml}<small>${t('Calculated values are approximate. A scale may lack the precision shown.','Valores aproximados. La escala podría no tener la precisión mostrada.')}</small>`;
    syr.innerHTML=syringeSvg(r.units,f,over);
  }
  inputs.forEach(i=>i.oninput=update);
  $('clear').onclick=()=>{inputs.forEach(i=>i.value='');update();inputs[0].focus()};
  update();
}


let previousMount='',previousRoute='';
function clearMount(id){
  if(!id)return;
  if(id==='home-hero-mount'){
    for(const h of ['home-hero-mount','home-lib-mount','home-vignette-mount']){const el=$(h);if(el&&el.innerHTML)el.innerHTML='';}
    return;
  }
  const el=$(id);
  if(el&&el.innerHTML)el.innerHTML='';
}
function mount(viewId,opts={}){
  const nextLang=opts.lang==='es'?'es':'en';
  const same=Boolean(opts.same);
  const langChanged=nextLang!==lang;
  lang=nextLang;
  activeViewId=viewId;
  const cKey=KEY_BY_VIEW[viewId]||'';
  let route='none',mountId='';
  if(viewId==='home'){route='home';mountId=$('home-hero-mount')?'home-hero-mount':'home-mount';}
  else if(viewId==='timeline'){route=opts.compound?'timeline':'research';mountId='timeline-mount';}
  else if(viewId==='compare'){route='compare';mountId='compare-mount';}
  else if(viewId==='grades'){route='grades';mountId='grades-mount';}
  else if(viewId==='calculator'){route='calculator';mountId='calculator-mount';}
  else if(cKey){route='view';mountId='viewer-'+cKey;}

  // Save calculator field values across language toggles
  const savedCalc=same&&route==='calculator'&&previousRoute==='calculator'
    ?[0,1,2].map(i=>{const el=$('value'+i);return el?el.value:'';})
    :null;

  const k=cKey||(opts.compound&&ids.includes(opts.compound)?opts.compound:current);
  const switching=previousRoute!==route||previousMount!==mountId||current!==k;
  if(!(same&&route==='view'&&live3dCtrl&&live3dCompound===k)){
    disposeLive3D();
    if(switching)live3dComplex='8YW3';
  }
  if(previousMount&&previousMount!==mountId)clearMount(previousMount);
  if(!mountId){
    previousMount='';previousRoute='';window.onresize=null;stopAnim();viewTicket++;
    return;
  }
  main=$(mountId);
  if(!main)return;
  if(switching){
    chosen=0;frame=defaultFrame(k);details=false;zoom=1;panX=0;panY=0;tourStep=-1;cuOpen=false;glowSel=false;
    if(route!=='compare'){delete cmpSel.sema;delete cmpSel.reta;}
  }
  current=k;
  const sNum=Number(opts.step);
  step=Math.min(DB[k].events.length-1,Math.max(0,Number.isInteger(sNum)&&opts.step!==undefined&&opts.step!==''?sNum:0));
  window.onresize=null;stopAnim();viewTicket++;

  if(route==='calculator')calculator();
  else if(route==='compare')compare();
  else if(route==='grades')gradesPage();
  else if(route==='research')archive(opts.filter||'all');
  else if(route==='timeline')timeline();
  else if(route==='view')view(opts.part||'',same);
  else home();

  if(savedCalc){
    savedCalc.forEach((v,i)=>{
      const el=$('value'+i);
      if(el)el.value=langChanged?v.replace(/[.,]/g,c=>c==='.'?',':'.'):v;
    });
    if($('value0')&&$('value0').oninput)$('value0').oninput();
  }
  previousMount=mountId;
  previousRoute=route;
}
function configure(cfg={}){
  if(typeof cfg.onNavigate==='function')onRouteNav=cfg.onNavigate;
  if(typeof cfg.onPartChange==='function')onPartSync=cfg.onPartChange;
}
root.ITVApp={
  configure,
  mount,
  disposeLive3D,
  syringeSvg,
  compoundUrl,
  timelineUrl,
  researchUrl,
  SLUGS,
  VIEW_IDS,
  KEY_BY_VIEW,
  getCompoundKeys:()=>ids.slice(),
  hasCompound:k=>ids.includes(k),
  setLibGrade:g=>{libGrade=g||'all';},
  getLang:()=>lang
};
})(typeof window!=='undefined'?window:globalThis);
