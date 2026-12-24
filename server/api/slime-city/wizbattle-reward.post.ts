import {
  createError,
  defineEventHandler,
  getHeader,
  readBody,
  setResponseHeader,
} from 'h3'
import { grantSlimeCityWizReward } from '../../utils/slimeCityProgress'
import {
  authenticWizReward,
  parseRoundReceipt,
} from '../../utils/wizSlimeRewards'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (
    !authenticWizReward(
      getHeader(event, 'authorization'),
      process.env.WIZBATTLE_REWARD_TOKEN,
    )
  )
    throw createError({
      statusCode: 403,
      message: 'Reward sender not authorized.',
    })
  const now = Date.now()
  const receipt = parseRoundReceipt(await readBody(event), now)
  if (!receipt)
    throw createError({ statusCode: 400, message: 'Invalid round receipt.' })
  return {
    success: true,
    data: { awarded: await grantSlimeCityWizReward(receipt, now) },
  }
})
