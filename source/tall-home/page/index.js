// Device list. Tap a row to toggle it; for dimmable lights tap the % to open brightness.
import * as hmUI from '@zos/ui'
import { push } from '@zos/router'
import { getScrollTop } from '@zos/page'
import { BasePage } from '@zeppos/zml/base-page'
import { setup, text, stat, rect, C, ROW_L, ROW_R } from '../utils/ui'

const KIND = { light: 'Light', switch: 'Plug', fan: 'Fan', input_boolean: 'Toggle', scene: 'Scene', script: 'Script' }
const SRC = { tuya: 'LSC', govee: 'Govee', ha: 'HA' }
const ROW_H = 86
const LIST_Y = 96

function scrollTop() {
  try {
    return getScrollTop() || 0
  } catch (e) {
    return 0
  }
}

function valueText(e) {
  if (e.unavailable) return '—'
  if (e.action) return 'Run'
  if (!e.on) return 'Off'
  return e.dim && e.pct ? e.pct + '%' : 'On'
}

function valueColor(e) {
  if (e.unavailable) return C.DIM
  if (e.action) return C.TEXT
  return e.on ? C.ACCENT : C.DIM
}

Page(
  BasePage({
    state: { list: [], rows: {}, widgets: [], busy: {} },

    build() {
      setup()
      this.header = {
        on: text({ x: ROW_L, y: 30, w: 120, text: '' }),
        total: text({ x: 230, y: 30, w: 120, text: '', align: hmUI.align.RIGHT }),
      }
      text({ x: ROW_L, y: 55, w: 120, text: 'On', color: C.DIM })
      text({ x: 230, y: 55, w: 120, text: 'Devices', color: C.DIM, align: hmUI.align.RIGHT })
      this.message('Connecting…')
      this.load()
    },

    onResume() {
      // refresh after coming back from the brightness page
      if (this.state.list.length) this.load()
    },

    clear() {
      this.state.widgets.forEach((w) => {
        try {
          hmUI.deleteWidget(w)
        } catch (e) {}
      })
      this.state.widgets = []
      this.state.rows = {}
    },

    keep(w) {
      this.state.widgets.push(w)
      return w
    },

    message(msg, sub, retry) {
      this.clear()
      this.keep(text({ x: ROW_L, y: 150, w: ROW_R - ROW_L, h: 90, text: msg, size: 30, big: true, align: hmUI.align.CENTER_H }))
      if (sub) this.keep(text({ x: ROW_L, y: 230, w: ROW_R - ROW_L, h: 90, text: sub, color: C.DIM, align: hmUI.align.CENTER_H, wrap: true }))
      if (retry) {
        this.keep(hmUI.createWidget(hmUI.widget.BUTTON, {
          x: 120, y: 330, w: 150, h: 54, radius: 27, text: 'Retry', text_size: 24,
          normal_color: 0x222222, press_color: 0x444444, color: C.TEXT,
          click_func: () => {
            this.message('Connecting…')
            this.load()
          },
        }))
      }
    },

    load() {
      this.request({ method: 'LIST' }, { timeout: 15000 })
        .then((r) => {
          if (r && r.error) return this.showError(r.error)
          this.state.list = (r && r.list) || []
          this.renderList()
          if (r && r.failed && r.failed.length) hmUI.showToast({ text: r.failed.join(', ') + ' not reachable' })
        })
        .catch(() => this.showError('phone'))
    },

    showError(code) {
      this.header.on.setProperty(hmUI.prop.TEXT, '--')
      this.header.total.setProperty(hmUI.prop.TEXT, '--')
      if (code === 'setup') return this.message('Set up', 'Zepp app → Tall Home → Settings: connect your LSC and Govee lights')
      if (code === 'token') return this.message('Not allowed', 'Check the keys in Zepp app → Tall Home → Settings', true)
      if (code === 'expired') return this.message('Expired', 'Extend the free IoT Core service on iot.tuya.com', true)
      if (code === 'phone') return this.message('No phone', 'Keep your phone nearby with the Zepp app running', true)
      return this.message('Offline', "Can't reach your lights from your phone", true)
    },

    updateHeader() {
      const list = this.state.list
      this.header.on.setProperty(hmUI.prop.TEXT, String(list.filter((e) => e.on && !e.action).length))
      this.header.total.setProperty(hmUI.prop.TEXT, String(list.length))
    },

    renderList() {
      this.clear()
      this.updateHeader()
      const list = this.state.list
      if (!list.length) return this.message('No devices', 'Pick devices in Zepp app → Tall Home → Settings')
      let y = LIST_Y
      list.forEach((e) => {
        const bg = this.keep(rect(0, y + 1, 390, ROW_H - 1, C.BG))
        this.keep(rect(ROW_L, y, ROW_R - ROW_L, 1, C.FAINT))
        const name = this.keep(text({ x: ROW_L, y: y + 17, w: 190, text: e.name }))
        const kind = this.keep(text({ x: ROW_L, y: y + 42, w: 190, text: (KIND[e.domain] || e.domain) + ' · ' + (e.unavailable ? 'offline' : SRC[e.src] || ''), color: C.DIM }))
        const val = this.keep(text({ x: 230, y: y + 12, w: ROW_R - 230, h: 62, text: valueText(e), size: 46, big: true, color: valueColor(e), align: hmUI.align.RIGHT }))
        this.state.rows[e.id] = { val }
        this.tappable([bg, name, kind], () => this.toggle(e.id))
        this.tappable([val], () => (e.dim ? this.openLight(e.id) : this.toggle(e.id)))
        y += ROW_H
      })
      this.keep(rect(0, y + 60, 390, 1, C.BG))
    },

    tappable(widgets, fn) {
      let press = null
      widgets.forEach((w) => {
        try {
          w.addEventListener(hmUI.event.CLICK_DOWN, () => {
            press = { top: scrollTop(), t: Date.now() }
          })
          w.addEventListener(hmUI.event.CLICK_UP, () => {
            const p = press
            press = null
            if (!p || Math.abs(scrollTop() - p.top) > 6 || Date.now() - p.t > 1500) return
            fn()
          })
        } catch (err) {}
      })
    },

    entity(id) {
      return this.state.list.find((e) => e.id === id)
    },

    paint(id) {
      const e = this.entity(id)
      const row = this.state.rows[id]
      if (!e || !row) return
      row.val.setProperty(hmUI.prop.MORE, { text: valueText(e), color: valueColor(e) })
      this.updateHeader()
    },

    toggle(id) {
      const e = this.entity(id)
      if (!e || e.unavailable || this.state.busy[id]) return
      this.state.busy[id] = true
      const before = Object.assign({}, e)
      if (!e.action) {
        e.on = !e.on // optimistic
        this.paint(id)
      } else {
        this.state.rows[id].val.setProperty(hmUI.prop.MORE, { text: '…', color: C.ACCENT })
      }
      this.request({ method: 'TOGGLE', params: { id } }, { timeout: 15000 })
        .then((r) => {
          if (r && r.entity) Object.assign(e, r.entity)
          else {
            Object.assign(e, before)
            hmUI.showToast({ text: "Couldn't reach your lights" })
          }
        })
        .catch(() => {
          Object.assign(e, before)
          hmUI.showToast({ text: 'Phone not connected' })
        })
        .finally(() => {
          this.state.busy[id] = false
          this.paint(id)
        })
    },

    openLight(id) {
      const e = this.entity(id)
      if (e) push({ url: 'page/light', params: JSON.stringify(e) })
    },
  })
)
