// /server/plugins/03-static-media-cache.ts
//
// Give public/ art, audio and video a week of browser and proxy caching. The
// static file handler runs before any route, so a file it served has no
// matched route; the decision lives in server/utils/staticAssetCache.ts.
import { getResponseHeader } from 'h3'
import { staticMediaCacheControl } from '../utils/staticAssetCache'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('beforeResponse', (event) => {
    const cacheControl = staticMediaCacheControl({
      method: event.method,
      path: event.path,
      status: event.node.res.statusCode,
      matchedRoute: Boolean(event.context.matchedRoute),
      existingCacheControl: getResponseHeader(event, 'Cache-Control'),
    })
    if (cacheControl) event.node.res.setHeader('Cache-Control', cacheControl)
  })
})
