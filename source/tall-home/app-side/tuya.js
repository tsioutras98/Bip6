// Tuya cloud client (LSC Smart Connect, Smart Life, Tuya Smart devices).
// Signing: https://developer.tuya.com/en/docs/iot/new-singnature
import { sha256Hex, hmacSha256Hex } from './sha256'
import { hsvToRgb, rgbToHsv } from '../utils/color'

export const REGIONS = {
  eu: 'https://openapi.tuyaeu.com', // Central Europe
  weu: 'https://openapi-weaz.tuyaeu.com', // Western Europe
  us: 'https://openapi.tuyaus.com',
  use: 'https://openapi-ueaz.tuyaus.com',
  cn: 'https://openapi.tuyacn.com',
  in: 'https://openapi.tuyain.com',
}

// Tuya product categories
const LIGHT = ['dj', 'dd', 'fwd', 'xdd', 'dc', 'tgq', 'tgkg', 'tyndj', 'gyd', 'fsd']
const SWITCH = ['kg', 'cz', 'pc', 'tdq', 'ckqdkg', 'qjdcz']
const FAN = ['fs', 'fsd']

let token = null // { value, expires, key }

function firstCode(status, codes) {
  for (const c of codes) if (status.some((s) => s.code === c)) return c
  return null
}

function val(status, code) {
  const s = status.find((x) => x.code === code)
  return s ? s.value : undefined
}

const POWER = ['switch_led', 'switch_1', 'switch', 'switch_led_1', 'switch_fan']
const BRIGHT = [
  ['bright_value_v2', 10, 1000],
  ['bright_value', 25, 255],
  ['bright_value_1', 10, 1000],
]

export function compactDevice(d, status) {
  status = status || d.status || []
  const cat = d.category || ''
  const domain = LIGHT.indexOf(cat) !== -1 ? 'light' : FAN.indexOf(cat) !== -1 ? 'fan' : SWITCH.indexOf(cat) !== -1 ? 'switch' : null
  const power = firstCode(status, POWER)
  const b = BRIGHT.find(([code]) => status.some((s) => s.code === code))
  let pct = 0
  if (b) {
    const v = Number(val(status, b[0])) || 0
    pct = Math.max(1, Math.min(100, Math.round(((v - b[1]) / (b[2] - b[1])) * 99 + 1)))
  }
  // colour: colour_data_v2 {h 0-360, s/v 0-1000} or colour_data {h, s/v 0-255}
  const colourCode = firstCode(status, ['colour_data_v2', 'colour_data'])
  let rgb = null
  if (colourCode && val(status, 'work_mode') === 'colour') {
    try {
      let c = val(status, colourCode)
      if (typeof c === 'string') c = JSON.parse(c)
      const max = colourCode === 'colour_data_v2' ? 1000 : 255
      rgb = hsvToRgb(c.h, c.s / max, 1)
    } catch (e) {}
  }
  return {
    id: d.id,
    name: String(d.name || d.id),
    color: !!colourCode,
    rgb,
    _colour: colourCode,
    domain: domain || (b ? 'light' : 'switch'),
    on: power ? val(status, power) === true : false,
    action: false,
    unavailable: d.online === false,
    dim: !!b,
    pct,
    _power: power,
    _bright: b || null,
    _supported: !!power,
  }
}

