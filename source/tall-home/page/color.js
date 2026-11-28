// Colour picker: tap or drag on the wheel, the colour is sent when you lift your finger.
// Centre of the wheel = white.
import * as hmUI from '@zos/ui'
import { onGesture, offGesture } from '@zos/interaction'
import { BasePage } from '@zeppos/zml/base-page'
import { setup, text, C, ROW_L, ROW_R } from '../utils/ui'
import { WHEEL, wheelColor, wheelHit, rgbToHsv, rgbToInt } from '../utils/color'

const R = 136 // wheel radius (assets/bip6/wheel.png is 272 x 272)
const CX = 195
const CY = 254

// centre of a segment/ring on screen, for the selection marker
function markerPos(hit) {
  if (hit.white) return [CX, CY]
  const a = ((hit.seg * 360) / WHEEL.segments) * (Math.PI / 180)
  const r = (WHEEL.inner + ((1 - WHEEL.inner) * (hit.ring + 0.5)) / WHEEL.rings) * R
  return [Math.round(CX + r * Math.sin(a)), Math.round(CY - r * Math.cos(a))]
}

// nearest wheel cell for the light's current colour
function hitFor(rgb) {
  if (!rgb) return { white: true }
  const hsv = rgbToHsv(rgb)
  if (hsv.s < 0.12) return { white: true }
  return {
    seg: Math.round(hsv.h / (360 / WHEEL.segments)) % WHEEL.segments,
    ring: Math.max(0, Math.min(WHEEL.rings - 1, Math.round(hsv.s * WHEEL.rings) - 1)),
  }
}

const sameHit = (a, b) => a && b && !!a.white === !!b.white && a.seg === b.seg && a.ring === b.ring

Page(
  BasePage({
    state: { e: null, hit: null, sent: null, dragging: false, dragUntil: 0 },

    onInit(params) {
      try {
        this.state.e = typeof params === 'string' ? JSON.parse(params) : params
      } catch (err) {}
    },

    build() {
      setup()
      const e = this.state.e
      if (!e) return text({ x: ROW_L, y: 200, w: ROW_R - ROW_L, text: 'Light not found', color: C.DIM })

      text({ x: ROW_L, y: 30, w: ROW_R - ROW_L, text: e.name })
      this.status = text({ x: ROW_L, y: 55, w: ROW_R - ROW_L, text: 'Tap or drag to pick', color: C.DIM })

      const wheel = hmUI.createWidget(hmUI.widget.IMG, { x: CX - R, y: CY - R, src: 'wheel.png' })
      // selection marker: black ring + white ring + the colour
      this.mk = [
        hmUI.createWidget(hmUI.widget.CIRCLE, { center_x: CX, center_y: CY, radius: 17, color: 0x000000 }),
        hmUI.createWidget(hmUI.widget.CIRCLE, { center_x: CX, center_y: CY, radius: 14, color: 0xffffff }),
        hmUI.createWidget(hmUI.widget.CIRCLE, { center_x: CX, center_y: CY, radius: 10, color: 0xffffff }),
      ]
      this.state.hit = hitFor(e.rgb)
      this.state.sent = this.state.hit
      this.paint()

      const pick = (info) => {
        if (!info || info.x === undefined) return
        const hit = wheelHit(info.x - CX, info.y - CY, R)
        if (hit && !sameHit(hit, this.state.hit)) {
          this.state.hit = hit
          this.paint()
        }
      }
      ;[wheel, ...this.mk].forEach((w) => {
        w.addEventListener(hmUI.event.CLICK_DOWN, (i) => {
          this.state.dragging = true
          pick(i)
        })
        w.addEventListener(hmUI.event.MOVE, pick)
        w.addEventListener(hmUI.event.CLICK_UP, (i) => {
          pick(i)
          this.state.dragging = false
          this.state.dragUntil = Date.now() + 500
          this.send()
        })
      })
      // no swipe-back while a finger is dragging on the wheel
      onGesture({ callback: () => this.state.dragging || Date.now() < this.state.dragUntil })
    },

    onDestroy() {
      try {
        offGesture()
      } catch (err) {}
    },

    rgb() {
      const h = this.state.hit
      return h.white ? null : wheelColor(h.seg, h.ring)
    },

    paint() {
      const [x, y] = markerPos(this.state.hit)
      const rgb = this.rgb()
      this.mk[0].setProperty(hmUI.prop.MORE, { center_x: x, center_y: y, radius: 17, color: 0x000000 })
      this.mk[1].setProperty(hmUI.prop.MORE, { center_x: x, center_y: y, radius: 14, color: 0xffffff })
      this.mk[2].setProperty(hmUI.prop.MORE, { center_x: x, center_y: y, radius: 10, color: rgb ? rgbToInt(rgb) : 0xffffff })
    },

    send() {
      const hit = this.state.hit
      if (sameHit(hit, this.state.sent)) return
      this.state.sent = hit
      const e = this.state.e
      this.status.setProperty(hmUI.prop.MORE, { text: 'Sending…', color: C.DIM })
      this.request({ method: 'COLOR', params: { id: e.id, rgb: this.rgb() } }, { timeout: 15000 })
        .then((r) => {
          if (r && r.entity) this.status.setProperty(hmUI.prop.MORE, { text: hit.white ? 'White' : 'Color set', color: C.ACCENT })
          else {
            this.state.sent = null
            this.status.setProperty(hmUI.prop.MORE, { text: "Couldn't reach the light", color: C.DIM })
          }
        })
        .catch(() => {
          this.state.sent = null
          this.status.setProperty(hmUI.prop.MORE, { text: 'Phone not connected', color: C.DIM })
        })
    },
  })
)
