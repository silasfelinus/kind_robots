// /server/api/api-docs/index.get.ts
/** The public endpoint catalog behind the API docs page, built from server/api. */
import { defineEventHandler, setHeader } from 'h3'
import catalog from '../../../utils/apiCatalog.generated.json'
import type { ApiCatalog } from '../../../utils/apiCatalog'

export default defineEventHandler((event) => {
  setHeader(event, 'cache-control', 'public, max-age=300, s-maxage=300')
  return {
    success: true,
    data: catalog as ApiCatalog,
    message: 'API catalog loaded.',
    statusCode: 200,
  }
})