export function makeTuya(fetchFn, cfg) {
  const base = REGIONS[cfg.region] || REGIONS.eu

  async function raw(method, path, body, withToken) {
    const t = String(Date.now())
    const bodyStr = body ? JSON.stringify(body) : ''
    const stringToSign = [method, sha256Hex(bodyStr), '', path].join('\n')
    const access = withToken ? token.value : ''
    const sign = hmacSha256Hex(cfg.secret, cfg.id + access + t + stringToSign).toUpperCase()
    const headers = { client_id: cfg.id, sign, t, sign_method: 'HMAC-SHA256', 'Content-Type': 'application/json' }
    if (withToken) headers.access_token = access
    const res = await fetchFn({ url: base + path, method, headers, body: bodyStr || undefined })
    const data = typeof res.body === 'string' ? JSON.parse(res.body) : res.body
    if (!data || !data.success) {
      const code = data && data.code
      const err = new Error('tuya ' + code + ' ' + ((data && data.msg) || ''))
      err.code = code
      throw err
    }
    return data.result
  }

  async function ensureToken() {
    const key = cfg.id + cfg.region
    if (token && token.key === key && token.expires > Date.now() + 60000) return
    const r = await raw('GET', '/v1.0/token?grant_type=1', null, false)
    token = { value: r.access_token, expires: Date.now() + (r.expire_time || 7200) * 1000, key }
  }

  async function api(method, path, body) {
    await ensureToken()
    try {
      return await raw(method, path, body, true)
    } catch (e) {
      if (e.code === 1010 || e.code === 1011) {
        token = null // token expired/invalid: get a new one once
        await ensureToken()
        return raw(method, path, body, true)
      }
      throw e
    }
  }

  async function status(id) {
    return api('GET', `/v1.0/devices/${id}/status`)
  }

  return {
    async listEntities() {
      let devices = []
      let rowKey = ''
      for (let page = 0; page < 5; page++) {
        const q = '/v1.0/iot-01/associated-users/devices?size=100' + (rowKey ? '&last_row_key=' + rowKey : '')
        const r = await api('GET', q)
        devices = devices.concat(r.devices || [])
        if (!r.has_more || !r.last_row_key) break
        rowKey = r.last_row_key
      }
      return devices
        .map((d) => compactDevice(d))
        .filter((e) => e._supported)
        .sort((a, b) => a.domain.localeCompare(b.domain) || a.name.localeCompare(b.name))
    },
    async getEntity(id) {
      const d = await api('GET', `/v1.0/devices/${id}`)
      return compactDevice(d, await status(id))
    },
    async toggle(id) {
      const e = compactDevice({ id, online: true }, await status(id))
      if (!e._power) throw new Error('unsupported')
      await api('POST', `/v1.0/devices/${id}/commands`, { commands: [{ code: e._power, value: !e.on }] })
    },
    async setBrightness(id, pct) {
      const e = compactDevice({ id, online: true }, await status(id))
      pct = Math.max(0, Math.min(100, Math.round(pct)))
      if (pct === 0) return api('POST', `/v1.0/devices/${id}/commands`, { commands: [{ code: e._power, value: false }] })
      const cmds = [{ code: e._power, value: true }]
      if (e._bright) {
        const [code, min, max] = e._bright
        cmds.push({ code, value: Math.round(min + ((pct - 1) / 99) * (max - min)) })
      }
      return api('POST', `/v1.0/devices/${id}/commands`, { commands: cmds })
    },
    async setColor(id, rgb) {
      const st = await status(id)
      const e = compactDevice({ id, online: true }, st)
      if (!e._colour) throw new Error('unsupported')
      if (!rgb) {
        // white
        return api('POST', `/v1.0/devices/${id}/commands`, { commands: [{ code: e._power, value: true }, { code: 'work_mode', value: 'white' }] })
      }
      const hsv = rgbToHsv(rgb)
      const max = e._colour === 'colour_data_v2' ? 1000 : 255
      // keep the current brightness as the colour's brightness
      const v = Math.max(0.1, (e.pct || 100) / 100)
      const value = { h: Math.round(hsv.h), s: Math.round(hsv.s * max), v: Math.round(v * max) }
      return api('POST', `/v1.0/devices/${id}/commands`, {
        commands: [{ code: e._power, value: true }, { code: 'work_mode', value: 'colour' }, { code: e._colour, value }],
      })
    },
  }
}

export function tuyaError(e) {
  const code = e && e.code
  if (code === 1004 || code === 1106 || code === 2009 || code === 1100) return 'token' // bad keys / permission
  if (code === 28841002 || code === 1010) return 'expired'
  if (code !== undefined) return 'http'
  return 'offline'
}

export function tuyaMessage(e) {
  const code = e && e.code
  if (code === 1004) return 'Access Secret is wrong (sign invalid)'
  if (code === 1106 || code === 2009) return 'No permission — check the Access ID and that the project uses the right data center'
  if (code === 28841002) return 'Your Tuya cloud trial expired — extend IoT Core on iot.tuya.com'
  if (code !== undefined) return 'Tuya error ' + code + ': ' + String(e.message).replace(/^tuya \d+ /, '')
  return 'Cannot reach the Tuya cloud'
}
