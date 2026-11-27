# Tall Type — Amazfit Bip 6 watchface

Big stacked typography: hour on the left, a column of previous / current / next minute
on the right (the previous minute is cropped under the data row).
Top row: steps · heart rate · day + weekday. Bottom: the orange dot shows battery (left = low, right = full).
AOD shows hour + minute only.

## Install (developer mode)
1. Zepp app → Profile → Settings → About → tap the Zepp logo 7× to enable Developer Mode.
2. On a computer: `npm i -g @zeppos/zeus-cli`, then in this folder `zeus login` and `zeus preview`.
3. Zepp app → Profile → Developer Mode → scan the QR. The face installs over Bluetooth.

Alternative: put `tall-type.zpk` somewhere public (e.g. a GitHub repo) and scan a QR code of
`watchface://raw.githubusercontent.com/<you>/<repo>/<branch>/tall-type.zpk` in Developer Mode.

## Edit
- Art / sizes / colors: `gen_assets.py` (then `python3 gen_assets.py && python3 render_preview.py`)
- Layout: constants at the top of `watchface/index.js` (keep `render_preview.py` in sync)
- Rebuild: `zeus build` → `dist/*.zab`
