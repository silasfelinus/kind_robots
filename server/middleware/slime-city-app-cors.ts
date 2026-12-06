import {
  defineEventHandler,
  getHeader,
  getRequestURL,
  setResponseHeaders,
  setResponseStatus,
} from 'h3'
import {
  isSlimeCityAppCorsPath,
  isSlimeCityAppOrigin,
  slimeCityAppCorsHeaders,
} from '@/utils/slimeCity/appShell'

export default defineEventHandler((event) => {
  const origin = getHeader(event, 'origin')
  if (!isSlimeCityAppOrigin(origin)) return
  if (!isSlimeCityAppCorsPath(getRequestURL(event).pathname)) return

  setResponseHeaders(event, slimeCityAppCorsHeaders(origin!))
  if (event.method === 'OPTIONS') {
    setResponseStatus(event, 204)
    return ''
  }
})
