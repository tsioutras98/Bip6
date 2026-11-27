import { ensureHourlyLog } from './utils/schedule'

App({
  globalData: {},
  onCreate() {
    ensureHourlyLog()
  },
  onDestroy() {},
})
