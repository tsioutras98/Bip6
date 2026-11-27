// Background logger: woken every hour by an alarm, saves today's steps, then exits.
import { exit } from '@zos/app-service'
import { recordNow } from '../utils/steplog'

AppService({
  onInit() {
    try {
      recordNow()
    } catch (e) {
      console.log('logger: ' + e)
    }
    try {
      exit()
    } catch (e) {}
  },
  onDestroy() {},
})
