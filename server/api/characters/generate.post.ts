import { defineEventHandler } from 'h3'
import { handleCharacterGenerateRequest } from '../../utils/characterGenerate'
import { errorHandler } from '../../utils/error'
import { authAndTextGate } from '../../utils/textGate'

export default defineEventHandler((event) =>
  handleCharacterGenerateRequest(event, {
    authAndTextGate: (ev, input) => authAndTextGate(ev, input),
    errorHandler,
    getApiKey: () => process.env.OPENAI_API_KEY,
  }),
)
