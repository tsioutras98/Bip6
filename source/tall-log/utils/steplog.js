// Daily step log, stored in steps.json in the app's data folder on the watch.
// The watch only exposes *today's* step count to apps, so history is built up by
// recording it every hour (app-service/logger, woken by an alarm) and whenever the app opens.

import { readFileSync, writeFileSync, renameSync, rmSync, statSync } from '@zos/fs'
import { Step, Time } from '@zos/sensor'

const FILE = 'steps.json'
const TMP = 'steps.tmp'
const KEEP_DAYS = 120

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

export function dayKey(y, m, d) {
  return y + '-' + pad(m) + '-' + pad(d)
}

export function todayParts() {
  const t = new Time()
  return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate(), h: t.getHours() }
}

function readJson(path) {
  try {
    if (!statSync({ path })) return null
    const raw = readFileSync({ path, options: { encoding: 'utf8' } })
    if (typeof raw !== 'string' || !raw.length) return null
    const data = JSON.parse(raw)
    if (data && data.days && typeof data.days === 'object') return data
  } catch (e) {
    console.log('steplog: read failed ' + e)
  }
  return null
}

export function loadLog() {
  return readJson(FILE) || readJson(TMP) || { v: 1, since: null, days: {} }
}

function saveLog(log) {
  const data = JSON.stringify(log)
  try {
    writeFileSync({ path: TMP, data, options: { encoding: 'utf8' } })
    if (renameSync({ oldPath: TMP, newPath: FILE }) === 0) return true
    rmSync({ path: FILE })
    return renameSync({ oldPath: TMP, newPath: FILE }) === 0
  } catch (e) {
    console.log('steplog: write failed ' + e)
    try {
      writeFileSync({ path: FILE, data, options: { encoding: 'utf8' } })
      return true
    } catch (e2) {}
  }
  return false
}

// record today's current step count (keeps the highest value seen today, per hour too)
export function recordNow() {
  let steps = 0
  let goal = 0
  try {
    const s = new Step()
    steps = s.getCurrent() || 0
    goal = s.getTarget() || 0
  } catch (e) {
    console.log('steplog: step sensor ' + e)
  }
  const p = todayParts()
  const key = dayKey(p.y, p.m, p.d)
  const log = loadLog()
  const day = log.days[key] || { s: 0, h: [] }
  day.s = Math.max(day.s || 0, steps)
  if (goal) day.g = goal
  if (!Array.isArray(day.h)) day.h = []
  while (day.h.length < 24) day.h.push(null)
  day.h[p.h] = Math.max(day.h[p.h] || 0, steps)
  log.days[key] = day
  if (!log.since || key < log.since) log.since = key
  // drop old days
  const keys = Object.keys(log.days).sort()
  while (keys.length > KEEP_DAYS) delete log.days[keys.shift()]
  saveLog(log)
  return { log, key, steps, goal }
}

// list of the last `n` days, newest first: { key, y, m, d, steps|null }
export function lastDays(log, n) {
  const p = todayParts()
  const out = []
  const base = new Date(p.y, p.m - 1, p.d, 12, 0, 0)
  for (let i = 0; i < n; i++) {
    const dt = new Date(base.getTime() - i * 86400000)
    const y = dt.getFullYear()
    const m = dt.getMonth() + 1
    const d = dt.getDate()
    const key = dayKey(y, m, d)
    const rec = log.days[key]
    out.push({ key, y, m, d, wd: dt.getDay(), steps: rec ? rec.s : null, goal: rec ? rec.g : 0 })
  }
  return out
}
