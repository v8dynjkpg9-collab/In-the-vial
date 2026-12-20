"""Build offline and lazy-loading web review pages from the local render sets. No network."""
from pathlib import Path
import csv, json, base64, subprocess, sys, struct, shutil, hashlib, zlib, re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
REPO = ROOT.parent
TURN = ROOT/'renders'/'turn'
MASKS = ROOT/'renders'/'masks'
VENDOR_MOLSTAR = REPO/'vendor'/'molstar'
STRUCTURES = REPO/'structures'
MOLSTAR_FILES = ('molstar.js','molstar.css','LICENSE','SOURCE.txt')
served_name=lambda n: n if n.endswith('.txt') else n+'.txt'   # 7KI0-RP.cif -> 7KI0-RP.cif.txt
STRUCTURE_FILES = ('7KI0-RP.cif','8YW3-RP.cif','8YW4-RP.cif','8YW5-RP.cif','epitalon.sdf','nad.sdf','SOURCE.txt')
LIVE3D_FILES = ('live3d.js','live3d.css')
SCENES = dict(ghkcu='GHK-Cu',sema='Semaglutide',reta='Retatrutide',bpc='BPC-157',
              tb5='TB-500',ipa='Ipamorelin',cjc='CJC-1295',epi='Epitalon',nad='NAD⁺')
def default_frame(mode,scene):
    return 0 if mode=='spin' else 4 if scene in ('bpc','tb5','ipa') else 24
def uri(data,kind='image/webp'):
    return 'data:'+kind+';base64,'+base64.b64encode(data).decode()
def check_webp(path,verify=False):
    b=path.read_bytes()
    assert b[:4]==b'RIFF' and b[8:16]==b'WEBPVP8 ' and struct.unpack_from('<HH',b,26)==(1200,750), path
    if verify:
        subprocess.run(['dwebp','-quiet',str(path),'-ppm','-o','/dev/null'],check=True)
    return b
def _unfilter_check(raw,w,h,bpp,max_idx,path):
    stride=w*bpp
    out=bytearray(h*stride)
    for y in range(h):
        ft=raw[y*(stride+1)]
        rs=y*(stride+1)+1
        rd=y*stride
        for x in range(stride):
            v=raw[rs+x]
            if ft==0:
                val=v
            elif ft==1:
                val=(v+(out[rd+x-bpp] if x>=bpp else 0))&255
            elif ft==2:
                val=(v+(out[rd-stride+x] if y>0 else 0))&255
            elif ft==3:
                a=out[rd+x-bpp] if x>=bpp else 0
                u=out[rd-stride+x] if y>0 else 0
                val=(v+((a+u)>>1))&255
            else:
                a=out[rd+x-bpp] if x>=bpp else 0
                u=out[rd-stride+x] if y>0 else 0
                c=out[rd-stride+x-bpp] if (y>0 and x>=bpp) else 0
                p=a+u-c
                pa,pb,pc=abs(p-a),abs(p-u),abs(p-c)
                pr=a if (pa<=pb and pa<=pc) else (u if pb<=pc else c)
                val=(v+pr)&255
            out[rd+x]=val
    r=out[0::bpp]
    if bpp>=3:
        assert r==out[1::bpp] and r==out[2::bpp], f'G/B != R in {path}'
    assert max_idx is None or max(r)<max_idx, f'Mask index {max(r)} >= {max_idx} in {path}'
    return bytes(r)
