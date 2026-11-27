// Workout data the watch exposes to apps: start time + duration of each workout,
// plus VO2 max, training load and recovery time.
import { Workout } from '@zos/sensor'
import { loadKcalCache } from './callog'

function toMs(t) {
  const n = Number(t) || 0
  return n > 0 && n < 1e12 ? n * 1000 : n // seconds or milliseconds
}

export function loadWorkouts() {
  let history = []
  let status = {}
  try {
    const w = new Workout()
    try {
      status = w.getStatus() || {}
    } catch (e) {}
    try {
      history = w.getHistory() || []
    } catch (e) {}
  } catch (e) {
    console.log('workouts: ' + e)
  }
  const list = (Array.isArray(history) ? history : [])
    .map((h) => ({ start: toMs(h && h.startTime), duration: Math.max(0, Number(h && h.duration) || 0) }))
    .filter((h) => h.start > 0)
    .sort((a, b) => b.start - a.start)
  return { list, status }
}

// workouts with their measured kcal (null when not measured)
export function withKcal(list) {
  const cache = loadKcalCache()
  return list.map((w) => Object.assign({}, w, { kcal: cache[String(w.start)] === undefined ? null : cache[String(w.start)] }))
}

export function formatDuration(sec) {
  sec = Math.round(sec)
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return h > 0 ? h + ':' + p(m) + ':' + p(s) : m + ':' + p(s)
}
