// Workout history: fitness status on top, this week's count, then every recorded workout.
import * as hmUI from '@zos/ui'
import { push } from '@zos/router'
import { getScrollTop } from '@zos/page'
import { setup, text, stat, rect, C, WEEKDAYS, pad2, bottomPad, ROW_L, ROW_R } from '../utils/ui'
import { loadWorkouts, withKcal, formatDuration } from '../utils/workouts'

function scrollTop() {
  try {
    return getScrollTop() || 0
  } catch (e) {
    return 0
  }
}

const MAX_ROWS = 40

function num(v, suffix) {
  const n = Number(v)
  return n > 0 ? Math.round(n) + (suffix || '') : '--'
}

Page({
  build() {
    setup()
    const loaded = loadWorkouts()
    const status = loaded.status
    const list = withKcal(loaded.list)

    stat(0, num(status.vo2Max), 'VO2 max')
    stat(1, num(status.trainingLoad), 'Load')
    stat(2, num(status.fullRecoveryTime, 'h'), 'Recovery')

    // this week
    const weekAgo = Date.now() - 7 * 86400000
    const recent = list.filter((w) => w.start >= weekAgo)
    const total = recent.reduce((a, w) => a + w.duration, 0)
    text({ x: 36, y: 80, w: 314, h: 165, text: String(recent.length), size: 132, big: true })
    text({ x: ROW_L, y: 236, w: 180, text: recent.length === 1 ? 'Workout · 7 days' : 'Workouts · 7 days', color: C.DIM })
    text({ x: 230, y: 236, w: ROW_R - 230, text: recent.length ? formatDuration(total) : '', color: C.DIM, align: hmUI.align.RIGHT })

    let y = 290
    if (!list.length) {
      text({ x: ROW_L, y: y + 20, w: ROW_R - ROW_L, text: 'No workouts recorded yet', color: C.DIM, align: hmUI.align.CENTER_H })
      y += 60
    }
    list.slice(0, MAX_ROWS).forEach((w) => {
      const d = new Date(w.start)
      // row background catches taps (ignored if the page was scrolled meanwhile)
      const bg = rect(0, y + 1, 390, 85, C.BG)
      rect(ROW_L, y, ROW_R - ROW_L, 1, C.FAINT)
      // left column: date + start time (fixed 110 px), right column: duration (never overlaps)
      const t1 = text({ x: ROW_L, y: y + 17, w: 110, text: WEEKDAYS[d.getDay()] + ' ' + pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) })
      const t2 = text({ x: ROW_L, y: y + 42, w: 110, text: pad2(d.getHours()) + ':' + pad2(d.getMinutes()), color: C.DIM })
      const dur = formatDuration(w.duration)
      const t3 = text({ x: ROW_L + 120, y: y + 10, w: ROW_R - ROW_L - 120, h: 66, text: dur, size: dur.length > 5 ? 44 : 50, big: true, align: hmUI.align.RIGHT })
      this.tappable([bg, t1, t2, t3], w)
      y += 86
    })
    bottomPad(y)
  },

  tappable(widgets, w) {
    let press = null
    const down = () => {
      press = { top: scrollTop(), t: Date.now() }
    }
    const up = () => {
      const p = press
      press = null
      if (!p || Math.abs(scrollTop() - p.top) > 6 || Date.now() - p.t > 1500) return
      push({ url: 'page/workout', params: JSON.stringify({ start: w.start, duration: w.duration }) })
    }
    widgets.forEach((wd) => {
      try {
        wd.addEventListener(hmUI.event.CLICK_DOWN, down)
        wd.addEventListener(hmUI.event.CLICK_UP, up)
      } catch (e) {}
    })
  },
})
