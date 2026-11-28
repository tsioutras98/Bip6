// Colour helpers shared by the watch pages and the phone side.
// h: 0-360, s/v: 0-1, rgb: [r, g, b] 0-255

export function hsvToRgb(h, s, v) {
  h = ((h % 360) + 360) % 360
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
}

export function rgbToHsv(rgb) {
  const [r, g, b] = rgb.map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d) {
    if (max === r) h = 60 * (((g - b) / d) % 6)
    else if (max === g) h = 60 * ((b - r) / d + 2)
    else h = 60 * ((r - g) / d + 4)
  }
  return { h: (h + 360) % 360, s: max ? d / max : 0, v: max }
}

export const rgbToInt = (rgb) => (rgb[0] << 16) | (rgb[1] << 8) | rgb[2]
export const intToRgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255]

// readable text colour on top of a swatch
export const onColor = (rgb) => (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 150 ? 0x000000 : 0xffffff)

// the wheel: 24 hue segments x 5 saturation rings (+ white centre)
export const WHEEL = { segments: 24, rings: 5, inner: 0.24 }

export function wheelColor(seg, ring) {
  const h = seg * (360 / WHEEL.segments)
  const s = (ring + 1) / WHEEL.rings
  return hsvToRgb(h, s, 1)
}

// touch position (relative to wheel centre, radius R) -> {seg, ring} or {white:true} or null
export function wheelHit(dx, dy, R) {
  const r = Math.sqrt(dx * dx + dy * dy) / R
  if (r > 1.08) return null
  if (r < WHEEL.inner) return { white: true }
  let a = (Math.atan2(dx, -dy) * 180) / Math.PI // 0 = top, clockwise
  if (a < 0) a += 360
  const seg = Math.round(a / (360 / WHEEL.segments)) % WHEEL.segments
  const ring = Math.min(WHEEL.rings - 1, Math.floor(((Math.min(r, 1) - WHEEL.inner) / (1 - WHEEL.inner)) * WHEEL.rings))
  return { seg, ring }
}
