// Side service: runs inside the Zepp app on the phone. Forwards watch requests to
// Home Assistant or to the Tuya cloud (LSC Smart Connect / Smart Life lights).
import { BaseSideService, settingsLib } from '@zeppos/zml/base-side'
import * as HA from './ha'
import { makeTuya, tuyaError, tuyaMessage } from './tuya'

const MAX_ON_WATCH = 40
const doFetch = (opts) => fetch(opts)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const get = (k) => String(settingsLib.getItem(k) || '').trim()

function backend() {
  if (get('backend') !== 'ha') {
    const cfg = { id: get('tuya_id'), secret: get('tuya_secret'), region: get('tuya_region') || 'eu' }
    if (!cfg.id || !cfg.secret) return null
    const t = makeTuya(doFetch, cfg)
    return { kind: 'tuya', ...t, error: tuyaError, message: tuyaMessage, defaultFilter: () => true }
  }
  const cfg = { url: HA.cleanUrl(get('ha_url')), token: get('ha_token') }
  if (!cfg.url || !cfg.token) return null
  return {
    kind: 'ha',
    listEntities: () => HA.listEntities(doFetch, cfg),
    getEntity: (id) => HA.getEntity(doFetch, cfg, id),
    toggle: (id) => HA.toggle(doFetch, cfg, id),
    setBrightness: (id, pct) => HA.setBrightness(doFetch, cfg, id, pct),
    error: HA.errorCode,
    message: (e) => {
      const c = HA.errorCode(e)
      return c === 'token' ? 'Token rejected — create a new long-lived token' : c === 'http' ? 'Home Assistant answered with an error (' + e.message + ')' : 'Cannot reach Home Assistant at ' + cfg.url
    },
    defaultFilter: (e) => e.domain === 'light' || e.domain === 'switch',
  }
}

function favourites() {
  try {
    const f = JSON.parse(settingsLib.getItem('favourites') || '[]')
    return Array.isArray(f) ? f : []
  } catch (e) {
    return []
  }
}

const strip = (e) => ({ id: e.id, name: e.name, domain: e.domain, on: e.on, action: e.action, unavailable: e.unavailable, dim: e.dim, pct: e.pct })

// refresh the device list shown on the settings page
async function refreshSettingsList() {
  const b = backend()
  if (!b) {
    settingsLib.setItem('status', get('backend') !== 'ha' ? 'Enter your Tuya Access ID and Access Secret' : 'Enter your Home Assistant address and token')
    return
  }
  settingsLib.setItem('status', 'Connecting…')
  try {
    const all = await b.listEntities()
    settingsLib.setItem('all_entities', JSON.stringify(all.map((e) => ({ id: e.id, name: e.name, domain: e.domain }))))
    settingsLib.setItem('status', 'Connected · ' + all.length + ' devices found' + (b.kind === 'tuya' && !all.length ? ' — link your Smart Life account to the cloud project' : ''))
  } catch (e) {
    settingsLib.setItem('status', b.message(e))
  }
}

async function handle(req) {
  const b = backend()
  if (!b) return { error: 'setup' }
  const p = req.params || {}
  try {
    if (req.method === 'LIST') {
      const all = await b.listEntities()
      const fav = favourites()
      const list = fav.length ? fav.map((id) => all.find((e) => e.id === id)).filter(Boolean) : all.filter(b.defaultFilter)
      return { list: list.slice(0, MAX_ON_WATCH).map(strip) }
    }
    if (req.method === 'TOGGLE') {
      await b.toggle(p.id)
      await wait(b.kind === 'tuya' ? 800 : 400)
      return { entity: strip(await b.getEntity(p.id)) }
    }
    if (req.method === 'BRIGHTNESS') {
      await b.setBrightness(p.id, p.pct)
      await wait(b.kind === 'tuya' ? 800 : 400)
      return { entity: strip(await b.getEntity(p.id)) }
    }
    if (req.method === 'GET') return { entity: strip(await b.getEntity(p.id)) }
    return { error: 'unknown' }
  } catch (e) {
    return { error: b.error(e) }
  }
}

AppSideService(
  BaseSideService({
    onInit() {},
    onRequest(req, res) {
      handle(req)
        .then((result) => res(null, result))
        .catch(() => res(null, { error: 'offline' }))
    },
    onSettingsChange({ key }) {
      if (['backend', 'ha_url', 'ha_token', 'tuya_id', 'tuya_secret', 'tuya_region', 'refresh'].indexOf(key) !== -1) {
        if (key === 'backend') settingsLib.setItem('favourites', '[]')
        refreshSettingsList()
      }
    },
    onRun() {},
    onDestroy() {},
  })
)
