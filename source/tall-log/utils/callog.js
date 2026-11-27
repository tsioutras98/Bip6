// Calorie log. Apps can only read today's running calorie total, so the logger samples it
// every ~10 minutes. A workout's kcal = how much the total grew between its start and end.

import { readFileSync, writeFileSync, statSync } from '@zos/fs'
import { Calorie } from '@zos/sensor'

const SAMPLES = 'cal.json'
const CACHE = 'wkcal.json'
const KEEP_MS = 14 * 86400000
const MAX_GAP_MS = 35 * 60000 // a sample must exist within this of the workout's start and end

function read(path, fallback) {
  try {
    if (!statSync({ path })) return fallback
    const raw = readFileSync({ path, options: { encoding: 'utf8' } })
    return raw ? JSON.parse(raw) : fallback
  } catch (e) {
    return fallback
  }
}

function write(path, obj) {
  try {
    writeFileSync({ path, data: JSON.stringify(obj), options: { encoding: 'utf8' } })
  } catch (e) {
    console.log('callog: write ' + e)
  }
}

export function loadSamples() {
  const d = read(SAMPLES, null)
  return d && Array.isArray(d.s) ? d.s : []
}

export function recordCalNow() {
  let kcal = null
  try {
    kcal = new Calorie().getCurrent()
  } catch (e) {}
  if (typeof kcal !== 'number' || kcal < 0) return loadSamples()
  const now = Date.now()
  const s = loadSamples().filter((p) => now - p[0] < KEEP_MS)
  const last = s[s.length - 1]
  if (!last || now - last[0] > 60000) s.push([now, kcal])
  write(SAMPLES, { s })
  return s
}

// calories burned between two times (ms), from the sampled daily total; null if not covered
export function kcalBetween(samples, start, end) {
  if (samples.length < 2) return null
  const before = samples.filter((p) => p[0] <= start).pop()
  const after = samples.find((p) => p[0] >= end)
  if (!before || !after || start - before[0] > MAX_GAP_MS || after[0] - end > MAX_GAP_MS) return null
  let total = 0
  for (let i = 1; i < samples.length; i++) {
    const [t0, v0] = samples[i - 1]
    const [t1, v1] = samples[i]
    if (t1 <= start || t0 >= end || t1 <= t0) continue
    const grew = v1 >= v0 ? v1 - v0 : v1 // the daily total resets at midnight
    const overlap = Math.min(t1, end) - Math.max(t0, start)
    total += grew * (overlap / (t1 - t0))
  }
  return Math.round(total)
}

export function loadKcalCache() {
  return read(CACHE, {})
}

// compute + remember kcal for finished workouts the samples cover
export function updateKcalCache(workouts, samples) {
  const cache = loadKcalCache()
  let changed = false
  const now = Date.now()
  workouts.forEach((w) => {
    const key = String(w.start)
    if (cache[key] !== undefined) return
    const end = w.start + w.duration * 1000
    if (end > now) return
    const k = kcalBetween(samples, w.start, end)
    if (k !== null) {
      cache[key] = k
      changed = true
    }
  })
  if (changed) write(CACHE, cache)
  return cache
}
