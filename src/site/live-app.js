var views=[].slice.call(document.querySelectorAll('.view'));
var navMap={home:'home',science:'science',bpc157:'science',ghkcu:'science',sema:'science',reta:'science',ipa:'science',tb5:'science',cjc:'science',epi:'science',nad:'science',timeline:'timeline',compare:'science',grades:'science',calculator:'toolkit',toolkit:'toolkit',tracker:'tracker',about:'about',method:'method',corrections:'method',legal:'about'};
var byView={},bySlug={};
ROUTES.forEach(function(r){byView[r.view]=r;bySlug[r.slug]=r;});
var CURRENT=byView.home;
var ROUTE_STATE={part:'',compound:'',step:'',filter:''};
var LANG=(function(){
  var m=location.search.match(/[?&]lang=(en|es)/);
  if(m)return m[1];
  try{return localStorage.getItem('itv_lang')==='es'?'es':'en';}catch(e){return 'en';}
})();

function routeFor(id){return byView[id]||byView.home;}
function parseParams(search){
  var q=new URLSearchParams(search||'');
  return {
    lang:q.get('lang')==='es'?'es':(q.get('lang')==='en'?'en':''),
    part:q.get('part')||'',
    compound:q.get('compound')||'',
    step:q.get('step')||'',
    filter:q.get('filter')||''
  };
}
function urlFor(r,lang,extra){
  var q=new URLSearchParams();
  if(lang==='es')q.set('lang','es');
  if(extra){
    if(r.view==='timeline'){
      if(extra.compound){q.set('compound',extra.compound);if(extra.step!==undefined&&extra.step!=='')q.set('step',String(extra.step));}
      else if(extra.filter&&extra.filter!=='all'){q.set('filter',extra.filter);}
    }else if(window.ITVApp&&window.ITVApp.KEY_BY_VIEW[r.view]&&extra.part){
      q.set('part',extra.part);
    }
  }
  var qs=q.toString();
  return r.slug+(qs?'?'+qs:'');
}
function absFor(r,lang){return ORIGIN+r.slug+(lang==='es'?'?lang=es':'');}