def mask_atlas_png(frames,w=600,h=375):
    raw=b''.join(b'\x00'+fr[y*w:(y+1)*w] for fr in frames for y in range(h))
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    ihdr=struct.pack('>IIBBBBB',w,h*len(frames),8,0,0,0,0)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',ihdr)+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b'')
def read_atlas(path,w=600):
    b=path.read_bytes(); pos=8; idat=bytearray(); hh=None
    while pos<len(b):
        ln,typ=struct.unpack('>I4s',b[pos:pos+8]); data=b[pos+8:pos+8+ln]; pos+=12+ln
        if typ==b'IHDR': ww,hh=struct.unpack('>II',data[:8]); assert ww==w and data[8:10]==b'\x08\x00'
        elif typ==b'IDAT': idat.extend(data)
        elif typ==b'IEND': break
    raw=zlib.decompress(bytes(idat))
    assert len(raw)==hh*(w+1) and all(raw[y*(w+1)]==0 for y in range(hh))
    return b''.join(raw[y*(w+1)+1:(y+1)*(w+1)] for y in range(hh))
def png_r(path):
    """R channel of one 600x375 mask PNG as 225000 bytes (row-major, top row first)."""
    b=path.read_bytes(); pos=8; idat=bytearray(); ct=None
    while pos<len(b):
        ln,typ=struct.unpack('>I4s',b[pos:pos+8]); data=b[pos+8:pos+8+ln]; pos+=12+ln
        if typ==b'IHDR': ct=data[9]
        elif typ==b'IDAT': idat.extend(data)
        elif typ==b'IEND': break
    bpp={0:1,2:3,6:4}[ct]
    return _unfilter_check(zlib.decompress(bytes(idat)),600,375,bpp,None,path)
def check_png(path,verify=False,max_idx=None):
    b=path.read_bytes()
    assert b[:8]==b'\x89PNG\r\n\x1a\n', path
    pos=8; idat=bytearray(); ihdr=None; ended=False
    while pos<len(b):
        ln,typ=struct.unpack('>I4s',b[pos:pos+8])
        data=b[pos+8:pos+8+ln]
        crc,=struct.unpack('>I',b[pos+8+ln:pos+12+ln])
        if verify:
            assert (zlib.crc32(typ+data)&0xffffffff)==crc, f'Bad CRC in {path} ({typ})'
        pos+=12+ln
        if typ==b'IHDR':
            ihdr=struct.unpack('>IIBBBBB',data)
        elif typ==b'IDAT':
            idat.extend(data)
        elif typ==b'IEND':
            ended=True
            break
    assert ended and ihdr is not None, path
    w,h,bd,ct,comp,filt,inter=ihdr
    assert (w,h,bd,comp,filt,inter)==(600,375,8,0,0,0) and ct in (0,2,6), (path,ihdr)
    if verify:
        bpp={0:1,2:3,6:4}[ct]
        raw=zlib.decompress(bytes(idat))
        stride=w*bpp
        assert len(raw)==h*(stride+1), f'Bad IDAT size in {path}'
        assert all(raw[y*(stride+1)]<=4 for y in range(h)), f'Bad PNG filter in {path}'
        if max_idx is not None:
            _unfilter_check(raw,w,h,bpp,max_idx,path)
    return b
def check_masks(s,labels,mask_dir=None,prefix='',verify=False,inline=False):
    d=mask_dir or (MASKS/s)
    man_path=d/('masks.json' if mask_dir else 'manifest.json')
    man=json.loads(man_path.read_text())
    assert (man['scene'],man['width'],man['height'],man['frames'])==(s,600,375,48), (s,man_path)
    valid_ids={l['id'] for l in labels}
    mids=man['ids']
    assert isinstance(mids,list) and len(mids)>=2 and mids[0]=='', (s,'bad ids')
    for mid in mids:
        if mid:
            assert mid in valid_ids, f'Unknown mask id {mid} in {s}'
    groups=man['groups']
    assert isinstance(groups,dict) and groups, (s,'bad groups')
    for gid,idxs in groups.items():
        assert gid in valid_ids, f'Unknown group id {gid} in {s}'
        assert isinstance(idxs,list) and idxs, f'Empty group {gid} in {s}'
        for idx in idxs:
            assert isinstance(idx,int) and not isinstance(idx,bool) and 1<=idx<len(mids) and mids[idx]!='', f'Invalid group index {idx} for {gid} in {s}'
    assert sorted(p.stem for p in d.glob(f'{prefix}[0-9][0-9][0-9].png'))==[f'{prefix}{i:03}' for i in range(48)], (s,d)
    images=[]; total_bytes=man_path.stat().st_size
    for i in range(48):
        p=d/f'{prefix}{i:03}.png'
        b=check_png(p,verify=verify,max_idx=len(mids) if (verify and i in (0,24,47)) else None)
        total_bytes+=len(b)
        if inline:
            images.append(uri(b,'image/png'))
    if verify:
        print(f'{s} masks OK: 48 x 600x375, {len(mids)-1} ids, {len(groups)} groups, {total_bytes} bytes')
    return dict(ids=mids,groups=groups,images=images) if inline else man
