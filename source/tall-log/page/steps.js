// Steps history: 7-day bar chart + daily list (scrolls).
import * as hmUI from '@zos/ui'
import { setup, text, stat, rect, C, W, WEEKDAYS, pad2, fmtSteps, bottomPad, ROW_L, ROW_R } from '../utils/ui'
import { recordNow, lastDays } from '../utils/steplog'

const LIST_DAYS = 30

Page({
  build() {
    setup()
    const { log, steps, goal } = recordNow()
    const week = lastDays(log, 7) // newest first
    const known = week.filter((d) => d.steps !== null)
    const avg = known.length ? Math.round(known.reduce((a, d) => a + d.steps, 0) / known.length) : 0

    stat(0, String(steps), 'Today')
    stat(1, known.length ? String(avg) : '--', 'Avg 7 days')
    stat(2, goal ? String(goal) : '--', 'Goal')

    // ---- 7-day bars, oldest on the left ----
    const BASE = 262
    const MAX_H = 150
    const BAR_W = 28
    const X0 = 40
    const GAP = Math.floor((310 - 7 * BAR_W) / 6) // bars span the 40..350 margins
    const top = Math.max(goal || 0, ...known.map((d) => d.steps), 1)
    if (goal) {
      const gy = BASE - Math.round((goal / top) * MAX_H)
      rect(X0, gy, 310, 1, C.FAINT)
    }
    week
      .slice()
      .reverse()
      .forEach((d, i) => {
        const x = X0 + i * (BAR_W + GAP)
        const isToday = i === 6
        const h = d.steps === null ? 4 : Math.max(4, Math.round((d.steps / top) * MAX_H))
        const color = isToday ? C.ACCENT : d.steps !== null && goal && d.steps >= goal ? C.TEXT : C.BAR
        rect(x, BASE - h, BAR_W, h, d.steps === null ? C.FAINT : color, 3)
        text({ x: x - 6, y: BASE + 8, w: BAR_W + 12, text: WEEKDAYS[d.wd][0], color: isToday ? C.ACCENT : C.DIM, align: hmUI.align.CENTER_H })
      })

    // ---- daily list ----
    let y = 320
    const days = lastDays(log, LIST_DAYS).filter((d) => !log.since || d.key >= log.since)
    days.forEach((d) => {
      text({ x: ROW_L, y: y + 17, w: 90, text: WEEKDAYS[d.wd] })
      text({ x: ROW_L, y: y + 42, w: 90, text: pad2(d.d) + '.' + pad2(d.m), color: C.DIM })
      text({ x: ROW_L + 100, y: y + 8, w: ROW_R - ROW_L - 100, h: 70, text: fmtSteps(d.steps), size: 50, big: true, align: hmUI.align.RIGHT, color: d.steps === null ? C.DIM : C.TEXT })
      rect(ROW_L, y + 84, ROW_R - ROW_L, 1, C.FAINT)
      y += 86
    })

    if (log.since) {
      const [yy, mm, dd] = log.since.split('-')
      text({ x: ROW_L, y: y + 16, w: ROW_R - ROW_L, text: 'Logging since ' + dd + '.' + mm + '.' + yy, color: C.DIM, align: hmUI.align.CENTER_H })
      text({ x: ROW_L, y: y + 42, w: ROW_R - ROW_L, text: 'History builds up day by day', color: C.DIM, align: hmUI.align.CENTER_H })
      y += 70
    }
    bottomPad(y)
  },
})
