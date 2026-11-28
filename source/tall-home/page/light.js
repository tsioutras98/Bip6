// One dimmable light: big brightness %, drag the slider left/right to dim, on/off button.
import * as hmUI from '@zos/ui'
import { push } from '@zos/router'
import { onGesture, offGesture, GESTURE_LEFT, GESTURE_RIGHT } from '@zos/interaction'
import { BasePage } from '@zeppos/zml/base-page'
import { setup, text, rect, C, ROW_L, ROW_R } from '../utils/ui'

// slider geometry
const TRACK = { x: ROW_L, y: 284, w: ROW_R - ROW_L, h: 60 }
const KNOB = TRACK.h // fill never narrower than a circle
const PX_PER_PCT = 3.1 // dragging the full track width = 100%

Page(
  BasePage({
    state: { e: null, pct: 0, on: false, timer: null, drag: null, dragUntil: 0 },

    onInit(params) {
      try {
        this.state.e = typeof params === 'string' ? JSON.parse(params) : params
      } catch (err) {}
      const e = this.state.e || {}
      this.state.on = !!e.on
      this.state.pct = e.on ? e.pct || 100 : 0
    },

    build() {
      setup()
      const e = this.state.e
      if (!e) return text({ x: ROW_L, y: 200, w: ROW_R - ROW_L, text: 'Light not found', color: C.DIM })

      text({ x: ROW_L, y: 30, w: ROW_R - ROW_L, text: e.name })
      text({ x: ROW_L, y: 55, w: 200, text: 'Brightness', color: C.DIM })

      this.big = text({ x: 36, y: 86, w: 314, h: 160, text: '', size: 132, big: true })
      this.sub = text({ x: ROW_L, y: 238, w: ROW_R - ROW_L, text: '', color: C.DIM })

      // ---- slider: drag anywhere on it, left = dimmer, right = brighter ----
      const bg = rect(TRACK.x, TRACK.y, TRACK.w, TRACK.h, 0x1e1e1e, TRACK.h / 2)
      this.fill = rect(TRACK.x, TRACK.y, KNOB, TRACK.h, C.ACCENT, TRACK.h / 2)
      this.hint = text({ x: TRACK.x, y: TRACK.y + 17, w: TRACK.w, text: '‹  slide  ›', color: C.DIM, align: hmUI.align.CENTER_H })
      ;[bg, this.fill, this.hint].forEach((w) => {
        w.addEventListener(hmUI.event.CLICK_DOWN, (i) => this.dragStart(i))
        w.addEventListener(hmUI.event.MOVE, (i) => this.dragMove(i))
        w.addEventListener(hmUI.event.CLICK_UP, () => this.dragEnd())
      })
      // swiping right normally goes back: block it only while the slider is being dragged
      onGesture({
        callback: (ev) => (ev === GESTURE_LEFT || ev === GESTURE_RIGHT) && (this.state.drag !== null || Date.now() < this.state.dragUntil),
      })

      // bottom row: on/off (2/3) + colour (1/3, always white) for colour lights
      const hasColor = !!e.color
      const GAP = 10
      const colorW = hasColor ? Math.round((ROW_R - ROW_L - GAP) / 3) : 0
      this.power = hmUI.createWidget(hmUI.widget.BUTTON, {
        x: ROW_L, y: 360, w: ROW_R - ROW_L - (hasColor ? colorW + GAP : 0), h: 58, radius: 29, text: '', text_size: 24,
        normal_color: C.ACCENT, press_color: 0xb8401f, color: 0x000000,
        click_func: () => this.setPct(this.state.on ? 0 : Math.max(this.state.pct, 50), true),
      })
      if (hasColor) {
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x: ROW_R - colorW, y: 360, w: colorW, h: 58, radius: 29, text: 'C', text_size: 26,
          normal_color: 0xffffff, press_color: 0xbbbbbb, color: 0x000000,
          click_func: () => push({ url: 'page/color', params: JSON.stringify({ id: e.id, name: e.name, rgb: e.rgb || null }) }),
        })
      }
      this.paint()
    },

    onDestroy() {
      try {
        offGesture()
      } catch (e) {}
    },

    dragStart(info) {
      this.state.drag = { x: info.x, pct: this.state.on ? this.state.pct : 0 }
    },

    dragMove(info) {
      const d = this.state.drag
      if (!d || info.x === undefined) return
      const pct = Math.round(Math.max(0, Math.min(100, d.pct + (info.x - d.x) / PX_PER_PCT)))
      if (pct !== (this.state.on ? this.state.pct : 0)) this.setPct(pct)
    },

    dragEnd() {
      if (!this.state.drag) return
      this.state.drag = null
      this.state.dragUntil = Date.now() + 500
      if (this.state.timer) {
        clearTimeout(this.state.timer)
        this.state.timer = setTimeout(() => this.send(), 0) // send right away on release
      }
    },

    paint(pending) {
      const { on, pct } = this.state
      this.big.setProperty(hmUI.prop.MORE, { text: on ? pct + '%' : 'Off', color: on ? C.ACCENT : C.DIM })
      const w = on ? Math.round(KNOB + ((TRACK.w - KNOB) * pct) / 100) : 0
      this.fill.setProperty(hmUI.prop.MORE, { x: TRACK.x, y: TRACK.y, w: Math.max(1, w), h: TRACK.h })
      this.fill.setProperty(hmUI.prop.VISIBLE, on)
      this.hint.setProperty(hmUI.prop.MORE, { color: on && pct > 45 ? 0x000000 : C.DIM })
      this.sub.setProperty(hmUI.prop.TEXT, pending ? 'Sending…' : on ? 'On' : 'Off')
      this.power.setProperty(hmUI.prop.MORE, {
        text: on ? 'Turn off' : 'Turn on',
        normal_color: on ? 0x1e1e1e : C.ACCENT,
        press_color: on ? 0x3a3a3a : 0xb8401f,
        color: on ? C.TEXT : 0x000000,
      })
    },

    // update the screen at once; send to Home Assistant after taps settle (0.6 s)
    setPct(pct, now) {
      pct = Math.max(0, Math.min(100, pct))
      this.state.pct = pct
      this.state.on = pct > 0
      this.paint(true)
      if (this.state.timer) clearTimeout(this.state.timer)
      this.state.timer = setTimeout(() => {
        this.state.timer = null
        this.send()
      }, now ? 0 : 600)
    },

    send() {
      const e = this.state.e
      this.request({ method: 'BRIGHTNESS', params: { id: e.id, pct: this.state.pct } }, { timeout: 15000 })
        .then((r) => {
          if (r && r.entity) {
            this.state.on = r.entity.on
            if (r.entity.on && r.entity.pct) this.state.pct = r.entity.pct
          } else {
            hmUI.showToast({ text: "Couldn't reach the light" })
          }
        })
        .catch(() => hmUI.showToast({ text: 'Phone not connected' }))
        .finally(() => this.paint(false))
    },
  })
)