/* Resolve legacy hash URLs (including newsletter #tracker/#method and redesign #view/<k>/<lid>). */
function parseLegacyHash(rawHash){
  var h=(rawHash||'').replace(/^#/,'');
  if(!h)return null;
  if(h==='library')return {route:byView.home,extra:{},scroll:'library'};
  if(h==='grades')return {route:byView.grades,extra:{}};
  if(h==='calculator')return {route:byView.calculator,extra:{}};
  if(h==='home')return {route:byView.home,extra:{}};
  if(byView[h])return {route:byView[h],extra:{}};
  var segs=h.split('/');
  var cmd=segs[0],id=segs[1]||'',arg=segs[2]||'';
  if(cmd==='compare')return {route:byView.compare,extra:{}};
  if(cmd==='research')return {route:byView.timeline,extra:{filter:id&&id!=='all'?id:''}};
  if(cmd==='timeline'&&window.ITVApp&&window.ITVApp.hasCompound(id)){
    return {route:byView.timeline,extra:{compound:id,step:arg||'0'}};
  }
  if(cmd==='view'&&window.ITVApp&&window.ITVApp.hasCompound(id)){
    var vid=window.ITVApp.VIEW_IDS[id];
    var part='';
    if(arg){try{part=decodeURIComponent(arg);}catch(e){part=arg;}}
    return {route:routeFor(vid),extra:{part:part}};
  }
  return null;
}

function currentTarget(){
  var p=location.protocol==='file:'?'/':(location.pathname.replace(/\/+$/,'')||'/');
  var qp=parseParams(location.search);
  var leg=parseLegacyHash(location.hash);
  if(leg&&(p==='/'||leg.route.slug===p||location.hash.indexOf('#view/')===0||location.hash.indexOf('#timeline/')===0||location.hash.indexOf('#research/')===0||location.hash.indexOf('#compare')===0)){
    return leg;
  }
  if(bySlug[p]){
    return {route:bySlug[p],extra:{part:qp.part,compound:qp.compound,step:qp.step,filter:qp.filter}};
  }
  return {route:byView.home,extra:{}};
}

function setMeta(sel,attr,val){var el=document.querySelector(sel);if(el)el.setAttribute(attr,val);}
function applyRouteMeta(r,lang){
  var copy=r[lang]||r.en;
  document.title=copy.title;
  setMeta('meta[name="description"]','content',copy.desc);
  setMeta('meta[property="og:title"]','content',copy.title);
  setMeta('meta[property="og:description"]','content',copy.desc);
  setMeta('meta[property="og:url"]','content',absFor(r,lang));
  setMeta('meta[property="og:locale"]','content',lang==='es'?'es_ES':'en_US');
  setMeta('meta[property="og:locale:alternate"]','content',lang==='es'?'en_US':'es_ES');
  setMeta('link[rel="canonical"]','href',absFor(r,lang));
  setMeta('link[hreflang="en"]','href',absFor(r,'en'));
  setMeta('link[hreflang="es"]','href',absFor(r,'es'));
  setMeta('link[hreflang="x-default"]','href',absFor(r,'en'));
}

function keepHash(r,leg){
  if(leg&&leg.scroll==='library')return '#library';
  if(leg)return '';
  var h=location.hash||'';
  if(h==='#library'&&r.view==='home')return '#library';
  return /^#r-/.test(h)?h:'';
}

function writeUrl(r,lang,extra,mode,hashStr){
  if(location.protocol==='file:')return;
  try{
    var st={view:r.view,lang:lang,extra:extra||{}};
    var url=urlFor(r,lang,extra)+(hashStr||'');
    if(mode==='replace')history.replaceState(st,'',url);
    else history.pushState(st,'',url);
  }catch(e){}
}

function setView(id){
  if(!document.getElementById('view-'+id))id='home';
  views.forEach(function(v){v.classList.toggle('on',v.id==='view-'+id);});
  var navId=navMap[id];
  document.querySelectorAll('.navlinks a').forEach(function(a){
    var on=a.getAttribute('data-nav')===navId;
    a.classList.toggle('here',on);
    if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  return id;
}

function renderRoute(r,extra,opts){
  opts=opts||{};
  CURRENT=r;
  ROUTE_STATE={part:(extra&&extra.part)||'',compound:(extra&&extra.compound)||'',step:(extra&&extra.step)||'',filter:(extra&&extra.filter)||''};
  setView(r.view);
  if(window.ITVApp){
    window.ITVApp.mount(r.view,{
      lang:LANG,
      same:Boolean(opts.same),
      part:ROUTE_STATE.part,
      compound:ROUTE_STATE.compound,
      step:ROUTE_STATE.step,
      filter:ROUTE_STATE.filter
    });
  }
  applyRouteMeta(r,LANG);
  if(!opts.same){
    if(opts.scroll==='library'){
      var lib=document.getElementById('library');
      if(lib&&lib.scrollIntoView)lib.scrollIntoView();
    }else if(/^#r-/.test(location.hash||'')){
      var ref=document.getElementById(location.hash.slice(1));
      if(ref&&ref.scrollIntoView)ref.scrollIntoView();
    }else{
      window.scrollTo(0,0);
    }
  }
}

function navigateToUrl(href,mode){
  var u;
  try{u=new URL(href,location.origin);}catch(e){return;}
  if(u.origin!==location.origin)return;
  var path=u.pathname.replace(/\/+$/,'')||'/';
  if(path==='/es')path='/';
  if(path==='/compare/semaglutide-retatrutide')path='/compare';
  var leg=parseLegacyHash(u.hash);
  var r=leg?leg.route:(bySlug[path]||byView.home);
  var qp=parseParams(u.search);
  var extra=leg?leg.extra:{part:qp.part,compound:qp.compound,step:qp.step,filter:qp.filter};
  var scroll=leg&&leg.scroll?leg.scroll:(u.hash==='#library'&&r.view==='home'?'library':'');
  renderRoute(r,extra,{scroll:scroll});
  writeUrl(r,LANG,extra,mode||'push',scroll==='library'?'#library':'');
  closeMenu();
}

function showView(id){
  var r=routeFor(id);
  var same=CURRENT&&CURRENT.view===r.view&&!ROUTE_STATE.part&&!ROUTE_STATE.compound&&!ROUTE_STATE.filter;
  renderRoute(r,{});
  writeUrl(r,LANG,{},same?'replace':'push','');
}

function syncRouteLang(lang){
  if(lang===LANG)return;
  LANG=lang;
  applyRouteMeta(CURRENT,lang);
  writeUrl(CURRENT,lang,ROUTE_STATE,'replace',location.hash==='#library'?'#library':'');
}

if(window.ITVApp){
  window.ITVApp.configure({
    onNavigate:function(url){navigateToUrl(url,'push');},
    onPartChange:function(k,lid){
      if(window.ITVApp.KEY_BY_VIEW[CURRENT.view]!==k)return;
      ROUTE_STATE.part=lid||'';
      writeUrl(CURRENT,LANG,ROUTE_STATE,'replace','');
    }
  });
}

document.body.addEventListener('click',function(e){
  if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  var itv=e.target.closest('[data-itv-nav]');
  if(itv){
    e.preventDefault();
    navigateToUrl(itv.getAttribute('href'),'push');
    return;
  }
  var t=e.target.closest('[data-view]');
  if(t){
    e.preventDefault();
    showView(t.getAttribute('data-view'));
    closeMenu();
  }
});

window.addEventListener('popstate',function(){
  var tgt=currentTarget();
  var l=(location.search.match(/[?&]lang=(en|es)/)||[])[1];
  if(l&&l!==LANG){LANG=l;applyLang(l,true);}
  renderRoute(tgt.route,tgt.extra,{scroll:tgt.scroll||''});
  closeMenu();
});

window.addEventListener('hashchange',function(){
  var leg=parseLegacyHash(location.hash);
  if(!leg)return;
  renderRoute(leg.route,leg.extra,{scroll:leg.scroll||''});
  writeUrl(leg.route,LANG,leg.extra,'replace',leg.scroll==='library'?'#library':'');
});

/* ---- mobile nav menu (collapses below 760px) ---- */
var navToggle=document.getElementById('navToggle'),navLinks=document.getElementById('navlinks');
function closeMenu(){
  if(navLinks)navLinks.classList.remove('open');
  if(navToggle){
    navToggle.setAttribute('aria-expanded','false');
    navToggle.setAttribute('aria-label',L(DYN.menu.open));
  }
}
if(navToggle&&navLinks){
  navToggle.addEventListener('click',function(){
    var open=navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded',open?'true':'false');
    navToggle.setAttribute('aria-label',open?L(DYN.menu.close):L(DYN.menu.open));
  });
  document.addEventListener('click',function(e){
    if(navLinks.classList.contains('open')&&!e.target.closest('.site-header'))closeMenu();
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&navLinks.classList.contains('open')){closeMenu();navToggle.focus();}
  });
  window.addEventListener('resize',function(){
    if(window.innerWidth>760&&navLinks.classList.contains('open'))closeMenu();
  });
}

/* ---- i18n engine (static ES dict lazy-loaded from assets/es.json) ---- */
var I18N={lang:'en',nodes:null};
var ES={},esPromise=null;
function L(o){return (o&&o[I18N.lang])||(o&&o.en)||'';}
/*DYN_BLOCK*/
function ensureES(){
  if(Object.keys(ES).length)return Promise.resolve(ES);
  if(esPromise)return esPromise;
  if(location.protocol==='file:')return Promise.resolve(ES);
  esPromise=fetch('assets/es.json').then(function(r){
    if(!r.ok)throw new Error('es.json '+r.status);
    return r.json();
  }).then(function(d){ES=d||{};return ES;}).catch(function(){esPromise=null;return ES;});
  return esPromise;
}
var SKIP='.app-mount,.viewer-mount,.reflist,.sub-msg,#langBtn,#revealBtn,#chromoText,#o-units,#o-vol,#o-conc,#o-perunit,#err,#warn,#kit-syringe,#coa-verdict,#coa-count,#coa-pct,#flag-verdict,#flag-count,#flag-risk,#tracker-lanes,#tracker-reviewed';
function buildNodes(){
  var arr=[],wk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),n;
  while(n=wk.nextNode()){
    var p=n.parentNode;if(!p)continue;
    if(p.nodeName==='SCRIPT'||p.nodeName==='STYLE')continue;
    if(!n.nodeValue||!n.nodeValue.trim())continue;
    if(p.closest&&p.closest(SKIP))continue;
    arr.push({node:n,orig:n.nodeValue});
  }
  return arr;
}
function buildAria(){
  return [].map.call(document.querySelectorAll('[aria-label]'),function(el){
    if(el.closest&&el.closest('.app-mount,.viewer-mount'))return null;
    return {el:el,orig:el.getAttribute('aria-label')};
  }).filter(Boolean);
}
function applyAria(lang){
  if(!I18N.aria)I18N.aria=buildAria();
  I18N.aria.forEach(function(it){
    if(it.el.id==='navToggle'){
      var open=it.el.getAttribute('aria-expanded')==='true';
      it.el.setAttribute('aria-label',open?L(DYN.menu.close):L(DYN.menu.open));
      return;
    }
    var tr=lang==='es'&&ES[it.orig];
    it.el.setAttribute('aria-label',tr||it.orig);
  });
}
function paintStaticLang(lang){
  if(!I18N.nodes)I18N.nodes=buildNodes();
  I18N.nodes.forEach(function(it){
    if(lang==='es'){
      var t=it.orig.trim(),tr=ES[t];
      if(tr){var lead=it.orig.match(/^\s*/)[0],trail=it.orig.match(/\s*$/)[0];it.node.nodeValue=lead+tr+trail;}
      else it.node.nodeValue=it.orig;
    }else it.node.nodeValue=it.orig;
  });
  var sk=document.getElementById('skip');
  if(sk)sk.textContent=lang==='es'?'Saltar al contenido':'Skip to content';
  applyAria(lang);
}
function applyLang(lang,skipMount){
  I18N.lang=lang;
  document.documentElement.setAttribute('lang',lang);
  paintStaticLang(lang);
  if(lang==='es'&&!Object.keys(ES).length){
    ensureES().then(function(){if(I18N.lang==='es')paintStaticLang('es');});
  }
  refreshDynamic();
  syncRouteLang(lang);
  if(!skipMount&&window.ITVApp){
    window.ITVApp.mount(CURRENT.view,{
      lang:lang,
      same:true,
      part:ROUTE_STATE.part,
      compound:ROUTE_STATE.compound,
      step:ROUTE_STATE.step,
      filter:ROUTE_STATE.filter
    });
  }
  try{localStorage.setItem('itv_lang',lang);}catch(e){}
}

/* ---- data-driven regulatory tracker (see tracker.json) ---- */
var TRACKER=null;
function renderTracker(){
  var host=document.getElementById('tracker-lanes');if(!host)return;
  var lang=I18N.lang,pick=function(o){return (o&&o[lang])||(o&&o.en)||'';};
  if(!TRACKER){host.innerHTML='<p class="lead-muted">Loading tracker…</p>';return;}
  var h='';
  (TRACKER.lanes||[]).forEach(function(lane){
    h+='<div class="lane"><h3>'+pick(lane.title)+'</h3>';
    (lane.entries||[]).forEach(function(e){
      h+='<div class="entry"><div class="top"><span class="title">'+pick(e.title)+'</span>'
        +'<span class="pill '+(e.status||'')+'">'+pick(e.statusLabel)+'</span></div>'
        +'<p>'+pick(e.body)+'</p>'
        +'<div class="means">'+pick(e.means)+'</div>'
        +'<div class="meta">'+pick(e.meta)+'</div></div>';
    });
    h+='</div>';
  });
  host.innerHTML=h;
  var stamp=document.getElementById('tracker-reviewed');
  if(stamp){
    var label=lang==='es'?'Última revisión: ':'Last reviewed: ';
    stamp.textContent=label+pick(TRACKER.lastReviewed);
  }
}
function useInlineTracker(){
  var inline=document.getElementById('tracker-data');
  if(!inline)return false;
  try{TRACKER=JSON.parse(inline.textContent);renderTracker();return true;}catch(e){return false;}
}
function loadTracker(){
  if(location.protocol==='file:'){if(useInlineTracker())return;}
  fetch('tracker.json',{cache:'no-store'})
    .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
    .then(function(d){TRACKER=d;renderTracker();})
    .catch(function(){
      if(useInlineTracker())return;
      var host=document.getElementById('tracker-lanes');
      if(host)host.innerHTML='<p class="lead-muted">Tracker data couldn\'t load right now. Please refresh the page.</p>';
    });
}
function refreshDynamic(){
  var lb=document.getElementById('langBtn');if(lb)lb.innerHTML=I18N.lang==='es'?'EN · <b>ES</b>':'<b>EN</b> · ES';
  var pl=document.getElementById('chromoPlate'),rb=document.getElementById('revealBtn'),ct=document.getElementById('chromoText');
  if(rb)rb.textContent=(pl&&pl.classList.contains('revealed'))?L(DYN.revealed):L(DYN.revealBtn);
  if(ct){
    var activePk=pl&&pl.querySelector('.pk-grp.active');
    if(pl&&pl.classList.contains('revealed')){
      if(activePk&&activePk.classList.contains('pk-imp')){
        var pkData=DYN.peaks[activePk.getAttribute('data-peak')];
        ct.innerHTML=pkData?('<b>'+L(pkData.title)+'.</b> '+L(pkData.note)):L(DYN.chromoReveal);
      }else ct.innerHTML=L(DYN.chromoReveal);
    }else if(activePk&&activePk.getAttribute('data-peak')==='declared'&&activePk._itvTouched){
      ct.innerHTML='<b>'+L(DYN.peaks.declared.title)+'.</b> '+L(DYN.peaks.declared.note);
    }else{
      ct.innerHTML=L(DYN.chromoDefault);
    }
  }
  if(typeof calc==='function')calc();
  if(typeof coaUpdate==='function')coaUpdate();
  if(typeof fUpdate==='function')fUpdate();
  renderTracker();
}
document.addEventListener('click',function(e){
  var b=e.target.closest('#langBtn');
  if(b){e.preventDefault();applyLang(I18N.lang==='es'?'en':'es');}
});

/* ---- newsletter subscribe (posts to /api/subscribe; worker/ untouched) ---- */
[].forEach.call(document.querySelectorAll('.sub-form'),function(f){
  var btn=f.querySelector('.sub-btn'),msg=f.parentElement&&f.parentElement.querySelector('.sub-msg'),input=f.querySelector('input[type=email]');
  if(!btn||!msg||!input)return;
  function say(kind,key){msg.className='msg sub-msg on '+kind;msg.textContent=L(DYN.sub[key]);}
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var email=(input.value||'').trim();
    if(!email||email.indexOf('@')<1){say('bad','invalid');input.focus();return;}
    btn.disabled=true;say('ok','sending');
    fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        email:email,
        company:f.company.value,
        language:(document.documentElement.lang||'en').slice(0,2)
      })})
      .then(function(r){return r.json().catch(function(){return {ok:r.ok};});})
      .then(function(d){
        if(d&&d.ok){say('ok','done');f.reset();}
        else{say('bad','failed');btn.disabled=false;}
      })
      .catch(function(){say('bad','failed');btn.disabled=false;});
  });
});