def check(s):
    d=TURN/s
    lab=json.loads((d/'labels.json').read_text())
    assert (lab['scene'],lab['width'],lab['height'],lab['frames'],len(lab['data']))==(s,1200,750,48,48)
    ids=[l['id'] for l in lab['labels']]
    assert len(ids)==len(set(ids)) and 0<sum(l['tier']=='key' for l in lab['labels'])<=6
    assert lab['provenance'] and lab['mode'] in ('spin','sweep')
    frames=[]
    assert sorted(p.stem for p in d.glob('*.webp'))==[f'{i:03}' for i in range(48)]
    verify='--verify' in sys.argv
    for i,row in enumerate(lab['data']):
        assert len(row['p'])==len(ids) and all(0<x<1 and 0<y<1 and z>0 and v in (0,1) for x,y,z,v in row['p']), (s,i)
        b=check_webp(d/f'{i:03}.webp',verify=verify)
        frames.append(uri(b))
    assert len(set(frames))==48
    vis=[sum(p[-1] for p in row['p']) for row in lab['data']]
    never=[name for j,name in enumerate(ids) if not any(row['p'][j][3] for row in lab['data'])]
    print(s,'48 unique frames',len(ids),'anchors',vis[0],vis[24],vis[-1],'visible at 0/24/47. Never visible',never)
    if s=='sema':
        assert set(ids)=={'rec'}|{f'r{i}' for i in range(7,37)}
        for row in lab['data']:
            y=lambda name:row['p'][ids.index(name)][1]
            assert y('rec')<y('r7') and y('r36')<y('r7')
    if s=='reta':
        assert set(ids)=={f'{a}_8YW{i}' for i in (3,4,5) for a in ('rec','pep')}|{f'r{i}' for i in range(1,31)}
        for row in lab['data']:
            pt=lambda name:row['p'][ids.index(name)]
            assert pt('r1')[1]>pt('r30')[1]
            assert pt('rec_8YW3')[0]<pt('rec_8YW4')[0]<pt('rec_8YW5')[0]
            for i in (3,4,5):
                assert pt(f'rec_8YW{i}')[1]<pt(f'pep_8YW{i}')[1]
    return dict(lab,name=SCENES[s],images=frames)
