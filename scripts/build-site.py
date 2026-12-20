#!/usr/bin/env python3
"""Build the deployable merged In The Vial site into repo root index.html and assets/.

Reuses validation, WebP/PNG decoding, and mask-atlas packing helpers from
redesign/assets-3d/atelier/build.py. Never modifies redesign/ inputs.

Usage:
    python3 scripts/build-site.py             # build index.html + assets/
    python3 scripts/build-site.py --verify    # build and run full asset/output verification
"""
from pathlib import Path
import csv
import hashlib
import json
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
ATELIER = ROOT / "redesign" / "assets-3d" / "atelier"
SRC = ROOT / "src" / "site"
ASSETS = ROOT / "assets"

# Reuse untouched verification and atlas-packing helpers from the redesign build script.
sys.path.insert(0, str(ATELIER))
import build as ab  # noqa: E402

INITIAL_INDEX_BUDGET = 461_120  # Match live root index.html raw byte size before merge.
CF_MAX_FILE_BYTES = 25 * 1024 * 1024  # Cloudflare Workers static assets per-file limit.

# Real extensions for served structure files (Cloudflare serves .cif/.sdf cleanly).
STRUCTURE_FILES = (
    "7KI0-RP.cif",
    "8YW3-RP.cif",
    "8YW4-RP.cif",
    "8YW5-RP.cif",
    "epitalon.sdf",
    "nad.sdf",
    "SOURCE.txt",
)
MOLSTAR_FILES = ("molstar.js", "molstar.css", "LICENSE", "SOURCE.txt")


def minify_css(text: str) -> str:
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s*([{};,>])\s*", r"\1", text)
    text = re.sub(r":\s+", ":", text)
    return text.replace(";}", "}").strip()


def strip_js_lines(text: str) -> str:
    """Strip blank lines and standalone // comment lines without touching literals."""
    out = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith("//"):
            continue
        out.append(s)
    return "\n".join(out)


def strip_html_whitespace(text: str) -> str:
    """Trim redundant indentation between HTML lines while preserving pre/script content."""
    return "\n".join(l.strip() for l in text.splitlines() if l.strip())


def transform_live3d_js(src_text: str) -> str:
    """Point live3d.js at /assets/ paths with real .cif/.sdf extensions and support
    switching retatrutide complex with an optional target label to focus after reload."""
    out = src_text
    for name in ("7KI0-RP.cif", "8YW3-RP.cif", "8YW4-RP.cif", "8YW5-RP.cif", "epitalon.sdf", "nad.sdf"):
        out = out.replace(f"'structures/{name}.txt'", f"'assets/structures/{name}'")
    out = out.replace("'vendor/molstar/molstar.css'", "'assets/vendor/molstar/molstar.css'")
    out = out.replace("'vendor/molstar/molstar.js'", "'assets/vendor/molstar/molstar.js'")
    out = out.replace("Failed to load vendor/molstar/molstar.js", "Failed to load assets/vendor/molstar/molstar.js")

    old_switch = """    async function switchComplex(code){
      if(disposed||compound!=='reta'||!LIVE3D_MODELS.reta[code]||code===complexCode)return;
      complexCode=code;
      activeLabel='';
      hideTip();"""
    new_switch = """    async function switchComplex(code,nextLabel=''){
      if(disposed||compound!=='reta'||!LIVE3D_MODELS.reta[code])return;
      if(code===complexCode){if(nextLabel)focusLabel(nextLabel);return}
      complexCode=code;
      activeLabel=nextLabel||'';
      hideTip();"""
    assert old_switch in out, "Could not patch switchComplex in live3d.js"
    out = out.replace(old_switch, new_switch, 1)
    return out


