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
    text_style: hmUI.text_style.NONE,
  })
}

// value over label, like "8213 / Steps" on the watchface
export function stat(col, value, label, y, xOverride) {
  const x = xOverride || COL[col]
  const w = col === 2 ? W - x - 10 : 150
  text({ x, y: y || TOP_Y, w, text: value })
  text({ x, y: (y || TOP_Y) + 25, w, text: label, color: C.DIM })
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
