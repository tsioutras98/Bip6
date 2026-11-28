// Home Assistant REST client used by the side service (runs in the Zepp app on the phone).
// Docs: https://developers.home-assistant.io/docs/api/rest/

export const DOMAINS = ['light', 'switch', 'fan', 'input_boolean', 'scene', 'script']
const ACTION_ONLY = ['scene', 'script']

export function cleanUrl(url) {
  let u = String(url || '').trim()
  if (!u) return ''
  if (!/^https?:\/\//i.test(u)) u = 'http://' + u
  return u.replace(/\/+$/, '')
}

async function call(fetchFn, cfg, method, path, body) {
  const res = await fetchFn({
    url: cfg.url + path,
    method,
    headers: {
      Authorization: 'Bearer ' + cfg.token,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const status = res && (res.status || res.statusCode)
  if (status === 401 || status === 403) throw new Error('token')
  if (status && status >= 400) throw new Error('http ' + status)
  const data = res && res.body
  return typeof data === 'string' && data.length ? JSON.parse(data) : data
}

// compact entity for the watch
export function compact(s) {
  const domain = s.entity_id.split('.')[0]
  const a = s.attributes || {}
  const modes = a.supported_color_modes || []
  const dimmable = domain === 'light' && (a.brightness !== undefined || modes.some((m) => m !== 'onoff'))
  const colorModes = ['hs', 'rgb', 'rgbw', 'rgbww', 'xy']
  const color = domain === 'light' && modes.some((m) => colorModes.indexOf(m) !== -1)
  const rgb = color && s.state === 'on' && a.color_mode !== 'color_temp' && Array.isArray(a.rgb_color) ? a.rgb_color : null
  return {
    id: s.entity_id,
    color,
    rgb,
    name: String(a.friendly_name || s.entity_id.split('.')[1].replace(/_/g, ' ')),
    domain,
    on: s.state === 'on',
    action: ACTION_ONLY.indexOf(domain) !== -1,
    unavailable: s.state === 'unavailable',
    dim: dimmable,
    pct: a.brightness ? Math.round((a.brightness / 255) * 100) : 0,
  }
}

export async function listEntities(fetchFn, cfg) {
  const states = await call(fetchFn, cfg, 'GET', '/api/states')
  return (Array.isArray(states) ? states : [])
    .filter((s) => DOMAINS.indexOf(s.entity_id.split('.')[0]) !== -1)
    .map(compact)
    .sort((a, b) => DOMAINS.indexOf(a.domain) - DOMAINS.indexOf(b.domain) || a.name.localeCompare(b.name))
}

export async function getEntity(fetchFn, cfg, id) {
  return compact(await call(fetchFn, cfg, 'GET', '/api/states/' + id))
}

export async function toggle(fetchFn, cfg, id) {
  const domain = id.split('.')[0]
  const service = ACTION_ONLY.indexOf(domain) !== -1 ? 'turn_on' : 'toggle'
  await call(fetchFn, cfg, 'POST', `/api/services/${domain}/${service}`, { entity_id: id })
}

export async function setBrightness(fetchFn, cfg, id, pct) {
  pct = Math.max(0, Math.min(100, Math.round(pct)))
  if (pct === 0) return call(fetchFn, cfg, 'POST', '/api/services/light/turn_off', { entity_id: id })
  return call(fetchFn, cfg, 'POST', '/api/services/light/turn_on', { entity_id: id, brightness_pct: pct })
}

export async function setColor(fetchFn, cfg, id, rgb) {
  const body = rgb ? { entity_id: id, rgb_color: rgb } : { entity_id: id, color_temp_kelvin: 4000 }
  return call(fetchFn, cfg, 'POST', '/api/services/light/turn_on', body)
}

export function errorCode(e) {
  const m = String((e && e.message) || e)
  if (m === 'token') return 'token'
  if (m.indexOf('http') === 0) return 'http'
  return 'offline'
}
