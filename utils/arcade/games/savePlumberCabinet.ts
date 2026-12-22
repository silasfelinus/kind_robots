import type { ArcadeGameModule } from '../types'
import { createSavePlumberPreview } from './savePlumberPreview'
import { plumberTimedCourseByKey } from './savePlumberTimes'
import { PlumberTrialRun } from './savePlumberTrial'

/** What the Arcade cabinet loads: the campaign, or a time trial when one is asked for. */
const module: ArcadeGameModule = {
  create: (options) => {
    const course = plumberTimedCourseByKey(options.plumberTrial?.course)
    return course
      ? new PlumberTrialRun(options, { ...options.plumberTrial, course })
      : createSavePlumberPreview(options)
  },
}
export default module
export const { create } = module
