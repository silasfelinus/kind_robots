import { defineEventHandler } from 'h3'
import { handleGoogleAuthStart } from '../../../utils/googleOAuth'

export default defineEventHandler((event) => handleGoogleAuthStart(event))