/* ---- interactive chromatogram (original JS + keyboard/ARIA support) ---- */
var chromoPlate=document.getElementById('chromoPlate');
if(chromoPlate){
  var chromoOut=document.getElementById('chromoText');
  var chromoBtn=document.getElementById('revealBtn');
  [].forEach.call(chromoPlate.querySelectorAll('.pk-grp'),function(g){
    var hit=g.querySelector('.pk-hit'),dot=g.querySelector('.pk-dot');
    function sel(){
      [].forEach.call(chromoPlate.querySelectorAll('.pk-grp'),function(x){
        x.classList.remove('active');
        x.setAttribute('aria-pressed','false');
      });
      g.classList.add('active');
      g.setAttribute('aria-pressed','true');
      g._itvTouched=true;
      var pk=DYN.peaks[g.getAttribute('data-peak')];
      if(pk&&chromoOut)chromoOut.innerHTML='<b>'+L(pk.title)+'.</b> '+L(pk.note);
      if(g.classList.contains('pk-imp')){
        chromoPlate.classList.add('revealed');
        if(chromoBtn){chromoBtn.setAttribute('disabled','');chromoBtn.textContent=L(DYN.revealed);}
      }
    }
    if(hit)hit.addEventListener('click',sel);
    if(dot)dot.addEventListener('click',sel);
    g.addEventListener('keydown',function(e){
      if(e.key==='Enter'||e.key===' '){e.preventDefault();sel();}
    });
  });
  if(chromoBtn){
    chromoBtn.addEventListener('click',function(){
      chromoPlate.classList.add('revealed');
      chromoBtn.setAttribute('disabled','');
      chromoBtn.textContent=L(DYN.revealed);
      if(chromoOut)chromoOut.innerHTML=L(DYN.chromoReveal);
    });
  }
  var chromoSvg=chromoPlate.querySelector('.chromo-svg');
  if(chromoSvg){
    var caps=[].slice.call(chromoSvg.querySelectorAll('text.cap'));
    var fitCaps=function(){
      var w=chromoSvg.getBoundingClientRect().width;
      if(!w)return;
      var inv=(1000/w).toFixed(4);
      caps.forEach(function(t){
        var x=t.getAttribute('x');
        t.setAttribute('transform','translate('+x+' 0) scale('+inv+' 1) translate(-'+x+' 0)');
      });
    };
    fitCaps();
    if(typeof ResizeObserver==='function')new ResizeObserver(fitCaps).observe(chromoPlate);
    window.addEventListener('resize',fitCaps);
  }
}

