# Bip6 — Tall Type watchface

Big stacked-type watchface for the Amazfit Bip 6, with a rolling minute column.

<img src="qr/preview.png" width="260">

## Install
Zepp app → your Bip 6 → Developer Mode → **+ → Scan**, then scan from another screen:

| Release build (recommended) | Preview build |
|---|---|
| <img src="qr/tall-type-release-qr.png" width="220"> | <img src="qr/tall-type-preview-qr.png" width="220"> |

## Files
- `tall-type-release.zpk` / `tall-type.zpk` – installable packages
- `source/tall-type/` – project source (Zepp OS, build with `zeus build`)

---

# Tall Log — steps & workout history app

Mini app in the same style: today's steps and last workout on the home screen, tap for the
7-day step chart + daily list, or your workout history with VO2 max, training load and recovery.
Tap a workout to see its kcal (estimated from the watch's calorie total, sampled every 10 minutes).

<img src="qr/tall-log-preview.png" width="700">

**Install:** Developer Mode → **Mini App** tab → **+ → Scan**:

<img src="qr/tall-log-qr.png" width="220">

Then open **Tall Log** from the watch's app list once — it starts logging steps every hour in the background.
Step history builds up from the day it's installed (the watch only gives apps today's count).
Source: `source/tall-log/`.

---

# Dot Matrix watchface

Orange hour, white minutes, heart-rate and step rings (orange ticks = progress to your step goal),
battery on top, temperature + weather at the bottom — all drawn in dots.

<img src="qr/dot-matrix-preview.png" width="260">

**Install:** Developer Mode → **Watch Face** tab → **+ → Scan**:

<img src="qr/dot-matrix-qr.png" width="220">

Source: `source/dot-matrix/`.

---

# Tall Home — lights & plugs

Controls **LSC Smart Connect / Smart Life / Tuya** and **Govee** devices in one list (plus optional **Home Assistant**).
Tap a row to toggle; tap a light's % and slide left/right to dim; tap C for the colour wheel. Talks to the cloud through the Zepp app on your phone.

<img src="qr/tall-home-preview.png" width="700">

**Install:** Developer Mode → **Mini App** tab → **+ → Scan**:

<img src="qr/tall-home-qr.png" width="220">

**Set up (LSC lights):** move the lights to the Smart Life app, create a free Cloud project on
iot.tuya.com, link your Smart Life account (Devices → Link App Account → scan with Smart Life), then
enter the project's Access ID + Access Secret in Zepp app → Tall Home → Settings.

**Set up (Govee):** Govee Home app → Profile → Settings → Apply for API Key; paste the emailed key in Tall Home → Settings.
Source: `source/tall-home/` (`npm install` before `zeus build`).
