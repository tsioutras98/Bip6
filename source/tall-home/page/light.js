// One dimmable light: big brightness %, - / + in 10% steps, on/off.
import * as hmUI from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
import { setup, text, C, ROW_L, ROW_R } from '../utils/ui'

const STEP = 10

Page(
  BasePage({
    state: { e: null, pct: 0, on: false, timer: null, sending: false },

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

      const btn = (x, label, fn) =>
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x, y: 282, w: 145, h: 64, radius: 32, text: label, text_size: 40,
          normal_color: 0x1e1e1e, press_color: 0x3a3a3a, color: C.TEXT,
          click_func: fn,
        })
      btn(ROW_L, '-', () => this.change(-STEP))
      btn(ROW_R - 145, '+', () => this.change(STEP))

      this.power = hmUI.createWidget(hmUI.widget.BUTTON, {
        x: ROW_L, y: 360, w: ROW_R - ROW_L, h: 58, radius: 29, text: '', text_size: 24,
        normal_color: C.ACCENT, press_color: 0xb8401f, color: 0x000000,
        click_func: () => this.setPct(this.state.on ? 0 : Math.max(this.state.pct, 50), true),
      })
      this.paint()
    },

    paint(pending) {
      const { on, pct } = this.state
      this.big.setProperty(hmUI.prop.MORE, { text: on ? pct + '%' : 'Off', color: on ? C.ACCENT : C.DIM })
      this.sub.setProperty(hmUI.prop.TEXT, pending ? 'Sending…' : on ? 'On' : 'Off')
      this.power.setProperty(hmUI.prop.MORE, {
        text: on ? 'Turn off' : 'Turn on',
        normal_color: on ? 0x1e1e1e : C.ACCENT,
        press_color: on ? 0x3a3a3a : 0xb8401f,
        color: on ? C.TEXT : 0x000000,
      })
    },

    change(delta) {
      const base = this.state.on ? this.state.pct : 0
      this.setPct(base + delta)
    },

    // update the screen at once; send to Home Assistant after taps settle (0.6 s)
    setPct(pct, now) {
      pct = Math.max(0, Math.min(100, pct))
      this.state.pct = pct
      this.state.on = pct > 0
      this.paint(true)
      if (this.state.timer) clearTimeout(this.state.timer)
      this.state.timer = setTimeout(() => this.send(), now ? 0 : 600)
    },

    send() {
      const e = this.state.e
      this.request({ method: 'BRIGHTNESS', params: { id: e.id, pct: this.state.pct } }, { timeout: 15000 })
        .then((r) => {
          if (r && r.entity) {
            this.state.on = r.entity.on
            if (r.entity.on && r.entity.pct) this.state.pct = r.entity.pct
          } else {
            hmUI.showToast({ text: "Couldn't reach Home Assistant" })
          }
        })
        .catch(() => hmUI.showToast({ text: 'Phone not connected' }))
        .finally(() => this.paint(false))
    },
  })
)
