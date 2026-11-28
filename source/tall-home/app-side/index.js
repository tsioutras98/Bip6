// Side service: runs inside the Zepp app on the phone and forwards watch requests to Home Assistant.
import { BaseSideService, settingsLib } from '@zeppos/zml/base-side'
import { cleanUrl, listEntities, getEntity, toggle, setBrightness, errorCode } from './ha'

const MAX_ON_WATCH = 40

function config() {
  return { url: cleanUrl(settingsLib.getItem('ha_url')), token: String(settingsLib.getItem('ha_token') || '').trim() }
}

function favourites() {
  try {
    const f = JSON.parse(settingsLib.getItem('favourites') || '[]')
    return Array.isArray(f) ? f : []
  } catch (e) {
    return []
  }
}

const doFetch = (opts) => fetch(opts)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// refresh the device list shown on the settings page
async function refreshSettingsList() {
  const cfg = config()
  if (!cfg.url || !cfg.token) {
    settingsLib.setItem('status', 'Enter your Home Assistant address and token')
    return
  }
  settingsLib.setItem('status', 'Connecting…')
  try {
    const all = await listEntities(doFetch, cfg)
    settingsLib.setItem('all_entities', JSON.stringify(all.map((e) => ({ id: e.id, name: e.name, domain: e.domain }))))
    settingsLib.setItem('status', 'Connected · ' + all.length + ' devices found')
  } catch (e) {
    const code = errorCode(e)
    settingsLib.setItem('status', code === 'token' ? 'Token rejected — create a new long-lived token' : code === 'http' ? 'Home Assistant answered with an error (' + e.message + ')' : 'Cannot reach Home Assistant at ' + cfg.url)
  }
}

async function handle(req) {
  const cfg = config()
  if (!cfg.url || !cfg.token) return { error: 'setup' }
  const p = req.params || {}
  if (req.method === 'LIST') {
    const all = await listEntities(doFetch, cfg)
    const fav = favourites()
    const list = fav.length ? fav.map((id) => all.find((e) => e.id === id)).filter(Boolean) : all.filter((e) => e.domain === 'light' || e.domain === 'switch')
    return { list: list.slice(0, MAX_ON_WATCH) }
  }
  if (req.method === 'TOGGLE') {
    await toggle(doFetch, cfg, p.id)
    await wait(400)
    return { entity: await getEntity(doFetch, cfg, p.id) }
  }
  if (req.method === 'BRIGHTNESS') {
    await setBrightness(doFetch, cfg, p.id, p.pct)
    await wait(400)
    return { entity: await getEntity(doFetch, cfg, p.id) }
  }
  if (req.method === 'GET') {
    return { entity: await getEntity(doFetch, cfg, p.id) }
  }
  return { error: 'unknown' }
}

AppSideService(
  BaseSideService({
    onInit() {},
    onRequest(req, res) {
      handle(req)
        .then((result) => res(null, result))
        .catch((e) => res(null, { error: errorCode(e) }))
    },
    onSettingsChange({ key }) {
      if (key === 'ha_url' || key === 'ha_token' || key === 'refresh') refreshSettingsList()
    },
    onRun() {},
    onDestroy() {},
  })
)
