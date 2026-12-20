'use strict';
(function(root){
  const PAPER_HEX=0xf6f6f2;
  const PEP_HEX=0x0a626a;
  const LINK_HEX=0xc47a3c;
  const OUTLINE_HEX=0x132e2d;
  const ELEM_HEX={C:0xe9f0ed,N:0x1f8088,O:0xe58a6c,P:0xe7c55a,H:0xffffff};
  const DEFAULT_ELEM_HEX=0x8aa19a;

  const LIVE3D_MODELS={
    sema:{url:'assets/structures/7KI0-RP.cif',format:'mmcif',pdb:'7KI0',recColor:0xcfd9d4,pepColor:PEP_HEX,linkColor:LINK_HEX},
    reta:{
      '8YW3':{url:'assets/structures/8YW3-RP.cif',format:'mmcif',pdb:'8YW3',recColor:0xc5d8cc,pepColor:PEP_HEX},
      '8YW4':{url:'assets/structures/8YW4-RP.cif',format:'mmcif',pdb:'8YW4',recColor:0xe3cfc3,pepColor:PEP_HEX},
      '8YW5':{url:'assets/structures/8YW5-RP.cif',format:'mmcif',pdb:'8YW5',recColor:0xc6d6e4,pepColor:PEP_HEX}
    },
    epi:{url:'assets/structures/epitalon.sdf',format:'sdf'},
    nad:{url:'assets/structures/nad.sdf',format:'sdf'}
  };

  // Exact heavy-atom + bonded-H partitions verified from structures/epitalon.sdf (49 atoms)
  // and structures/nad.sdf (71 atoms) bond graphs (1-based SDF atom serial numbers).
  const EPI_ATOM_GROUPS={
    r1:[2,13,20,22,25,38,40,41,42,43,44],
    r2:[1,4,6,10,14,15,17,18,23,28,29,30,32,34,35,47],
    r3:[3,5,7,11,16,19,21,24,31,33,36,37,48],
    r4:[8,9,12,26,27,39,45,46,49]
  };
  const NAD_ATOM_GROUPS={
    pp:[1,2,9,10,11,12,13,14,15,67],
    riba:[3,5,6,24,25,26,27,32,45,46,47,48,53,54,57,58],
    ade:[17,19,20,21,22,34,35,38,41,43,61,66,68,69],
    ribn:[4,7,8,28,29,30,31,33,49,50,51,52,55,56,59,60],
    nic:[16,18,23,36,37,39,40,42,44,62,63,64,65,70,71]
  };
  const invertGroups=map=>{
    const out={};
    for(const [gid,serials] of Object.entries(map))for(const s of serials)out[s]=gid;
    return out;
  };
  const EPI_SERIAL_TO_LABEL=invertGroups(EPI_ATOM_GROUPS);
  const NAD_SERIAL_TO_LABEL=invertGroups(NAD_ATOM_GROUPS);

  // Extensions that fetch external hosts or aren't needed for the trimmed local viewer.
  const DISABLED_EXTENSIONS=[
    'mvs','backgrounds','debug-helpers','model-export','mp4-export','geo-export',
    'zenodo-import','wwpdb-chemical-component-dictionary','kinemage',
    'pdbe-structure-quality-report','dnatco-ntcs','assembly-symmetry',
    'rcsb-validation-report','anvil-membrane-orientation','g3d',
    'ma-quality-assessment','sb-ncbr-partial-charges','tunnels'
  ];

  const LYS26_SIDECHAIN=new Set(['CA','CB','CG','CD','CE','NZ']);
  const tr=(lang,en,es)=>lang==='es'?es:en;

  function liveCaption(compound,complexCode,lang){
    if(compound==='sema')return tr(
      lang,
      'Live model from PDB 7KI0 (cryo-EM, 2.5 Å). The G protein bound below the receptor is not shown.',
      'Modelo en vivo de PDB 7KI0 (crio-ME, 2,5 Å). No se muestra la proteína G unida bajo el receptor.'
    );
    if(compound==='reta'){
      const code=LIVE3D_MODELS.reta[complexCode]?complexCode:'8YW3';
      return tr(
        lang,
        `Live model from PDB ${code} (cryo-EM, G proteins omitted).`,
        `Modelo en vivo de PDB ${code} (crio-ME, proteínas G omitidas).`
      );
    }
    return tr(
      lang,
      'Computed 3D model (PubChem). One of many shapes it takes in water.',
      'Modelo 3D calculado (PubChem). Una de muchas formas que adopta en agua.'
    );
  }
  const creditText=lang=>tr(lang,'3D viewer: Mol* (MIT licence)','Visor 3D: Mol* (licencia MIT)');
  const canvasAriaLabel=(compoundName,lang)=>tr(lang,`Interactive 3D model of ${compoundName}`,`Modelo 3D interactivo de ${compoundName}`);
  const unsupportedText=lang=>tr(lang,"Your browser can't show the live 3D view",'Tu navegador no puede mostrar la vista 3D en vivo');

  function modelFor(compound,complexCode){
    if(compound==='reta')return LIVE3D_MODELS.reta[complexCode]||LIVE3D_MODELS.reta['8YW3'];
    return LIVE3D_MODELS[compound]||null;
  }

  function mapPickToLabelId(compound,complexCode,pick){
    if(!pick)return '';
    const ch=String(pick.authAsymId||pick.labelAsymId||'');
    const comp=String(pick.authCompId||pick.labelCompId||'').toUpperCase();
    const seq=Number(pick.authSeqId);
    const hasSeq=pick.authSeqId!==null&&pick.authSeqId!==undefined&&Number.isFinite(seq);
    if(compound==='sema'){
      if(ch==='P'){
        if(comp==='WF1'||seq===101)return 'r26';
        if(hasSeq&&seq>=7&&seq<=36)return 'r'+seq;
        return '';
      }
      if(ch==='R'&&hasSeq&&seq>=29&&seq<=128)return 'rec';
      return '';
    }
    if(compound==='reta'){
      const code=LIVE3D_MODELS.reta[complexCode]?complexCode:'8YW3';
      if(ch==='P'){
        if(code==='8YW3'){
          if(hasSeq&&seq>=1&&seq<=30)return 'r'+seq;
          return '';
        }
        return 'pep_'+code;
      }
      if(ch==='R')return 'rec_'+code;
      return '';
    }
    if(compound==='epi'||compound==='nad'){
      const serial=Number(pick.atomSerial??pick.atomId);
      if(!Number.isFinite(serial))return '';
      const table=compound==='epi'?EPI_SERIAL_TO_LABEL:NAD_SERIAL_TO_LABEL;
      return table[serial]||'';
    }
    return '';
  }

  function extractPickInfo(molstarLib,loci){
    const lib=molstarLib&&molstarLib.structure;
    if(!lib||!lib.StructureElement||!lib.StructureProperties)return null;
    const {StructureElement:SE,StructureProperties:SP}=lib;
    if(!loci||!SE.Loci.is(loci)||SE.Loci.isEmpty(loci))return null;
    const loc=SE.Loci.getFirstLocation(loci);
    if(!loc)return null;
    const safe=(fn,fb)=>{try{return fn(loc)}catch{return fb}};
    const atomId=safe(SP.atom.id,NaN);
    const sourceIndex=safe(SP.atom.sourceIndex,NaN);
    const elemIdx=loc.element;
    return {
      authAsymId:safe(SP.chain.auth_asym_id,''),
      labelAsymId:safe(SP.chain.label_asym_id,''),
      authSeqId:safe(SP.residue.auth_seq_id,NaN),
      labelSeqId:safe(SP.residue.label_seq_id,NaN),
      authCompId:safe(SP.atom.auth_comp_id,''),
      labelCompId:safe(SP.atom.label_comp_id,''),
      labelAtomId:safe(SP.atom.label_atom_id,''),
      typeSymbol:safe(SP.atom.type_symbol,''),
      atomId:Number.isFinite(atomId)?atomId:(Number.isFinite(sourceIndex)?sourceIndex+1:elemIdx+1),
      atomSerial:Number.isFinite(sourceIndex)?sourceIndex+1:(Number.isFinite(atomId)?atomId:elemIdx+1),
      elementIdx:elemIdx
    };
  }

  function matchAtomForLabel(compound,complexCode,labelId,info){
    if(!labelId||!info)return false;
    const ch=info.authAsymId||info.labelAsymId||'';
    const comp=String(info.authCompId||info.labelCompId||'').toUpperCase();
    const seq=info.authSeqId;
    if(compound==='sema'){
      if(labelId==='rec')return ch==='R'&&seq>=29&&seq<=128;
      if(labelId==='r26')return ch==='P'&&(seq===26||comp==='WF1'||seq===101);
      if(/^r\d+$/.test(labelId))return ch==='P'&&seq===Number(labelId.slice(1));
      return false;
    }
    if(compound==='reta'){
      const code=LIVE3D_MODELS.reta[complexCode]?complexCode:'8YW3';
      if(labelId==='rec_'+code)return ch==='R';
      if(labelId==='pep_'+code)return ch==='P';
      if(code==='8YW3'&&/^r\d+$/.test(labelId))return ch==='P'&&seq===Number(labelId.slice(1));
      return false;
    }
    if(compound==='epi'||compound==='nad'){
      return mapPickToLabelId(compound,complexCode,info)===labelId;
    }
    return false;
  }

  function filterStructureLoci(molstarLib,structure,pred){
    const lib=molstarLib&&molstarLib.structure;
    if(!lib||!structure||!structure.units)return null;
    const {StructureElement:SE,StructureProperties:SP}=lib;
    const elements=[];
    const loc=SE.Location.create(structure);
    const safe=(fn,fb)=>{try{return fn(loc)}catch{return fb}};
    for(const unit of structure.units){
      if(!unit.elements||!unit.elements.length)continue;
      loc.unit=unit;
      const hits=[];
      const n=unit.elements.length;
      for(let i=0;i<n;i++){
        loc.element=unit.elements[i];
        const atomId=safe(SP.atom.id,NaN);
        const sourceIndex=safe(SP.atom.sourceIndex,NaN);
        const info={
          authAsymId:safe(SP.chain.auth_asym_id,''),
          labelAsymId:safe(SP.chain.label_asym_id,''),
          authSeqId:safe(SP.residue.auth_seq_id,NaN),
          authCompId:safe(SP.atom.auth_comp_id,''),
          labelCompId:safe(SP.atom.label_comp_id,''),
          labelAtomId:safe(SP.atom.label_atom_id,''),
          typeSymbol:safe(SP.atom.type_symbol,''),
          atomId:Number.isFinite(atomId)?atomId:(Number.isFinite(sourceIndex)?sourceIndex+1:unit.elements[i]+1),
          atomSerial:Number.isFinite(sourceIndex)?sourceIndex+1:(Number.isFinite(atomId)?atomId:unit.elements[i]+1),
          elementIdx:unit.elements[i]
        };
        if(pred(info))hits.push(i);
      }
      if(hits.length){
        const indices=Int32Array.from(hits);
        // OrderedSet.ofSortedArray exists inside Mol*, fall back gracefully to passing array
        const ord=molstarLib.structure.StructureElement.Loci.Empty?hits:indices;
        elements.push({unit,indices:buildOrderedSet(unit,hits,indices,SE,lib)});
      }
    }
    if(!elements.length)return SE.Loci.Empty(structure);
    return SE.Loci(structure,elements);
  }

  function buildOrderedSet(unit,hits,indices){
    // Mol* OrderedSet representation: sorted Int32Array is accepted by OrderedSet methods in 5.14.0
    // (Interval is only for contiguous ranges; Int32Array works for both contiguous and sparse).
    return indices;
  }

  function createSelectionPredicate(compound,complexCode,labelId){
    return info=>matchAtomForLabel(compound,complexCode,labelId,info);
  }

  function queryForPredicate(molstarLib,pred){
    const {Queries:Q}=molstarLib.structure;
    return Q.generators.atoms({
      atomTest:ctx=>{
        const loc=ctx.element;
        const SP=molstarLib.structure.StructureProperties;
        const safe=(fn,fb)=>{try{return fn(loc)}catch{return fb}};
        const atomId=safe(SP.atom.id,NaN);
        const sourceIndex=safe(SP.atom.sourceIndex,NaN);
        return pred({
          authAsymId:safe(SP.chain.auth_asym_id,''),
          labelAsymId:safe(SP.chain.label_asym_id,''),
          authSeqId:safe(SP.residue.auth_seq_id,NaN),
          authCompId:safe(SP.atom.auth_comp_id,''),
          labelCompId:safe(SP.atom.label_comp_id,''),
          labelAtomId:safe(SP.atom.label_atom_id,''),
          typeSymbol:safe(SP.atom.type_symbol,''),
          atomId:Number.isFinite(atomId)?atomId:(Number.isFinite(sourceIndex)?sourceIndex+1:loc.element+1),
          atomSerial:Number.isFinite(sourceIndex)?sourceIndex+1:(Number.isFinite(atomId)?atomId:loc.element+1),
          elementIdx:loc.element
        });
      }
    });
  }

  function lociFromPredicate(molstarLib,structure,pred){
    const {StructureQuery:SQ,StructureSelection:SS,StructureElement:SE}=molstarLib.structure;
    if(SQ&&SS&&molstarLib.structure.Queries){
      try{
        const sel=SQ.run(queryForPredicate(molstarLib,pred),structure);
        const loci=SS.toLociWithSourceUnits(sel);
        if(loci&&!SE.Loci.isEmpty(loci))return loci;
      }catch{}
    }
    return filterStructureLoci(molstarLib,structure,pred);
  }

  function hasWebGL(doc){
    try{
      const c=doc.createElement('canvas');
      return Boolean((c.getContext&&(c.getContext('webgl2')||c.getContext('webgl')||c.getContext('experimental-webgl'))));
    }catch{return false}
  }

  let molstarPromise=null;
  function loadMolstar(){
    if(root.molstar&&root.molstar.Viewer)return Promise.resolve(root.molstar);
    if(molstarPromise)return molstarPromise;
    molstarPromise=new Promise((resolve,reject)=>{
      const doc=root.document;
      if(!doc){reject(new Error('No document'));return}
      const cssId='molstar-local-css';
      if(!doc.getElementById(cssId)){
        const link=doc.createElement('link');
        link.id=cssId;link.rel='stylesheet';link.href='assets/vendor/molstar/molstar.css';
        doc.head.append(link);
      }
      const script=doc.createElement('script');
      script.src='assets/vendor/molstar/molstar.js';
      script.async=true;
      script.onload=()=>{
        if(root.molstar&&root.molstar.Viewer)resolve(root.molstar);
        else reject(new Error('Mol* global missing'));
      };
      script.onerror=()=>{molstarPromise=null;reject(new Error('Failed to load assets/vendor/molstar/molstar.js'))};
      doc.head.append(script);
    });
    return molstarPromise;
  }

  const EMPTY_PRESET_ID='vial-atelier-empty';
  const VIAL_ELEM_THEME_ID='vial-atelier-elements';

  function registerThemes(plugin,molstarLib){
    const reg=plugin.representation&&plugin.representation.structure&&plugin.representation.structure.themes&&plugin.representation.structure.themes.colorThemeRegistry;
    if(!reg||typeof reg.has!=='function'||typeof reg.add!=='function')return;
    if(reg.has(VIAL_ELEM_THEME_ID))return;
    const {StructureElement:SE,StructureProperties:SP,Bond}=molstarLib.structure;
    const colorOf=sym=>ELEM_HEX[String(sym||'').trim().toUpperCase()]??DEFAULT_ELEM_HEX;
    const factory=()=>{
      const color=loc=>{
        if(SE.Location.is(loc)){
          const sym=SP.atom.type_symbol(loc);
          return colorOf(sym);
        }
        if(Bond&&typeof Bond.isLocation==='function'&&Bond.isLocation(loc)){
          const {atoms}=loc.aUnit.model.atomicHierarchy;
          return colorOf(atoms.type_symbol.value(loc.aUnit.elements[loc.aIndex]));
        }
        return DEFAULT_ELEM_HEX;
      };
      return {factory,granularity:'group',color,props:{},description:'In The Vial palette element colours'};
    };
    reg.add({
      name:VIAL_ELEM_THEME_ID,
      label:'In The Vial Elements',
      category:'Atom Property',
      factory,
      getParams:()=>({}),
      defaultValues:{},
      isApplicable:()=>true
    });
  }

  function registerEmptyPreset(plugin){
    const b=plugin.builders&&plugin.builders.structure&&plugin.builders.structure.representation;
    if(!b||typeof b.registerPreset!=='function')return;
    try{
      b.registerPreset({
        id:EMPTY_PRESET_ID,
        display:{name:'Empty (In The Vial)'},
        isApplicable:()=>true,
        params:()=>({}),
        apply:async()=>({})
      });
    }catch{}
  }

  function positionTip(tip,host,text,x,y){
    if(!tip||!host)return;
    tip.textContent=text;
    tip.hidden=false;
    const w=host.clientWidth||400,h=host.clientHeight||250;
    const sx=Math.max(0,Math.min(1,x/w)),sy=Math.max(0,Math.min(1,y/h));
    const left=Math.max(4,Math.min(96,sx*100));
    const fx=sx>0.72?'-100%':sx<0.28?'0%':'-50%';
    const fy=sy<0.18?'16px':'calc(-100% - 14px)';
    tip.style.left=left+'%';
    tip.style.top=(sy*100)+'%';
    tip.style.transform=`translate(${fx},${fy})`;
  }

  async function buildRepresentations(plugin,molstarLib,structureRef,structure,compound,complexCode){
    const model=modelFor(compound,complexCode);
    const {Queries:Q,StructureSelection:SS,StructureElement:SE}=molstarLib.structure;
    const sb=plugin.builders.structure;
    const repB=sb.representation;
    const makeComp=async(pred,key,label)=>{
      const q=queryForPredicate(molstarLib,pred);
      const sel=molstarLib.structure.StructureQuery.run(q,structure);
      const loci=SS.toLociWithSourceUnits(sel);
      if(!loci||SE.Loci.isEmpty(loci))return null;
      const bundle=SE.Bundle.fromLoci(loci);
      const comp=await sb.tryCreateComponent(structureRef,{
        type:{name:'bundle',params:bundle},
        nullIfEmpty:true,
        label
      },key);
      return comp;
    };

    let recRef=null;
    let recRepRef=null;
    if(compound==='sema'||compound==='reta'){
      const recComp=await makeComp(info=>(info.authAsymId||info.labelAsymId)==='R','vial-receptor','Receptor');
      if(recComp){
        recRef=recComp.ref||recComp;
        const rep=await repB.addRepresentation(recComp,{
          type:'cartoon',
          color:'uniform',
          colorParams:{value:model.recColor}
        });
        if(rep)recRepRef=rep.ref||rep;
      }
      const pepComp=await makeComp(info=>(info.authAsymId||info.labelAsymId)==='P'&&String(info.authCompId||info.labelCompId||'').toUpperCase()!=='WF1','vial-peptide','Peptide');
      if(pepComp){
        await repB.addRepresentation(pepComp,{
          type:'cartoon',
          color:'uniform',
          colorParams:{value:model.pepColor}
        });
      }
      if(compound==='sema'){
        const linkComp=await makeComp(info=>{
          const ch=info.authAsymId||info.labelAsymId;
          const comp=String(info.authCompId||info.labelCompId||'').toUpperCase();
          const atom=String(info.labelAtomId||'').toUpperCase();
          return ch==='P'&&(comp==='WF1'||info.authSeqId===101||(info.authSeqId===26&&LYS26_SIDECHAIN.has(atom)));
        },'vial-linker','Lys 26 + linker');
        if(linkComp){
          await repB.addRepresentation(linkComp,{
            type:'ball-and-stick',
            typeParams:{sizeFactor:0.22},
            color:'uniform',
            colorParams:{value:model.linkColor}
          });
        }
      }
    }else{
      const allComp=await sb.tryCreateComponentStatic(structureRef,'all',{label:'Molecule'});
      if(allComp){
        await repB.addRepresentation(allComp,{
          type:'ball-and-stick',
          typeParams:{sizeFactor:0.24,sizeAspectRatio:0.72},
          color:VIAL_ELEM_THEME_ID
        });
      }
    }
    return {recRef,recRepRef};
  }

  function applyCanvasStyle(plugin,compound,reduced){
    const c=plugin.canvas3d;
    if(!c||typeof c.setProps!=='function')return;
    const isSmall=compound==='epi'||compound==='nad';
    c.setProps({
      renderer:{
        backgroundColor:PAPER_HEX,
        highlightColor:LINK_HEX,
        highlightStrength:0.45,
        selectColor:0xa04d28,
        selectStrength:0.45
      },
      marking:{
        highlightEdgeColor:0xa04d28,
        selectEdgeColor:0x6b330d,
        edgeScale:1.5,
        highlightEdgeStrength:1
      },
      trackball:{animate:{name:'off',params:{}}},
      postprocessing:{
        outline:{
          name:isSmall?'on':'off',
          params:{scale:1,threshold:0.33,color:OUTLINE_HEX,includeTransparent:true}
        }
      },
      camera:{helper:{axes:{name:'off',params:{}}},manualReset:false}
    });
    if(c.camera&&typeof c.camera.setState==='function'&&reduced){
      // No-op: reduced-motion duration is enforced on every focus/reset call.
    }
  }

  function setSubtreeHidden(stateData,rootRef,repRef,hidden){
    if(!stateData||typeof stateData.updateCellState!=='function')return;
    const seen=new Set();
    const walk=ref=>{
      if(!ref||seen.has(ref))return;
      seen.add(ref);
      stateData.updateCellState(ref,{isHidden:hidden});
      const kids=stateData.tree&&stateData.tree.children&&stateData.tree.children.get?stateData.tree.children.get(ref):null;
      if(kids&&typeof kids.forEach==='function')kids.forEach(c=>walk(c));
    };
    if(rootRef)walk(rootRef);
    if(repRef)walk(repRef);
  }

  function createController(opts){
    const doc=root.document;
    let compound=opts.compound;
    let complexCode=opts.complexCode||'8YW3';
    let lang=opts.lang||'en';
    let getName=opts.getName||(()=>compound);
    let getLabelText=opts.getLabelText||((id)=>id);
    let isReduced=opts.isReduced||(()=>false);
    let isTouch=opts.isTouch||(()=>false);
    let onSelect=opts.onSelect||(()=>{});
    let onClose=opts.onClose||(()=>{});
    let getReturnFocus=opts.getReturnFocus||(()=>null);
    let viewerFactory=opts.viewerFactory||null;
    let loader=opts.loader||loadMolstar;

    let viewer=null;
    let molstarLib=null;
    let structureRef=null;
    let structureData=null;
    let receptorRef=null;
    let receptorRepRef=null;
    let receptorVisible=true;
    let disposed=false;
    let loadTicket=0;
    let subs=[];
    let lastPointer={x:0,y:0,inside:false};
    let activeLabel='';

    const panel=doc.createElement('figure');
    panel.className='live3dPanel';
    panel.id='live3dPanel';

    const bar=doc.createElement('div');
    bar.className='live3dBar';
    const actions=doc.createElement('div');
    actions.className='live3dActions';
    const btnReset=doc.createElement('button');
    btnReset.type='button';btnReset.id='live3dReset';
    const btnRec=doc.createElement('button');
    btnRec.type='button';btnRec.id='live3dToggleRec';
    btnRec.setAttribute('aria-pressed','true');
    const btnClose=doc.createElement('button');
    btnClose.type='button';btnClose.id='live3dClose';btnClose.className='live3dClose';
    actions.append(btnReset);
    if(compound==='sema'||compound==='reta')actions.append(btnRec);
    bar.append(actions,btnClose);

    const viewport=doc.createElement('div');
    viewport.className='live3dViewport';
    viewport.id='live3dViewport';
    const host=doc.createElement('div');
    host.className='live3dHost';
    host.id='live3dHost';
    const status=doc.createElement('div');
    status.className='live3dStatus';
    status.id='live3dStatus';
    status.setAttribute('role','status');
    status.setAttribute('aria-live','polite');
    const tip=doc.createElement('div');
    tip.className='live3dTip';
    tip.id='live3dTip';
    tip.setAttribute('role','tooltip');
    tip.hidden=true;
    viewport.append(host,status,tip);

    const meta=doc.createElement('figcaption');
    meta.className='live3dMeta';
    meta.id='live3dMeta';
    const cap=doc.createElement('p');
    cap.className='live3dCaption';cap.id='live3dCaption';
    const cred=doc.createElement('p');
    cred.className='live3dCredit';cred.id='live3dCredit';
    meta.append(cap,cred);

    panel.append(bar,viewport,meta);

    function syncTexts(){
      btnReset.textContent=tr(lang,'Reset view','Restablecer vista');
      btnRec.textContent=receptorVisible
        ?tr(lang,'Hide receptor','Ocultar receptor')
        :tr(lang,'Show receptor','Mostrar receptor');
      btnRec.setAttribute('aria-pressed',String(receptorVisible));
      btnClose.textContent=tr(lang,'Close','Cerrar');
      btnClose.setAttribute('aria-label',tr(lang,'Close 3D view','Cerrar vista 3D'));
      cap.textContent=liveCaption(compound,complexCode,lang);
      cred.textContent=creditText(lang);
      const canvas=host.querySelector&&host.querySelector('canvas');
      if(canvas)canvas.setAttribute('aria-label',canvasAriaLabel(getName(compound),lang));
    }
    syncTexts();

    function setStatus(msg){
      if(!msg){status.hidden=true;status.textContent='';return}
      status.textContent=msg;
      status.hidden=false;
    }

    function hideTip(){tip.hidden=true;tip.textContent=''}

    const onKeyDown=e=>{
      if(e&&e.key==='Escape'&&!disposed){
        e.preventDefault();
        close(true);
      }
    };
    const onPointerMoveDom=e=>{
      if(!viewport.getBoundingClientRect)return;
      const r=viewport.getBoundingClientRect();
      lastPointer={x:(e.clientX||0)-r.left,y:(e.clientY||0)-r.top,inside:true};
    };
    const onPointerLeaveDom=()=>{lastPointer.inside=false;hideTip()};
    const onTouchMove=e=>{
      if(e&&typeof e.preventDefault==='function')e.preventDefault();
    };
    if(root.addEventListener)root.addEventListener('keydown',onKeyDown);
    if(viewport.addEventListener){
      viewport.addEventListener('pointermove',onPointerMoveDom);
      viewport.addEventListener('pointerleave',onPointerLeaveDom);
      viewport.addEventListener('touchmove',onTouchMove,{passive:false});
    }

    function clearSubs(){
      for(const s of subs){try{if(s&&s.unsubscribe)s.unsubscribe()}catch{}}
      subs=[];
    }

    function bindInteractions(plugin){
      clearSubs();
      if(plugin.managers&&plugin.managers.lociLabels&&plugin.managers.lociLabels.clearProviders){
        plugin.managers.lociLabels.clearProviders();
      }
      const inter=plugin.behaviors&&plugin.behaviors.interaction;
      if(!inter)return;
      if(inter.hover&&typeof inter.hover.subscribe==='function'){
        subs.push(inter.hover.subscribe(ev=>{
          if(disposed||isTouch()){hideTip();return}
          const info=extractPickInfo(molstarLib,ev&&ev.current&&ev.current.loci);
          const lid=info?mapPickToLabelId(compound,complexCode,info):'';
          if(!lid){hideTip();return}
          const txt=getLabelText(lid);
          if(!txt){hideTip();return}
          positionTip(tip,viewport,txt,lastPointer.x,lastPointer.y);
        }));
      }
      if(inter.click&&typeof inter.click.subscribe==='function'){
        subs.push(inter.click.subscribe(ev=>{
          if(disposed)return;
          const info=extractPickInfo(molstarLib,ev&&ev.current&&ev.current.loci);
          const lid=info?mapPickToLabelId(compound,complexCode,info):'';
          if(!lid)return;
          activeLabel=lid;
          hideTip();
          onSelect(lid);
        }));
      }
    }

    function dur(){return isReduced()?0:250}

    function frameCamera(durationMs){
      if(disposed||!viewer||!viewer.plugin)return;
      const p=viewer.plugin;
      const isComplex=compound==='sema'||compound==='reta';
      if(isComplex&&p.canvas3d&&p.canvas3d.boundingSphere&&p.managers&&p.managers.camera&&p.managers.camera.focusSphere){
        const bs=p.canvas3d.boundingSphere;
        if(bs.radius>0){
          p.managers.camera.focusSphere({center:bs.center,radius:bs.radius*0.78},{extraRadius:0,durationMs});
          return;
        }
      }
      if(p.canvas3d&&p.canvas3d.requestCameraReset){
        p.canvas3d.requestCameraReset({durationMs});
      }else if(p.managers&&p.managers.camera&&p.managers.camera.reset){
        p.managers.camera.reset(undefined,durationMs);
      }
    }

    function resetCamera(){
      if(disposed||!viewer||!viewer.plugin)return;
      const p=viewer.plugin;
      if(p.managers&&p.managers.interactivity&&p.managers.interactivity.lociHighlights){
        p.managers.interactivity.lociHighlights.clearHighlights();
      }
      frameCamera(dur());
    }

    function toggleReceptor(){
      if(disposed||!viewer||!receptorRef||(compound!=='sema'&&compound!=='reta'))return;
      receptorVisible=!receptorVisible;
      const st=viewer.plugin.state&&viewer.plugin.state.data;
      setSubtreeHidden(st,receptorRef,receptorRepRef,!receptorVisible);
      syncTexts();
    }

    function focusLabel(labelId){
      if(disposed||!viewer||!viewer.plugin||!structureData)return false;
      activeLabel=labelId||'';
      const p=viewer.plugin;
      const hi=p.managers&&p.managers.interactivity&&p.managers.interactivity.lociHighlights;
      if(hi&&hi.clearHighlights)hi.clearHighlights();
      if(!labelId)return false;
      const pred=createSelectionPredicate(compound,complexCode,labelId);
      const loci=lociFromPredicate(molstarLib,structureData,pred);
      const SE=molstarLib&&molstarLib.structure&&molstarLib.structure.StructureElement;
      if(!loci||(SE&&SE.Loci.isEmpty(loci)))return false;
      if(hi&&hi.highlightOnly)hi.highlightOnly({loci});
      if(p.managers&&p.managers.camera&&p.managers.camera.focusLoci){
        p.managers.camera.focusLoci(loci,{durationMs:dur()});
      }
      return true;
    }

    async function loadActiveStructure(ticket){
      const model=modelFor(compound,complexCode);
      if(!model)throw new Error('No 3D model for '+compound);
      receptorRef=null;
      receptorRepRef=null;
      receptorVisible=true;
      structureRef=null;
      structureData=null;
      syncTexts();
      setStatus(tr(lang,'Loading structure…','Cargando estructura…'));
      const loaded=await viewer.loadStructureFromUrl(model.url,model.format,false);
      if(disposed||ticket!==loadTicket)return;
      const plugin=viewer.plugin;
      const structs=plugin.managers&&plugin.managers.structure&&plugin.managers.structure.hierarchy&&plugin.managers.structure.hierarchy.current&&plugin.managers.structure.hierarchy.current.structures;
      const entry=structs&&structs[0];
      if(entry&&entry.cell){
        structureRef=entry.cell.transform.ref;
        structureData=entry.cell.obj&&entry.cell.obj.data;
        // Remove any representations auto-created if empty preset was unavailable.
        if(entry.components&&entry.components.length){
          const b=plugin.state.data.build();
          for(const c of entry.components)b.delete(c.cell.transform.ref);
          await b.commit();
        }
      }else if(loaded&&loaded.structure){
        structureRef=loaded.structure.ref||loaded.structure;
        const cell=plugin.state&&plugin.state.data&&plugin.state.data.cells&&plugin.state.data.cells.get(structureRef);
        structureData=cell&&cell.obj&&cell.obj.data;
      }
      if(disposed||ticket!==loadTicket)return;
      if(structureRef&&structureData){
        const res=await buildRepresentations(plugin,molstarLib,structureRef,structureData,compound,complexCode);
        receptorRef=res.recRef;
        receptorRepRef=res.recRepRef;
      }
      if(disposed||ticket!==loadTicket)return;
      applyCanvasStyle(plugin,compound,isReduced());
      frameCamera(0);
      const canvas=host.querySelector&&host.querySelector('canvas');
      if(canvas){
        canvas.setAttribute('aria-label',canvasAriaLabel(getName(compound),lang));
        canvas.setAttribute('role','img');
      }
      setStatus('');
      if(activeLabel)focusLabel(activeLabel);
    }

    async function start(){
      const ticket=++loadTicket;
      setStatus(tr(lang,'Loading 3D viewer…','Cargando visor 3D…'));
      try{
        if(!viewerFactory&&!hasWebGL(doc))throw new Error('WebGL unavailable');
        const ms=viewerFactory?null:await loader();
        if(disposed||ticket!==loadTicket)return false;
        molstarLib=opts.molstarLib||(ms&&ms.lib)||null;
        const viewerOpts={
          layoutIsExpanded:false,
          layoutShowControls:false,
          layoutShowSequence:false,
          layoutShowLog:false,
          layoutShowLeftPanel:false,
          layoutShowRemoteState:false,
          viewportShowExpand:false,
          viewportShowSelectionMode:false,
          viewportShowAnimation:false,
          viewportShowControls:false,
          viewportShowReset:false,
          viewportShowScreenshotControls:false,
          viewportShowSettings:false,
          viewportShowToggleFullscreen:false,
          viewportShowTrajectoryControls:false,
          viewportFocusBehavior:'disabled',
          volumeStreamingDisabled:true,
          volumeStreamingServer:'',
          pluginStateServer:'',
          pdbProvider:'rcsb',
          emdbProvider:'pdbe',
          viewportBackgroundColor:'#f6f6f2',
          illumination:false,
          disabledExtensions:DISABLED_EXTENSIONS,
          config:[[ms&&ms.lib&&ms.lib.plugin&&ms.lib.plugin.PluginConfig&&ms.lib.plugin.PluginConfig.Structure.DefaultRepresentationPreset,EMPTY_PRESET_ID]].filter(x=>Boolean(x[0]))
        };
        viewer=viewerFactory?await viewerFactory(host,viewerOpts):await ms.Viewer.create(host,viewerOpts);
        if(disposed||ticket!==loadTicket){
          if(viewer&&viewer.dispose)viewer.dispose();
          viewer=null;
          return false;
        }
        if(viewer.plugin){
          registerEmptyPreset(viewer.plugin);
          if(molstarLib)registerThemes(viewer.plugin,molstarLib);
          bindInteractions(viewer.plugin);
          applyCanvasStyle(viewer.plugin,compound,isReduced());
        }
        await loadActiveStructure(ticket);
        return !disposed&&ticket===loadTicket;
      }catch(err){
        if(disposed)return false;
        dispose();
        if(opts.onError)opts.onError(unsupportedText(lang),err);
        return false;
      }
    }

    async function switchComplex(code,nextLabel=''){
      if(disposed||compound!=='reta'||!LIVE3D_MODELS.reta[code])return;
      if(code===complexCode){if(nextLabel)focusLabel(nextLabel);return}
      complexCode=code;
      activeLabel=nextLabel||'';
      hideTip();
      if(!viewer||!viewer.plugin)return;
      const ticket=++loadTicket;
      try{
        await viewer.plugin.clear();
        if(disposed||ticket!==loadTicket)return;
        await loadActiveStructure(ticket);
      }catch(err){
        if(disposed)return;
        dispose();
        if(opts.onError)opts.onError(unsupportedText(lang),err);
      }
    }

    function setLanguage(nextLang){
      lang=nextLang==='es'?'es':'en';
      syncTexts();
    }

    function dispose(){
      if(disposed)return;
      disposed=true;
      loadTicket++;
      clearSubs();
      if(root.removeEventListener)root.removeEventListener('keydown',onKeyDown);
      if(viewport.removeEventListener){
        viewport.removeEventListener('pointermove',onPointerMoveDom);
        viewport.removeEventListener('pointerleave',onPointerLeaveDom);
        viewport.removeEventListener('touchmove',onTouchMove);
      }
      if(viewer){
        try{
          if(viewer.plugin&&viewer.plugin.managers&&viewer.plugin.managers.interactivity&&viewer.plugin.managers.interactivity.lociHighlights){
            viewer.plugin.managers.interactivity.lociHighlights.clearHighlights();
          }
          if(typeof viewer.dispose==='function')viewer.dispose();
        }catch{}
        viewer=null;
      }
      structureRef=null;structureData=null;receptorRef=null;receptorRepRef=null;
      if(panel.parentNode&&panel.parentNode.removeChild)panel.parentNode.removeChild(panel);
      else if(typeof panel.remove==='function')panel.remove();
    }

    function close(restoreFocus=true){
      if(disposed)return;
      const ret=restoreFocus?getReturnFocus():null;
      dispose();
      onClose();
      if(ret&&typeof ret.focus==='function')ret.focus({preventScroll:true});
    }

    btnReset.onclick=resetCamera;
    btnRec.onclick=toggleReceptor;
    btnClose.onclick=()=>close(true);

    return {
      panel,
      start,
      focusLabel,
      resetCamera,
      toggleReceptor,
      switchComplex,
      setLanguage,
      close,
      dispose,
      getCompound:()=>compound,
      getComplex:()=>complexCode,
      isReceptorVisible:()=>receptorVisible,
      isDisposed:()=>disposed,
      getViewer:()=>viewer
    };
  }

  root.VialLive3D={
    LIVE3D_MODELS,
    EPI_ATOM_GROUPS,
    NAD_ATOM_GROUPS,
    DISABLED_EXTENSIONS,
    liveCaption,
    creditText,
    canvasAriaLabel,
    unsupportedText,
    modelFor,
    mapPickToLabelId,
    extractPickInfo,
    matchAtomForLabel,
    loadMolstar,
    hasWebGL,
    createController
  };
})(typeof window!=='undefined'?window:globalThis);
