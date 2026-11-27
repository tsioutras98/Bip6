// Wakes app-service/logger in the background:
// - a persistent hourly alarm at :58 (backstop, survives reboots)
// - a chain of one-shot alarms every 10 minutes (each logger run schedules the next)
import * as alarm from '@zos/alarm'
import { getPackageInfo } from '@zos/app'
import { LocalStorage } from '@zos/storage'

const SERVICE = 'app-service/logger'
const HOURLY_KEY = 'alarm_v1'
const NEXT_KEY = 'alarm_next'
export const SAMPLE_SEC = 600

function appId() {
  try {
    return getPackageInfo().appId
  } catch (e) {
    return undefined
  }
}

function setAlarm(when, repeatType, extra) {
  // field names differ between doc versions (url/time vs file/date): pass both
  return alarm.set(Object.assign({
    appid: appId(),
    url: SERVICE,
    file: SERVICE,
    time: when,
    date: when,
    repeat_type: repeatType,
    store: true,
  }, extra || {}))
}

export function ensureHourlyLog() {
  try {
    const ls = new LocalStorage()
    const existing = alarm.getAllAlarms() || []
    const saved = Number(ls.getItem(HOURLY_KEY, 0))
    if (!(saved && existing.indexOf(saved) !== -1)) {
      const now = new Date()
      const next = new Date(now.getTime())
      next.setMinutes(58, 0, 0)
      if (next.getTime() <= now.getTime()) next.setTime(next.getTime() + 3600000)
      const id = setAlarm(Math.round(next.getTime() / 1000), alarm.REPEAT_HOUR, { repeat_period: 1, repeat_duration: 1 })
      if (id) ls.setItem(HOURLY_KEY, id)
    }
    // start the 10-minute chain if it isn't pending
    const nextId = Number(ls.getItem(NEXT_KEY, 0))
    if (!(nextId && existing.indexOf(nextId) !== -1)) scheduleNext()
  } catch (e) {
    console.log('schedule: ' + e)
  }
}

export function scheduleNext() {
  try {
    const ls = new LocalStorage()
    const prev = Number(ls.getItem(NEXT_KEY, 0))
    if (prev) {
      try {
        alarm.cancel(prev)
      } catch (e) {}
    }
    const when = Math.round(Date.now() / 1000) + SAMPLE_SEC
    const id = setAlarm(when, alarm.REPEAT_ONCE, { delay: SAMPLE_SEC })
    if (id) ls.setItem(NEXT_KEY, id)
    return id
  } catch (e) {
    console.log('scheduleNext: ' + e)
    return 0
  }
}
