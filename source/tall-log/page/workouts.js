// Workout history: fitness status on top, this week's count, then every recorded workout.
import * as hmUI from '@zos/ui'
import { setup, text, stat, rect, C, WEEKDAYS, pad2, bottomPad } from '../utils/ui'
import { loadWorkouts, formatDuration } from '../utils/workouts'

const MAX_ROWS = 40

function num(v, suffix) {
  const n = Number(v)
  return n > 0 ? Math.round(n) + (suffix || '') : '--'
}

Page({
  build() {
    setup()
    const { list, status } = loadWorkouts()

    stat(0, num(status.vo2Max), 'VO2 max')
    stat(1, num(status.trainingLoad), 'Load')
    stat(2, num(status.fullRecoveryTime, 'h'), 'Recovery', 0, 284)

    // this week
    const weekAgo = Date.now() - 7 * 86400000
    const recent = list.filter((w) => w.start >= weekAgo)
    const total = recent.reduce((a, w) => a + w.duration, 0)
    text({ x: 24, y: 80, w: 340, h: 165, text: String(recent.length), size: 132, big: true })
    text({ x: 32, y: 236, text: recent.length === 1 ? 'Workout · 7 days' : 'Workouts · 7 days', color: C.DIM })
    text({ x: 200, y: 236, w: 158, text: recent.length ? formatDuration(total) : '', color: C.DIM, align: hmUI.align.RIGHT })

    let y = 290
    if (!list.length) {
      text({ x: 32, y: y + 20, w: 326, text: 'No workouts recorded yet', color: C.DIM, align: hmUI.align.CENTER_H })
      y += 60
    }
    list.slice(0, MAX_ROWS).forEach((w) => {
      const d = new Date(w.start)
      rect(32, y, 326, 1, C.FAINT)
      text({ x: 32, y: y + 16, w: 120, text: WEEKDAYS[d.getDay()] + ' ' + pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) })
      text({ x: 32, y: y + 41, w: 120, text: pad2(d.getHours()) + ':' + pad2(d.getMinutes()), color: C.DIM })
      text({ x: 130, y: y + 6, w: 232, h: 72, text: formatDuration(w.duration), size: 54, big: true, align: hmUI.align.RIGHT })
      y += 86
    })
    bottomPad(y)
  },
})