/* ---- toolkit tabs ---- */
var ktabs=[].slice.call(document.querySelectorAll('.tab[data-kit]'));
ktabs.forEach(function(tab){
  tab.addEventListener('click',function(){
    ktabs.forEach(function(t){t.setAttribute('aria-selected',t===tab?'true':'false');});
    var key=tab.getAttribute('data-kit');
    document.querySelectorAll('#view-toolkit .panel').forEach(function(p){p.classList.toggle('on',p.id==='kit-'+key);});
  });
});

/* ---- toolkit dose calculator (preserves live behavior + redesign U-100 SVG scale) ---- */
var mg=document.getElementById('mg'),ml=document.getElementById('ml'),dose=document.getElementById('dose');
var oU=document.getElementById('o-units'),oV=document.getElementById('o-vol'),oC=document.getElementById('o-conc'),oP=document.getElementById('o-perunit'),kitSyr=document.getElementById('kit-syringe'),err=document.getElementById('err'),warn=document.getElementById('warn');
function fmt(n,d){return Number(n).toLocaleString('en-US',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function calc(){
  if(!mg||!ml||!dose)return;
  var m=parseFloat(mg.value),w=parseFloat(ml.value),ds=parseFloat(dose.value);
  if(!(m>0)||!(w>0)||!(ds>0)){
    err.style.display='block';err.textContent=L(DYN.err);warn.style.display='none';
    if(kitSyr)kitSyr.innerHTML='';
    return;
  }
  err.style.display='none';
  var concMcg=(m*1000)/w,perUnit=concMcg/100,units=ds/perUnit,vol=ds/concMcg;
  oC.textContent=fmt(concMcg);oP.textContent=fmt(perUnit,perUnit<10?1:0);
  oU.textContent=fmt(units,units<10?1:0);oV.textContent=vol.toFixed(2);
  if(kitSyr&&window.ITVApp&&window.ITVApp.syringeSvg){
    kitSyr.innerHTML=window.ITVApp.syringeSvg(units,function(n){return fmt(n,n<10?1:0);},units>100);
  }
  if(units>100){
    warn.style.display='block';
    warn.textContent=L(DYN.warn)(fmt(units,units<10?1:0));
  }else{warn.style.display='none';}
}
if(mg&&ml&&dose){
  [mg,ml,dose].forEach(function(el){el.addEventListener('input',calc);});
  document.querySelectorAll('.presets').forEach(function(p){
    var tgt=document.getElementById(p.getAttribute('data-target'));
    p.querySelectorAll('.chip').forEach(function(c){
      c.addEventListener('click',function(){tgt.value=c.textContent;calc();});
    });
  });
}

/* ---- COA checklist ---- */
var coaBoxes=[].slice.call(document.querySelectorAll('.grp.coa input[type=checkbox]'));
var coaTotal=coaBoxes.reduce(function(s,b){return s+(+b.dataset.w);},0);
var coaFill=document.getElementById('coa-fill'),coaV=document.getElementById('coa-verdict'),coaCount=document.getElementById('coa-count'),coaPct=document.getElementById('coa-pct');
function coaUpdate(){
  if(!coaFill||!coaTotal)return;
  var got=coaBoxes.reduce(function(s,b){return s+(b.checked?+b.dataset.w:0);},0);
  var n=coaBoxes.filter(function(b){return b.checked;}).length;
  var pct=Math.round(got/coaTotal*100);
  coaFill.style.width=pct+'%';
  coaCount.textContent=I18N.lang==='es'?(n+' de '+coaBoxes.length+' comprobaciones'):(n+' of '+coaBoxes.length+' checks');
  coaPct.textContent=pct+'%';
  var v,col;
  if(pct>=85){v=L(DYN.coa.solid);col='var(--green)';}
  else if(pct>=60){v=L(DYN.coa.incomplete);col='var(--ochre)';}
  else if(pct>0){v=L(DYN.coa.weak);col='var(--rust)';}
  else{v='—';col='var(--green)';}
  coaV.textContent=v;coaV.style.color=col;coaFill.style.background=col;
}
coaBoxes.forEach(function(b){b.addEventListener('change',coaUpdate);});

/* ---- red-flag scorecard ---- */
var fBoxes=[].slice.call(document.querySelectorAll('.grp.flags input[type=checkbox]'));
var fTotal=fBoxes.reduce(function(s,b){return s+(+b.dataset.w);},0);
var fFill=document.getElementById('flag-fill'),fV=document.getElementById('flag-verdict'),fCount=document.getElementById('flag-count'),fRisk=document.getElementById('flag-risk');
function fUpdate(){
  if(!fFill||!fTotal)return;
  var got=fBoxes.reduce(function(s,b){return s+(b.checked?+b.dataset.w:0);},0);
  var n=fBoxes.filter(function(b){return b.checked;}).length;
  var pct=Math.round(got/fTotal*100);
  fFill.style.width=Math.max(4,pct)+'%';
  fCount.textContent=I18N.lang==='es'?(n+(n===1?' señal':' señales')):(n+(n===1?' flag raised':' flags raised'));
  var v,r,col;
  if(pct===0){v=L(DYN.flag.clear);r=L(DYN.risk.low);col='var(--green)';}
  else if(pct<30){v=L(DYN.flag.caution);r=L(DYN.risk.some);col='var(--ochre)';}
  else if(pct<60){v=L(DYN.flag.high);r=L(DYN.risk.high);col='var(--rust)';}
  else{v=L(DYN.flag.walk);r=L(DYN.risk.severe);col='var(--rust)';}
  fV.textContent=v;fRisk.textContent=r;fV.style.color=col;fFill.style.background=col;
}
fBoxes.forEach(function(b){b.addEventListener('change',fUpdate);});

/* ---- boot ---- */
(function(){
  if(location.protocol==='file:'){
    [].forEach.call(document.querySelectorAll('[data-view]'),function(a){
      if(a.getAttribute('href'))a.setAttribute('href','#'+a.getAttribute('data-view'));
    });
  }
  var start=currentTarget();
  var leg=parseLegacyHash(location.hash);
  renderRoute(start.route,start.extra,{scroll:start.scroll||''});
  writeUrl(start.route,LANG,start.extra,'replace',keepHash(start.route,leg));
  applyLang(LANG,true);
  loadTracker();
})();
