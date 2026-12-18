// /server/api/comfy/ltx/image2Video.post.ts
//
// Despite the name this route takes no image: it runs the same text-to-video
// workflow as text2Video, without the audio-sync refusal. The image-driven
// path is the art queue (ltx/utils/imageToVideoWorkflow.ts).
import { createLtxTextToVideoHandler } from './utils/textToVideoRoute'

export default createLtxTextToVideoHandler({
  rejectAudio: false,
  encoderTitle: 'LTXV Audio Text Encoder Loader',
})
