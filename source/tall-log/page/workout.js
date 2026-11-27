// One workout: kcal burned huge, duration below.
import { setup, text, stat, C, WEEKDAYS, pad2 } from '../utils/ui'
import { formatDuration } from '../utils/workouts'
import { recordCalNow, updateKcalCache, loadKcalCache } from '../utils/callog'

Page({
  onInit(params) {
    try {
      this.w = typeof params === 'string' ? JSON.parse(params) : params
    } catch (e) {
      this.w = null
    }
  },

  build() {
    setup()
    const w = this.w
    if (!w || !w.start) {
      text({ x: 40, y: 200, w: 310, text: 'Workout not found', color: C.DIM })
      return
    }
    // try to measure now if it isn't cached yet
    let kcal = loadKcalCache()[String(w.start)]
    if (kcal === undefined) {
      try {
        kcal = updateKcalCache([w], recordCalNow())[String(w.start)]
      } catch (e) {}
    }
    const has = typeof kcal === 'number'

    const start = new Date(w.start)
    const end = new Date(w.start + w.duration * 1000)
    const hm = (d) => pad2(d.getHours()) + ':' + pad2(d.getMinutes())
    stat(0, pad2(start.getDate()) + '.' + pad2(start.getMonth() + 1), WEEKDAYS[start.getDay()])
    stat(1, hm(start), 'Start')
    stat(2, hm(end), 'End')

    text({ x: 36, y: 80, w: 314, h: 165, text: has ? String(kcal) : '–', size: 132, big: true, color: has ? C.TEXT : C.DIM })
    const recent = Date.now() - end.getTime() < 40 * 60000
    text({
      x: 40,
      y: 236,
      w: 310,
      text: has ? 'kcal · estimated' : recent ? 'kcal · measuring…' : 'kcal · not measured',
      color: C.DIM,
    })

    text({ x: 36, y: 276, w: 314, h: 105, text: formatDuration(w.duration), size: 84, big: true })
    text({ x: 40, y: 380, w: 200, text: 'Duration', color: C.DIM })
  },
})
