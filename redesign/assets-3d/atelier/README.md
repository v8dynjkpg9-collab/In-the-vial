# In The Vial · local design review

Open **index.html** directly in a browser. It is a self-contained review build with English and Spanish text, local fonts, the 64-sample crystal still, nine 48-frame turntables, source links and a unit calculator. Network access is needed only when opening references. The file contains rendered views and projected label anchors. No raw crystal data are bundled.

## What to try

- Select **Cu²⁺** on the homepage. Open the 2006 paper from the comparison of self-reported skin quality with evaluator findings.
- Open **Timeline** for the full chronology. Filter the entries by evidence type. Select a headline to open that compound's timeline. Use the previous and next buttons, the year links, arrow keys, Home or End. Dates are publication years, so distinct studies may share the same year.
- Open **Library**, choose a structure and drag horizontally, or use the angle slider. The view tracks an anchor through the turn. The selected marker is copper. A dashed circle indicates an obscured selection. Nearby pins are suppressed to protect legibility. The label list remains available. Try the guided tour and 2× magnification.
- The CJC-1295 sequence runs right, left, right. The capsule marks the DAC modification. For retatrutide, the strip uses the visible portion of the left complex. NAD⁺ uses chemical groups instead of residues.
- Switch to **ES** from a selected study, label or calculated result. Check that the content and units travel with the selection.
- The calculator starts blank. It uses labelled mass, final solution volume and a supplied amount. It clears previous numbers on incomplete, invalid and out-of-range input. It stores no values. Use it for arithmetic only.

## Review boundary

This preview is isolated from the public clone. It demonstrates the homepage, research library, evidence scale, molecular viewer, sport notes, timelines and calculator. The existing full toolkit, regulatory tracker, correction pages and publishing infrastructure stay in the site clone. The preview contains no copied deployment scripts, newsletter signup or analytics.

The clock on the sports notes is **2026**. Refresh before publishing. The study list is curated. Open checks and source notes are in the sibling evidence-trail directory at the workspace root. The private CCDC source must remain in its original local location.

## Rebuild and checks

From this directory run `python3 build.py --verify` and `node test.cjs`. Both are offline. The first command needs the existing turntables, cwebp and dwebp. The second runs both languages against the actual scripts embedded in the generated HTML using a simulated DOM. It does not validate CSS layout or real screen-reader output. The archived design is in ../mockup.

The QA utility `python3 ../review-dec19/quality.py ../renders/turn/{ghkcu,sema,reta,bpc,tb5,cjc,epi,ipa,nad}` scans luminance. For the label check sheets, run the same Node test with QA_IMAGES set to a short file stem and sharp available on NODE_PATH. Review images are written under ../review-dec19. No software installation is needed in the current workspace.