def load_template(hero_ref,web=False):
    html=(HERE/'template.html').read_text()
    for tag,path in dict(CSS='style.css',APP='app.js',MATH='math.js',SPORT='sport.js',ARCHIVE='archive.js',RESIDUE='residue.js').items():
        text=(HERE/path).read_text()
        if web and tag=='CSS':
            text=re.sub(r'/\*.*?\*/','',text,flags=re.S)
            text=re.sub(r'\s*([{};,>])\s*',r'\1',text)
            text=re.sub(r':\s+',':',text).replace(';}','}').strip()
        elif web and tag in ('APP','MATH','SPORT','ARCHIVE','RESIDUE'):
            text='\n'.join(l.strip() for l in text.splitlines() if l.strip() and not l.lstrip().startswith('//'))
            text=text.replace(';\n',';').replace(',\n',',')
        html=html.replace('<!--'+tag+'-->',text)
    mark=(HERE/'mark.svg').read_text()
    # Brand marks (Dec 19, after Antigravity's review): header = semi-flat SVG traced from the Blender render
    # (../logo_vial.py); favicon = bold SVG with a dark-teal outline; brand/vial-render.webp is the full render
    # for large placements. The old SVG mark stays as the hidden #identity symbol.
    if web:
        icon_ref,logo_ref,font_ref='vial-favicon.svg','vial-mark.svg','mono.woff2'
    else:
        logo=(HERE/'brand'/'vial-mark.svg').read_bytes(); icon=(HERE/'brand'/'vial-favicon.svg').read_bytes()
        icon_ref,logo_ref=uri(icon,'image/svg+xml'),uri(logo,'image/svg+xml')
        font_ref=uri((ROOT/'mockup/fonts/ibm-plex-mono-400-latin.woff2').read_bytes(),'font/woff2')
    html=html.replace('<!--IDENTITY-->',mark.split('</title>')[1].split('</svg>')[0]).replace('ICON_IMAGE',icon_ref).replace('LOGO_IMAGE',logo_ref)
    return html.replace('HERO_IMAGE',hero_ref).replace('MONO_FONT',font_ref)
def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def verify_web(out_dir,db_meta):
    html=(out_dir/'index.html').read_text()
    for marker in ('HERO_IMAGE','ICON_IMAGE','LOGO_IMAGE','MONO_FONT','/*DATABASE*/'):
        assert marker not in html, f'Unreplaced marker {marker} in web/index.html'
    assert 'data:image/webp;base64' not in html, 'Unexpected embedded WebP in web/index.html'
    assert 'data:image/png;base64' not in html, 'Unexpected embedded PNG in web/index.html'
    for eager in ('<script src="vendor/molstar', '<link rel="stylesheet" href="vendor/molstar', '<script src="live3d.js', '<link rel="stylesheet" href="live3d.css'):
        assert eager not in html, f'Live 3D asset eagerly loaded in web/index.html: {eager}'
    live_bytes=0
    for name in LIVE3D_FILES:
        src=HERE/name; dst=out_dir/name
        assert dst.exists() and sha256(dst)==sha256(src), f'Missing or mismatched {name}'
        live_bytes+=dst.stat().st_size
    ms_bytes=0
    for name in MOLSTAR_FILES:
        src=VENDOR_MOLSTAR/name; dst=out_dir/'vendor'/'molstar'/(served_name(name) if '.' not in name else name)
        assert dst.exists() and sha256(dst)==sha256(src), f'Missing or mismatched vendor/molstar/{name}'
        ms_bytes+=dst.stat().st_size
    st_bytes=0
    for name in STRUCTURE_FILES:
        src=STRUCTURES/name; dst=out_dir/'structures'/served_name(name)
        assert dst.exists() and sha256(dst)==sha256(src), f'Missing or mismatched structures/{name}'
        st_bytes+=dst.stat().st_size
    hero_path=out_dir/'hero.webp'
    assert hero_path.exists()
    hero_b=hero_path.read_bytes()
    assert hero_b[:4]==b'RIFF' and hero_b[8:16]==b'WEBPVP8 '
    subprocess.run(['dwebp','-quiet',str(hero_path),'-ppm','-o','/dev/null'],check=True)
    shared_assets=0
    for name in ('mono.woff2','vial-mark.svg','vial-favicon.svg'):
        p=out_dir/name
        assert p.exists() and name in html, f'Missing asset {name}'
        shared_assets+=p.stat().st_size
    thumbs=0
    for s,meta in db_meta.items():
        sd=out_dir/s
        assert sorted(p.stem for p in sd.glob('*.webp'))==[f'{i:03}' for i in range(48)], s
        hashes=set()
        for i in range(48):
            b=check_webp(sd/f'{i:03}.webp',verify=True)
            hashes.add(hashlib.sha256(b).digest())
        assert len(hashes)==48, f'Duplicate frames in web/{s}'
        lab=json.loads((sd/'labels.json').read_text())
        assert (lab['scene'],lab['width'],lab['height'],lab['frames'],len(lab['data']))==(s,1200,750,48,48)
        man=json.loads((sd/'masks.json').read_text())
        raw=read_atlas(sd/'masks.png')
        assert len(raw)==48*600*375 and max(raw)<len(man['ids']), f'Bad masks.png in web/{s}'
        assert not list(sd.glob('m[0-9]*.png')), f'Stray mask PNGs in web/{s}'
        for i in (0,24,47):
            assert raw[i*225000:(i+1)*225000]==png_r(MASKS/s/f'{i:03}.png'), f'masks.png frame {i} differs in {s}'
        thumb_path=out_dir/meta['thumb']
        assert thumb_path.exists() and meta['thumb'] in html, f'Missing thumb {meta["thumb"]}'
        thumbs+=thumb_path.stat().st_size
    html_bytes=(out_dir/'index.html').stat().st_size
    hero_bytes=hero_path.stat().st_size
    initial=html_bytes+hero_bytes+shared_assets+thumbs
    print(f'web verify OK: index.html={html_bytes} hero.webp={hero_bytes} assets={shared_assets} 9_thumbs={thumbs} total_initial={initial} bytes')
    print(f'web lazy 3D OK: live3d={live_bytes} molstar={ms_bytes} structures={st_bytes} bytes')
    assert initial<=250_000, f'Initial web load {initial} exceeds 250 KB target'
