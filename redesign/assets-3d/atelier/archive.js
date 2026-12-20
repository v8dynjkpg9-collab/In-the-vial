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
  const rows=studies.map(e=>`<a class="study" href="#timeline/${e.scene}/${e.index}">
    <time>${e.year}</time><div><b>${nameOf(e.scene)}</b><span>${e['headline_'+lang]}</span></div>
    <small>${types[e.type]}</small><span aria-hidden="true">↗</span></a>`).join('');
  main.innerHTML=`<section class="wrap block">
    <div class="eyebrow"><i></i>${studies[0].year} – ${studies.at(-1).year} · ${studies.length} ${t('publications','publicaciones')}</div>
    <h1>${t('Research timeline','Cronología de estudios')}</h1>
    <div class="bar"><p class="lead">${t('Follow one compound or compare the types of evidence behind different claims.','Sigue un compuesto o compara los tipos de evidencia que respaldan distintas afirmaciones.')}</p>
    <label class="choose">${t('Jump to a compound','Ir a un compuesto')}
    <select id="jump"><option value="">${t('Choose…','Elegir…')}</option>${ids.map(k=>`<option value="${k}">${nameOf(k)}</option>`).join('')}</select></label></div>
    <nav class="filters" aria-label="${t('Study type','Tipo de estudio')}">${Object.keys(types).map(key=>`<a href="#research/${key}" ${key===type?'aria-current="true"':''}>${types[key]}</a>`).join('')}</nav>
    <div class="catalog">${rows}</div></section>`;
  $('jump').onchange=e=>{if(ids.includes(e.target.value))location.hash='timeline/'+e.target.value+'/0'};
}
