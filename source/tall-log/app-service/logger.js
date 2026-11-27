// Background logger: saves today's steps and calorie total, works out kcal for
// finished workouts, schedules the next run in 10 minutes, then exits.
import { exit } from '@zos/app-service'
import { recordNow } from '../utils/steplog'
import { recordCalNow, updateKcalCache } from '../utils/callog'
import { loadWorkouts } from '../utils/workouts'
import { scheduleNext } from '../utils/schedule'

AppService({
  onInit() {
    try {
      recordNow()
    } catch (e) {
      console.log('logger steps: ' + e)
    }
    try {
      const samples = recordCalNow()
      updateKcalCache(loadWorkouts().list, samples)
    } catch (e) {
      console.log('logger kcal: ' + e)
    }
    scheduleNext()
    try {
      exit()
    } catch (e) {}
  },
  onDestroy() {},
})
