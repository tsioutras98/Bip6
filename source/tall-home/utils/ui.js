// Shared look: same palette and type as the Tall Type watchface.
import * as hmUI from '@zos/ui'

export const W = 390
export const H = 450
export const C = {
  BG: 0x000000,
  TEXT: 0xc8c8c8,
  DIM: 0x6e6e6e,
  FAINT: 0x333333,
  BAR: 0x5a5a5a,
  ACCENT: 0xff6229,
}
export const FONT_BIG = 'fonts/display.ttf' // Inter Display Medium
export const FONT_SMALL = 'fonts/text.ttf' // Inter Display Regular
export const SMALL = 21
export const COL = [32, 196, 312] // the watchface's three top columns
export const TOP_Y = 30
// visible side margins used everywhere
export const MARGIN_L = 40
export const MARGIN_R = 350
export const BIG_X = 36 // big digits have ~4px side bearing
export const ROW_L = MARGIN_L
export const ROW_R = MARGIN_R
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function setup() {
  try {
    hmUI.setStatusBarVisible(false)
  } catch (e) {}
  hmUI.createWidget(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: W, h: H, color: C.BG })
}

export function text(o) {
  const size = o.size || SMALL
  return hmUI.createWidget(hmUI.widget.TEXT, {
    x: o.x,
    y: o.y,
    w: o.w || W - o.x,
    h: o.h || Math.round(size * 1.3),
    text: String(o.text),
    text_size: size,
    color: o.color === undefined ? C.TEXT : o.color,
    font: o.big ? FONT_BIG : FONT_SMALL,
    align_h: o.align || hmUI.align.LEFT,
    align_v: hmUI.align.TOP,
    text_style: o.wrap ? hmUI.text_style.WRAP : hmUI.text_style.ELLIPSIS, // never marquee-scroll
  })
}

// value over label, like "8213 / Steps" on the watchface
// left column starts at the left margin, middle is centred, right ends at the right margin
export function stat(col, value, label, y) {
  const yy = y || TOP_Y
  const x = col === 0 ? MARGIN_L : col === 1 ? 135 : 230
  const w = col === 0 ? 120 : 120
  const align = col === 0 ? hmUI.align.LEFT : col === 1 ? hmUI.align.CENTER_H : hmUI.align.RIGHT
  text({ x, y: yy, w, text: value, align })
  text({ x, y: yy + 25, w, text: label, color: C.DIM, align })
}

export function rect(x, y, w, h, color, radius) {
  return hmUI.createWidget(hmUI.widget.FILL_RECT, { x, y, w, h, color, radius: radius || 0 })
}

// invisible tap area
export function tap(x, y, w, h, fn) {
  return hmUI.createWidget(hmUI.widget.BUTTON, {
    x, y, w, h, text: '',
    normal_src: 'empty.png',
    press_src: 'empty.png',
    click_func: fn,
  })
}

// text size so `str` fits `maxW` px in the big font (digits ≈ 0.6 em)
export function fitSize(str, maxW, maxSize) {
  const em = String(str).length * 0.6
  return Math.max(40, Math.min(maxSize, Math.floor(maxW / em)))
}

export function pad2(n) {
  return n < 10 ? '0' + n : '' + n
}

export function fmtSteps(n) {
  return n === null || n === undefined ? '–' : String(n)
}

export function bottomPad(y) {
  rect(0, y + 70, W, 1, C.BG)
}
