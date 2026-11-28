// Govee cloud client (Govee Developer API v1). Key: Govee Home app → Profile → Settings → Apply for API Key.
// Docs: https://developer.govee.com/reference
const BASE = 'https://openapi.api.govee.com/router/api/v1'
const ON_OFF = 'devices.capabilities.on_off'
const RANGE = 'devices.capabilities.range'
const COLOR = 'devices.capabilities.color_setting'
import { rgbToInt, intToRgb } from '../utils/color'

let rid = 0
const requestId = () => 'tallhome-' + Date.now() + '-' + rid++

export function makeGovee(fetchFn, key) {
  async function call(method, path, payload) {
    const res = await fetchFn({
      url: BASE + path,
      method,
      headers: { 'Govee-API-Key': key, 'Content-Type': 'application/json' },
      body: payload ? JSON.stringify({ requestId: requestId(), payload }) : undefined,
    })
    const status = res && (res.status || res.statusCode)
    const data = typeof res.body === 'string' && res.body.length ? JSON.parse(res.body) : res.body
    const code = (data && data.code) || status
    if (status === 401 || code === 401) throw Object.assign(new Error('govee 401'), { code: 401 })
    if (status === 429 || code === 429) throw Object.assign(new Error('govee 429'), { code: 429 })
    if (code && code !== 200) throw Object.assign(new Error('govee ' + code + ' ' + ((data && (data.msg || data.message)) || '')), { code })
    return data
  }

  // device id on the watch = sku|mac
  const split = (id) => {
    const i = id.indexOf('|')
    return { sku: id.slice(0, i), device: id.slice(i + 1) }
  }

  let meta = {} // id -> {name, type, caps}

  async function devices() {
    const r = await call('GET', '/user/devices')
    const list = (r && r.data) || []
    meta = {}
    list.forEach((d) => {
      meta[d.sku + '|' + d.device] = { name: d.deviceName || d.sku, type: d.type || '', caps: d.capabilities || [] }
    })
    return list
  }

  function hasCap(m, instance) {
    return !!(m && m.caps.some((c) => c.instance === instance))
  }

  async function state(id) {
    const { sku, device } = split(id)
    const r = await call('POST', '/device/state', { sku, device })
    const caps = (r && r.payload && r.payload.capabilities) || []
    const get = (inst) => {
      const c = caps.find((x) => x.instance === inst)
      return c && c.state ? c.state.value : undefined
    }
    const m = meta[id] || { name: sku, type: '', caps: [] }
    const online = get('online')
    const bright = get('brightness')
    const colorInt = get('colorRgb')
    const isLight = /light/i.test(m.type) || hasCap(m, 'brightness')
    return {
      id,
      name: m.name,
      domain: isLight ? 'light' : /socket|plug/i.test(m.type) ? 'switch' : /fan|heater|purifier|humidifier/i.test(m.type) ? 'fan' : 'switch',
      on: get('powerSwitch') === 1 || get('powerSwitch') === true,
      action: false,
      unavailable: online === false,
      dim: hasCap(m, 'brightness'),
      color: hasCap(m, 'colorRgb'),
      rgb: typeof colorInt === 'number' && colorInt > 0 && !(get('colorTemperatureK') > 0) ? intToRgb(colorInt) : null,
      pct: typeof bright === 'number' ? Math.max(1, Math.min(100, Math.round(bright))) : 0,
    }
  }

  async function control(id, type, instance, value) {
    const { sku, device } = split(id)
    return call('POST', '/device/control', { sku, device, capability: { type, instance, value } })
  }

  return {
    async listEntities() {
      const list = await devices()
      const ids = list.filter((d) => (d.capabilities || []).some((c) => c.instance === 'powerSwitch')).map((d) => d.sku + '|' + d.device)
      const out = await Promise.all(ids.map((id) => state(id).catch(() => Object.assign({}, { id, name: meta[id].name, domain: 'light', on: false, action: false, unavailable: true, dim: false, pct: 0 }))))
      return out.sort((a, b) => a.name.localeCompare(b.name))
    },
    async getEntity(id) {
      if (!meta[id]) await devices()
      return state(id)
    },
    async toggle(id) {
      if (!meta[id]) await devices()
      const s = await state(id)
      await control(id, ON_OFF, 'powerSwitch', s.on ? 0 : 1)
    },
    async setBrightness(id, pct) {
      pct = Math.max(0, Math.min(100, Math.round(pct)))
      if (pct === 0) return control(id, ON_OFF, 'powerSwitch', 0)
      await control(id, ON_OFF, 'powerSwitch', 1)
      return control(id, RANGE, 'brightness', pct)
    },
    async setColor(id, rgb) {
      if (!meta[id]) await devices()
      await control(id, ON_OFF, 'powerSwitch', 1)
      if (!rgb) {
        const m = meta[id]
        const ct = m && m.caps.find((c) => c.instance === 'colorTemperatureK')
        if (ct) {
          const r = (ct.parameters && ct.parameters.range) || { min: 2700, max: 6500 }
          return control(id, COLOR, 'colorTemperatureK', Math.max(r.min, Math.min(r.max, 4000)))
        }
        return control(id, COLOR, 'colorRgb', rgbToInt([255, 255, 255]))
      }
      return control(id, COLOR, 'colorRgb', rgbToInt(rgb))
    },
  }
}

export function goveeMessage(e) {
  const code = e && e.code
  if (code === 401) return 'Govee API key rejected'
  if (code === 429) return 'Govee rate limit reached — try again later'
  if (code !== undefined) return 'Govee error: ' + String(e.message).replace(/^govee /, '')
  return 'Cannot reach the Govee cloud'
}

export function goveeError(e) {
  const code = e && e.code
  if (code === 401) return 'token'
  if (code !== undefined) return 'http'
  return 'offline'
}
