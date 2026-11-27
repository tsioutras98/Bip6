// Home: today's steps huge, last workout below. Tap either to open its history.
import { push } from '@zos/router'
import * as hmUI from '@zos/ui'
import { setup, text, stat, tap, fitSize, C, W, WEEKDAYS, pad2 } from '../utils/ui'
import { recordNow, todayParts } from '../utils/steplog'
import { loadWorkouts, formatDuration } from '../utils/workouts'
import { ensureHourlyLog } from '../utils/schedule'

Page({
  build() {
    setup()
    ensureHourlyLog()
    const { steps, goal } = recordNow()
    const p = todayParts()
    const wd = WEEKDAYS[new Date(p.y, p.m - 1, p.d).getDay()]

    // top row (watchface columns)
    stat(0, pad2(p.d) + '.' + pad2(p.m), wd)
    stat(1, goal ? String(goal) : '--', 'Goal')
    stat(2, goal ? Math.min(999, Math.round((steps / goal) * 100)) + '%' : '--', 'Done')

    // today's steps
    const s = String(steps)
    const size = fitSize(s, 314, 132)
    text({ x: 36, y: 80 + Math.round((132 - size) * 0.7), w: 314, h: Math.round(size * 1.25), text: s, size, big: true })
    text({ x: 40, y: 236, w: 200, text: 'Steps', color: C.DIM })
    text({ x: 290, y: 236, w: 60, text: '→', color: C.DIM, align: hmUI.align.RIGHT })

    // last workout
    const { list } = loadWorkouts()
    const last = list[0]
    if (last) {
      const d = new Date(last.start)
      text({ x: 36, y: 276, w: 314, h: 105, text: formatDuration(last.duration), size: 84, big: true })
      text({ x: 40, y: 380, w: 250, text: 'Last workout · ' + WEEKDAYS[d.getDay()] + ' ' + pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1), color: C.DIM })
    } else {
      text({ x: 36, y: 276, w: 314, h: 105, text: '–', size: 84, big: true, color: C.DIM })
      text({ x: 40, y: 380, w: 250, text: 'No workouts yet', color: C.DIM })
    }
    text({ x: 290, y: 380, w: 60, text: '→', color: C.DIM, align: hmUI.align.RIGHT })

    tap(0, 70, W, 195, () => push({ url: 'page/steps' }))
    tap(0, 268, W, 150, () => push({ url: 'page/workouts' }))
  },
})
