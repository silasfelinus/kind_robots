// Moves newly delivered Nam Edition recordings to the media share, in the
// background, each time the server starts.
import { shelveSoundtrack } from '../utils/kindBandSoundtrack'

export default defineNitroPlugin(() => {
  void shelveSoundtrack()
    .then((stored) => {
      if (stored.length)
        console.log(`Kind Band soundtrack: ${stored.length} files shelved`)
    })
    .catch((error: unknown) => {
      console.error('Kind Band soundtrack could not be shelved', error)
    })
})
