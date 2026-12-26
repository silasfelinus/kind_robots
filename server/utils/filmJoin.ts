// /server/utils/filmJoin.ts
//
// Runs ffmpeg in this container to join a film (utils/filmJoin.ts has the
// recipe). The files live in a temporary folder that is removed afterwards.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  filmJoinArgs,
  filmPosterArgs,
  type FilmShape,
  type FilmShotFile,
} from '~/utils/filmJoin'

const JOIN_TIMEOUT_MS = 8 * 60_000

function ffmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.FFMPEG_PATH || 'ffmpeg', args, {
      stdio: ['ignore', 'ignore', 'pipe'],
    })
    let errors = ''
    child.stderr.on('data', (chunk: Buffer) => {
      errors = `${errors}${chunk.toString()}`.slice(-600)
    })
    const timer = setTimeout(() => child.kill('SIGKILL'), JOIN_TIMEOUT_MS)
    child.on('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code === 0) resolve()
      else reject(new Error(`ffmpeg stopped (${code}): ${errors.trim()}`))
    })
  })
}

async function filmAsset(name: string): Promise<Buffer> {
  const raw = await useStorage('assets:server').getItemRaw(
    `fifteen-seconds/${name}`,
  )
  if (!raw) throw new Error(`Film asset ${name} is missing from this build.`)
  return Buffer.from(raw as Uint8Array)
}

export type FilmShotBytes = {
  kind: FilmShotFile['kind']
  bytes: Buffer
  extension: string
}

export type JoinedFilm = {
  upright: Buffer
  wide: Buffer | null
  poster: Buffer
}

export async function joinFilm(input: {
  shots: readonly FilmShotBytes[]
  music: Buffer | null
  maxBytes: number
  wide: boolean
}): Promise<JoinedFilm> {
  const folder = await mkdtemp(path.join(tmpdir(), 'kr-film-'))
  const at = (name: string) => path.join(folder, name)
  try {
    const shots: FilmShotFile[] = []
    for (const [index, shot] of input.shots.entries()) {
      const extension = shot.extension.replace(/[^a-z0-9]/gi, '') || 'bin'
      const file = at(`shot-${index}.${extension}`)
      await writeFile(file, shot.bytes)
      shots.push({ path: file, kind: shot.kind })
    }
    await writeFile(at('label.png'), await filmAsset('label.png'))
    if (input.music) await writeFile(at('music.mp3'), input.music)

    const cut = async (shape: FilmShape) => {
      const card = at(`card-${shape}.mp4`)
      await writeFile(card, await filmAsset(`card-${shape}.mp4`))
      for (const scale of [1, 0.7, 0.45]) {
        await ffmpeg(
          filmJoinArgs({
            shape,
            cardPath: card,
            labelPath: at('label.png'),
            shots,
            musicPath: input.music ? at('music.mp3') : null,
            outputPath: at(`${shape}.mp4`),
            maxBytes: input.maxBytes,
            scale,
          }),
        )
        const film = await readFile(at(`${shape}.mp4`))
        if (film.length <= input.maxBytes) return film
      }
      throw new Error('The joined film is larger than the database can store.')
    }

    const upright = await cut('upright')
    await ffmpeg(filmPosterArgs(at('upright.mp4'), at('poster.webp')))
    const poster = await readFile(at('poster.webp'))
    return { upright, wide: input.wide ? await cut('wide') : null, poster }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}
