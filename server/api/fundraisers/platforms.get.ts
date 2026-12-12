// /server/api/fundraisers/platforms.get.ts
//
// Public list of the donation platforms a community fundraiser may link to.
import { defineEventHandler, setHeader } from 'h3'
import {
  FUNDRAISER_CAUSES,
  FUNDRAISER_PLATFORMS,
  FUNDRAISER_REPORT_REASONS,
} from '@/utils/fundraiserContract'

export default defineEventHandler((event) => {
  setHeader(event, 'Cache-Control', 'public, max-age=300')
  return {
    success: true,
    statusCode: 200,
    platforms: FUNDRAISER_PLATFORMS.map(({ key, label, hosts, kind }) => ({
      key,
      label,
      hosts,
      kind,
    })),
    causes: FUNDRAISER_CAUSES,
    reportReasons: FUNDRAISER_REPORT_REASONS,
  }
})
