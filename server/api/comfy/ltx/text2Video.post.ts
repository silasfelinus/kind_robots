// /server/api/comfy/ltx/text2Video.post.ts
import { createLtxTextToVideoHandler } from './utils/textToVideoRoute'

export default createLtxTextToVideoHandler({
  rejectAudio: true,
  encoderTitle: 'LTXV Text Encoder Loader',
})