def build_assets(verify: bool) -> dict:
    ASSETS.mkdir(exist_ok=True)
    source = list(csv.DictReader((ATELIER / "milestones.tsv").read_text(encoding="utf-8").splitlines(), delimiter="\t"))
    assert {r["scene"] for r in source} == set(ab.SCENES)
    assert len({r["pmid"] for r in source}) == len(source)

    # Compile static ES dictionary (src/site/es-dict.js) to lazy assets/es.json with strict duplicate check
    sys.path.insert(0, str(ROOT / ".claude" / "skills" / "i18n-check"))
    import check_i18n as ci  # noqa: E402
    es_src = (SRC / "es-dict.js").read_text(encoding="utf-8")
    key_list = ci.extract_es_keys(es_src)
    dupes = {k for k in key_list if key_list.count(k) > 1}
    assert not dupes, f"Duplicate keys in src/site/es-dict.js: {sorted(dupes)}"
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as tf:
        tf.write(es_src + "\nconsole.log(JSON.stringify(ES));")
        tp = Path(tf.name)
    try:
        proc = subprocess.run(["node", str(tp)], capture_output=True, text=True, check=True)
    finally:
        tp.unlink(missing_ok=True)
    es_obj = json.loads(proc.stdout)
    (ASSETS / "es.json").write_text(json.dumps(es_obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Hero image (same q=86 WebP conversion as redesign --web build)
    hero = subprocess.check_output(
        ["cwebp", "-quiet", "-q", "86", str(ab.ROOT / "renders" / "ghkcu" / "ghkcu-final.png"), "-o", "-"]
    )
    (ASSETS / "hero.tmp").write_bytes(hero)
    (ASSETS / "hero.tmp").replace(ASSETS / "hero.webp")

    # Brand SVGs
    shutil.copyfile(ATELIER / "brand" / "vial-mark.svg", ASSETS / "vial-mark.svg")
    shutil.copyfile(ATELIER / "brand" / "vial-favicon.svg", ASSETS / "vial-favicon.svg")

    # Lazy live 3D viewer assets
    live_js = transform_live3d_js((ATELIER / "live3d.js").read_text(encoding="utf-8"))
    (ASSETS / "live3d.js").write_text(live_js, encoding="utf-8")
    shutil.copyfile(ATELIER / "live3d.css", ASSETS / "live3d.css")

    # Mol* vendor bundle (MIT, untouched source)
    ms_out = ASSETS / "vendor" / "molstar"
    ms_out.mkdir(parents=True, exist_ok=True)
    for name in MOLSTAR_FILES:
        shutil.copyfile(ab.VENDOR_MOLSTAR / name, ms_out / name)

    # Trimmed structure files served under real extensions (.cif, .sdf, .txt)
    st_out = ASSETS / "structures"
    shutil.rmtree(st_out, ignore_errors=True)
    st_out.mkdir(parents=True, exist_ok=True)
    for name in STRUCTURE_FILES:
        shutil.copyfile(ab.STRUCTURES / name, st_out / name)

    db_meta = {}
    for s in ab.SCENES:
        obj = ab.check(s)
        events = [r for r in source if r["scene"] == s]
        ab.check_events(s, events, obj["labels"])
        ab.check_masks(s, obj["labels"], verify=False, inline=False)
        sd = ASSETS / s
        sd.mkdir(exist_ok=True)
        for old in list(sd.glob("m[0-9]*.png")) + list(sd.glob("masks.bin")):
            old.unlink()
        src_dir = ab.TURN / s
        mask_dir = ab.MASKS / s
        for i in range(48):
            shutil.copyfile(src_dir / f"{i:03}.webp", sd / f"{i:03}.webp")
        shutil.copyfile(src_dir / "labels.json", sd / "labels.json")
        shutil.copyfile(mask_dir / "manifest.json", sd / "masks.json")
        (sd / "masks.png").write_bytes(ab.mask_atlas_png([ab.png_r(mask_dir / f"{i:03}.png") for i in range(48)]))
        def_f = ab.default_frame(obj["mode"], s)
        db_meta[s] = dict(
            scene=s,
            name=ab.SCENES[s],
            mode=obj["mode"],
            width=obj["width"],
            height=obj["height"],
            frames=obj["frames"],
            provenance=obj["provenance"],
            events=events,
            lazy=True,
            thumb=f"assets/{s}/{def_f:03}.webp",
        )
    return db_meta


def build_html(db_meta: dict) -> Path:
    html = (SRC / "template.html").read_text(encoding="utf-8")
    css = minify_css((SRC / "site.css").read_text(encoding="utf-8"))
    views = strip_html_whitespace((SRC / "live-views.html").read_text(encoding="utf-8"))
    tracker_raw = json.dumps(json.loads((ROOT / "tracker.json").read_text(encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

    math_js = strip_js_lines((ATELIER / "math.js").read_text(encoding="utf-8"))
    sport_js = strip_js_lines((ATELIER / "sport.js").read_text(encoding="utf-8"))
    residue_js = strip_js_lines((ATELIER / "residue.js").read_text(encoding="utf-8"))
    app_body = strip_js_lines((SRC / "app.js").read_text(encoding="utf-8"))
    assert app_body.startswith("(function(root){")
    # Put math.js, sport.js, and residue.js inside ITVApp's IIFE so t() and external() resolve.
    app_js = "(function(root){\n" + "\n".join([math_js, sport_js, residue_js]) + "\n" + app_body[len("(function(root){"):]

    # Keep routes.js indentation intact because scripts/build-routes.py matches `\n  ];`
    routes_js = (SRC / "routes.js").read_text(encoding="utf-8")
    dyn_js = strip_js_lines((SRC / "dyn.js").read_text(encoding="utf-8"))
    live_shell_js = strip_js_lines((SRC / "live-app.js").read_text(encoding="utf-8"))

    live_app = (
        "(function(){\n"
        + routes_js + "\n"
        + live_shell_js.replace("/*DYN_BLOCK*/", dyn_js)
        + "\n})();"
    )

    replacements = {
        "<!--CSS-->": css,
        "<!--VIEWS-->": views,
        "<!--TRACKER_DATA-->": tracker_raw,
        "/*DATABASE*/": json.dumps(db_meta, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"),
        "<!--APP-->": app_js,
        "<!--LIVE_APP-->": live_app,
    }
    for marker, val in replacements.items():
        assert marker in html, f"Missing template marker {marker}"
        html = html.replace(marker, val, 1)

    out = ROOT / "index.html"
    tmp = ROOT / "index.html.tmp"
    tmp.write_text(html, encoding="utf-8")
    tmp.replace(out)
    return out


def verify_site(out_html: Path, db_meta: dict) -> None:
    html = out_html.read_text(encoding="utf-8")
    for marker in ("<!--CSS-->", "<!--VIEWS-->", "<!--TRACKER_DATA-->", "/*DATABASE*/", "<!--APP-->", "<!--LIVE_APP-->", "/*DYN_BLOCK*/", "/*ES_BLOCK*/"):
        assert marker not in html, f"Unreplaced marker {marker}"
    assert "data:image/webp;base64" not in html, "Unexpected embedded WebP in index.html"
    assert "data:image/png;base64" not in html, "Unexpected embedded PNG in index.html"
    for eager in (
        '<script src="assets/vendor/molstar',
        '<link rel="stylesheet" href="assets/vendor/molstar',
        '<script src="assets/live3d.js',
        '<link rel="stylesheet" href="assets/live3d.css',
    ):
        assert eager not in html, f"Eager live-3D asset in index.html: {eager}"
    assert 'name="google-site-verification"' in html, "Missing google-site-verification meta tag"
    assert 'content="https://in-the-vial.com/og-image.png"' in html, "Missing og:image meta tag"
    assert "assets/vial-favicon.svg" in html and "assets/vial-mark.svg" in html

    # Verify live3d, Mol*, and structures
    assert (ASSETS / "es.json").exists() and json.loads((ASSETS / "es.json").read_text(encoding="utf-8"))
    assert (ASSETS / "live3d.css").exists() and ab.sha256(ASSETS / "live3d.css") == ab.sha256(ATELIER / "live3d.css")
    live_js = (ASSETS / "live3d.js").read_text(encoding="utf-8")
    assert ".cif.txt" not in live_js and ".sdf.txt" not in live_js, "Stale .txt structure URL in assets/live3d.js"
    for name in STRUCTURE_FILES:
        src = ab.STRUCTURES / name
        dst = ASSETS / "structures" / name
        assert dst.exists() and ab.sha256(dst) == ab.sha256(src), f"Mismatch assets/structures/{name}"
    for name in MOLSTAR_FILES:
        src = ab.VENDOR_MOLSTAR / name
        dst = ASSETS / "vendor" / "molstar" / name
        assert dst.exists() and ab.sha256(dst) == ab.sha256(src), f"Mismatch assets/vendor/molstar/{name}"

    hero = ASSETS / "hero.webp"
    assert hero.exists() and hero.read_bytes()[:4] == b"RIFF" and hero.read_bytes()[8:16] == b"WEBPVP8 "
    subprocess.run(["dwebp", "-quiet", str(hero), "-ppm", "-o", "/dev/null"], check=True)

    thumbs_bytes = 0
    for s, meta in db_meta.items():
        sd = ASSETS / s
        assert sorted(p.stem for p in sd.glob("*.webp")) == [f"{i:03}" for i in range(48)], s
        hashes = set()
        for i in range(48):
            b = ab.check_webp(sd / f"{i:03}.webp", verify=True)
            hashes.add(hashlib.sha256(b).digest())
        assert len(hashes) == 48, f"Duplicate frames in assets/{s}"
        lab = json.loads((sd / "labels.json").read_text(encoding="utf-8"))
        assert (lab["scene"], lab["width"], lab["height"], lab["frames"], len(lab["data"])) == (s, 1200, 750, 48, 48)
        man = json.loads((sd / "masks.json").read_text(encoding="utf-8"))
        raw = ab.read_atlas(sd / "masks.png")
        assert len(raw) == 48 * 600 * 375 and max(raw) < len(man["ids"]), f"Bad masks.png in assets/{s}"
        assert not list(sd.glob("m[0-9]*.png")), f"Stray mask PNGs in assets/{s}"
        for i in (0, 24, 47):
            assert raw[i * 225000 : (i + 1) * 225000] == ab.png_r(ab.MASKS / s / f"{i:03}.png"), f"masks.png frame {i} differs in {s}"
        tp = ROOT / meta["thumb"]
        assert tp.exists(), f"Missing thumb {tp}"
        thumbs_bytes += tp.stat().st_size

    # Verify Cloudflare per-file limit
    all_assets = [p for p in ASSETS.rglob("*") if p.is_file()]
    max_file = max(all_assets, key=lambda p: p.stat().st_size)
    assert max_file.stat().st_size <= CF_MAX_FILE_BYTES, f"File exceeds 25 MiB: {max_file}"

    idx_bytes = out_html.stat().st_size
    hero_bytes = hero.stat().st_size
    brand_bytes = (ASSETS / "vial-mark.svg").stat().st_size + (ASSETS / "vial-favicon.svg").stat().st_size
    print(f"site verify OK: index.html={idx_bytes} bytes (budget={INITIAL_INDEX_BUDGET})")
    print(f"  hero.webp={hero_bytes} brand_svgs={brand_bytes} 9_thumbs={thumbs_bytes} sum={idx_bytes + hero_bytes + brand_bytes + thumbs_bytes}")
    print(f"  assets/ files={len(all_assets)} largest={max_file.relative_to(ROOT)} ({max_file.stat().st_size} bytes)")
    assert idx_bytes <= INITIAL_INDEX_BUDGET, f"index.html ({idx_bytes} bytes) exceeds {INITIAL_INDEX_BUDGET}-byte budget"


def main():
    verify = "--verify" in sys.argv
    fast = "--html-only" in sys.argv
    if fast and (ASSETS / "es.json").exists():
        # Rebuild only index.html + assets/es.json + assets/live3d.js without re-packing 9 mask atlases
        source = list(csv.DictReader((ATELIER / "milestones.tsv").read_text(encoding="utf-8").splitlines(), delimiter="\t"))
        sys.path.insert(0, str(ROOT / ".claude" / "skills" / "i18n-check"))
        import check_i18n as ci  # noqa: E402
        es_src = (SRC / "es-dict.js").read_text(encoding="utf-8")
        key_list = ci.extract_es_keys(es_src)
        dupes = {k for k in key_list if key_list.count(k) > 1}
        assert not dupes, f"Duplicate keys in src/site/es-dict.js: {sorted(dupes)}"
        import tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as tf:
            tf.write(es_src + "\nconsole.log(JSON.stringify(ES));")
            tp = Path(tf.name)
        try:
            proc = subprocess.run(["node", str(tp)], capture_output=True, text=True, check=True)
        finally:
            tp.unlink(missing_ok=True)
        (ASSETS / "es.json").write_text(json.dumps(json.loads(proc.stdout), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        live_js = transform_live3d_js((ATELIER / "live3d.js").read_text(encoding="utf-8"))
        (ASSETS / "live3d.js").write_text(live_js, encoding="utf-8")
        shutil.copyfile(ATELIER / "live3d.css", ASSETS / "live3d.css")
        db_meta = {}
        for s in ab.SCENES:
            lab = json.loads((ASSETS / s / "labels.json").read_text(encoding="utf-8"))
            events = [r for r in source if r["scene"] == s]
            def_f = ab.default_frame(lab["mode"], s)
            db_meta[s] = dict(scene=s, name=ab.SCENES[s], mode=lab["mode"], width=lab["width"], height=lab["height"],
                              frames=lab["frames"], provenance=lab["provenance"], events=events, lazy=True,
                              thumb=f"assets/{s}/{def_f:03}.webp")
        out = build_html(db_meta)
        print(f"rebuilt {out.name} ({out.stat().st_size} bytes) + assets/es.json ({(ASSETS / 'es.json').stat().st_size} bytes)")
        return
    db_meta = build_assets(verify=verify)
    out = build_html(db_meta)
    print(f"built {out.name} ({out.stat().st_size} bytes) + assets/ ({sum(1 for p in ASSETS.rglob('*') if p.is_file())} files)")
    if verify:
        verify_site(out, db_meta)


if __name__ == "__main__":
    main()