REQUIRED_COLS = ('scene','year','type','pmid','headline_en','headline_es','body_en','body_es')
def check_events(s,events,labels):
    assert len(events)>=2 and events==sorted(events,key=lambda r:r['year']), s
    valid_ids={l['id'] for l in labels}
    for e in events:
        assert len(e)==9 and 'labels' in e, (s,e.get('pmid'))
        assert all(e[c] for c in REQUIRED_COLS) and e['pmid'].isdigit(), (s,e.get('pmid'))
        raw=e['labels']
        if raw:
            linked=[x for x in raw.split('|') if x]
            assert raw=='|'.join(linked) and len(linked)==len(set(linked)), (s,e['pmid'],raw)
            assert all(lid in valid_ids for lid in linked), (s,e['pmid'],raw)
def build_web(source):
    out_dir=HERE/'web'
    out_dir.mkdir(exist_ok=True)
    hero=subprocess.check_output(['cwebp','-quiet','-q','86',str(ROOT/'renders/ghkcu/ghkcu-final.png'),'-o','-'])
    (out_dir/'hero.tmp').write_bytes(hero)
    (out_dir/'hero.tmp').replace(out_dir/'hero.webp')
    shutil.copyfile(ROOT/'mockup/fonts/ibm-plex-mono-400-latin.woff2',out_dir/'mono.woff2')
    shutil.copyfile(HERE/'brand'/'vial-mark.svg',out_dir/'vial-mark.svg')
    shutil.copyfile(HERE/'brand'/'vial-favicon.svg',out_dir/'vial-favicon.svg')
    for name in LIVE3D_FILES:
        shutil.copyfile(HERE/name,out_dir/name)
    ms_out=out_dir/'vendor'/'molstar'
    ms_out.mkdir(parents=True,exist_ok=True)
    for old in ms_out.glob('LICENSE'):
        old.unlink()
    for name in MOLSTAR_FILES:
        shutil.copyfile(VENDOR_MOLSTAR/name,ms_out/served_name(name) if '.' not in name else ms_out/name)
    st_out=out_dir/'structures'
    shutil.rmtree(st_out,ignore_errors=True)
    st_out.mkdir(parents=True,exist_ok=True)
    for name in STRUCTURE_FILES:
        shutil.copyfile(STRUCTURES/name,st_out/served_name(name))
    verify='--verify' in sys.argv
    db_meta={}
    for s in SCENES:
        obj=check(s)
        events=[r for r in source if r['scene']==s]
        check_events(s,events,obj['labels'])
        check_masks(s,obj['labels'],verify=False,inline=False)
        sd=out_dir/s
        sd.mkdir(exist_ok=True)
        for old in list(sd.glob('m[0-9]*.png'))+list(sd.glob('masks.bin')):
            old.unlink()          # masks now ship packed as one masks.png atlas
        src_dir=TURN/s
        mask_dir=MASKS/s
        for i in range(48):
            shutil.copyfile(src_dir/f'{i:03}.webp',sd/f'{i:03}.webp')
        shutil.copyfile(src_dir/'labels.json',sd/'labels.json')
        shutil.copyfile(mask_dir/'manifest.json',sd/'masks.json')
        # One real PNG per compound: 8-bit grayscale atlas, 600 wide x 48*375 tall (frame f = rows f*375..),
        # every row filter 0 so the page can inflate it directly. Keeps the web build under the 512-file limit.
        (sd/'masks.png').write_bytes(mask_atlas_png([png_r(mask_dir/f'{i:03}.png') for i in range(48)]))
        def_f=default_frame(obj['mode'],s)
        db_meta[s]=dict(scene=s,name=SCENES[s],mode=obj['mode'],width=obj['width'],height=obj['height'],
                        frames=obj['frames'],provenance=obj['provenance'],events=events,lazy=True,
                        thumb=f'{s}/{def_f:03}.webp')
    html=load_template('hero.webp',web=True)
    html=html.replace('/*DATABASE*/',json.dumps(db_meta,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
    out=out_dir/'index.html'
    out.with_suffix('.tmp').write_text(html)
    out.with_suffix('.tmp').replace(out)
    html_bytes=out.stat().st_size
    hero_bytes=(out_dir/'hero.webp').stat().st_size
    shared_assets=sum((out_dir/n).stat().st_size for n in ('mono.woff2','vial-mark.svg','vial-favicon.svg'))
    thumbs=sum((out_dir/m['thumb']).stat().st_size for m in db_meta.values())
    print(out,f'{html_bytes} bytes html + {hero_bytes} hero.webp + {shared_assets} assets + {thumbs} thumbs = {html_bytes+hero_bytes+shared_assets+thumbs} bytes initial load')
    if verify:
        verify_web(out_dir,db_meta)
def build():
    partial='--partial' in sys.argv
    web='--web' in sys.argv
    verify='--verify' in sys.argv
    source=list(csv.DictReader((HERE/'milestones.tsv').read_text().splitlines(),delimiter='\t'))
    assert {r['scene'] for r in source}==set(SCENES)
    assert len(set(r['pmid'] for r in source))==len(source)
    if web:
        build_web(source)
        return
    db={}
    for s in SCENES:
        if partial and not (TURN/s/'labels.json').exists(): continue
        obj=check(s)
        obj['events']=[r for r in source if r['scene']==s]
        check_events(s,obj['events'],obj['labels'])
        obj['masks']=check_masks(s,obj['labels'],verify=verify,inline=True)
        db[s]=obj
    hero=subprocess.check_output(['cwebp','-quiet','-q','92',str(ROOT/'renders/ghkcu/ghkcu-final.png'),'-o','-'])
    html=load_template(uri(hero),web=False)
    if verify:
        for forbidden in ('vendor/molstar/molstar.js','molstar.Viewer.create','loadStructureFromUrl'):
            assert forbidden not in html, f'Mol* leaked into offline build: {forbidden}'
    html=html.replace('/*DATABASE*/',json.dumps(db,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
    out=HERE/('partial.html' if partial else 'index.html')
    out.with_suffix('.tmp').write_text(html)
    out.with_suffix('.tmp').replace(out)
    print(out,out.stat().st_size,'bytes',len(db),'compounds',sum(len(x['events']) for x in db.values()),'study entries')
if __name__=='__main__':build()
