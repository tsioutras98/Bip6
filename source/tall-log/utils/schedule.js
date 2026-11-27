// Makes sure an hourly alarm wakes app-service/logger (at :58, so each day's
// last record is taken just before midnight). Persistent across reboots.
import * as alarm from '@zos/alarm'
import { getPackageInfo } from '@zos/app'
import { LocalStorage } from '@zos/storage'

const SERVICE = 'app-service/logger'
const KEY = 'alarm_v1'

export function ensureHourlyLog() {
  try {
    const localStorage = new LocalStorage()
    const existing = alarm.getAllAlarms() || []
    const saved = Number(localStorage.getItem(KEY, 0))
    if (saved && existing.indexOf(saved) !== -1) return saved
    existing.forEach((id) => {
      try {
        alarm.cancel(id)
      } catch (e) {}
    })
    const now = new Date()
    const next = new Date(now.getTime())
    next.setMinutes(58, 0, 0)
    if (next.getTime() <= now.getTime()) next.setTime(next.getTime() + 3600000)
    const when = Math.round(next.getTime() / 1000)
    let appid
    try {
      appid = getPackageInfo().appId
    } catch (e) {}
    // field names differ between doc versions (url/time vs file/date): pass both
    const id = alarm.set({
      appid,
      url: SERVICE,
      file: SERVICE,
      time: when,
      date: when,
      repeat_type: alarm.REPEAT_HOUR,
      repeat_period: 1,
      repeat_duration: 1,
      store: true,
    })
    if (id) localStorage.setItem(KEY, id)
    return id
  } catch (e) {
    console.log('schedule: ' + e)
    return 0
  }
}
