// Side service: runs inside the Zepp app on the phone. Combines every connected source
// (LSC / Smart Life via Tuya cloud, Govee cloud, Home Assistant) into one device list.
import { BaseSideService, settingsLib } from '@zeppos/zml/base-side'
import * as HA from './ha'
import { makeTuya, tuyaError, tuyaMessage } from './tuya'
import { makeGovee, goveeError, goveeMessage } from './govee'

const MAX_ON_WATCH = 40
const doFetch = (opts) => fetch(opts)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const get = (k) => String(settingsLib.getItem(k) || '').trim()

// every configured source, keyed by the prefix used in device ids ("tuya:…", "govee:…", "ha:…")
function sources() {
  const out = {}
  const tuya = { id: get('tuya_id'), secret: get('tuya_secret'), region: get('tuya_region') || 'eu' }
  if (tuya.id && tuya.secret) {
    out.tuya = Object.assign(makeTuya(doFetch, tuya), { label: 'LSC / Smart Life', error: tuyaError, message: tuyaMessage, settle: 800 })
  }
  const goveeKey = get('govee_key')
  if (goveeKey) {
    out.govee = Object.assign(makeGovee(doFetch, goveeKey), { label: 'Govee', error: goveeError, message: goveeMessage, settle: 900 })
  }
  const ha = { url: HA.cleanUrl(get('ha_url')), token: get('ha_token') }
  if (ha.url && ha.token) {
    out.ha = {
      label: 'Home Assistant',
      listEntities: () => HA.listEntities(doFetch, ha),
      getEntity: (id) => HA.getEntity(doFetch, ha, id),
      toggle: (id) => HA.toggle(doFetch, ha, id),
      setBrightness: (id, pct) => HA.setBrightness(doFetch, ha, id, pct),
      setColor: (id, rgb) => HA.setColor(doFetch, ha, id, rgb),
      error: HA.errorCode,
      message: (e) => {
        const c = HA.errorCode(e)
        return c === 'token' ? 'Token rejected' : c === 'http' ? 'Error (' + e.message + ')' : 'Cannot reach ' + ha.url
      },
      settle: 400,
    }
  }
  return out
}

function favourites() {
  try {
    const f = JSON.parse(settingsLib.getItem('favourites') || '[]')
    return Array.isArray(f) ? f : []
  } catch (e) {
    return []
  }
}

const strip = (src, e) => ({ id: src + ':' + e.id, name: e.name, domain: e.domain, on: e.on, action: e.action, unavailable: e.unavailable, dim: e.dim, pct: e.pct, color: !!e.color, rgb: e.rgb || null, src })

function route(fullId) {
  const i = fullId.indexOf(':')
  const src = sources()[fullId.slice(0, i)]
  if (!src) throw Object.assign(new Error('setup'), { setup: true })
  return { key: fullId.slice(0, i), src, id: fullId.slice(i + 1) }
}

// all sources in parallel; one failing source doesn't hide the others
async function listAll() {
  const srcs = sources()
  const keys = Object.keys(srcs)
  const results = await Promise.all(keys.map((k) =>
    srcs[k].listEntities().then((list) => ({ k, list: list.map((e) => strip(k, e)) })).catch((err) => ({ k, err }))
  ))
  return { srcs, results }
}

async function refreshSettingsList() {
  if (!Object.keys(sources()).length) {
    settingsLib.setItem('status', 'Add at least one connection above')
    settingsLib.setItem('all_entities', '[]')
    return
  }
  settingsLib.setItem('status', 'Connecting…')
  const { srcs, results } = await listAll()
  const all = []
  const lines = results.map((r) => {
    if (r.err) return srcs[r.k].label + ': ' + srcs[r.k].message(r.err)
    all.push(...r.list)
    return srcs[r.k].label + ': connected · ' + r.list.length + ' devices' + (r.k === 'tuya' && !r.list.length ? ' (link your Smart Life account to the cloud project)' : '')
  })
  settingsLib.setItem('all_entities', JSON.stringify(all.map((e) => ({ id: e.id, name: e.name, domain: e.domain, src: e.src }))))
  settingsLib.setItem('status', lines.join('\n'))
}

async function handle(req) {
  const p = req.params || {}
  if (req.method === 'LIST') {
    const { srcs, results } = await listAll()
    if (!results.length) return { error: 'setup' }
    const ok = results.filter((r) => !r.err)
    if (!ok.length) return { error: srcs[results[0].k].error(results[0].err) }
    const all = [].concat(...ok.map((r) => r.list))
    const fav = favourites()
    const list = fav.length ? fav.map((id) => all.find((e) => e.id === id)).filter(Boolean) : all.filter((e) => e.src !== 'ha' || e.domain === 'light' || e.domain === 'switch')
    const failed = results.filter((r) => r.err).map((r) => srcs[r.k].label)
    return { list: list.slice(0, MAX_ON_WATCH), failed }
  }
  let r
  try {
    r = route(p.id)
  } catch (e) {
    return { error: 'setup' }
  }
  try {
    if (req.method === 'TOGGLE') {
      await r.src.toggle(r.id)
      await wait(r.src.settle)
    } else if (req.method === 'BRIGHTNESS') {
      await r.src.setBrightness(r.id, p.pct)
      await wait(r.src.settle)
    } else if (req.method === 'COLOR') {
      await r.src.setColor(r.id, p.rgb || null)
      await wait(r.src.settle)
    } else if (req.method !== 'GET') return { error: 'unknown' }
    return { entity: strip(r.key, await r.src.getEntity(r.id)) }
  } catch (e) {
    return { error: r.src.error(e) }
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
      if (['ha_url', 'ha_token', 'tuya_id', 'tuya_secret', 'tuya_region', 'govee_key', 'refresh'].indexOf(key) !== -1) refreshSettingsList()
    },
    onRun() {},
    onDestroy() {},
  })
)
