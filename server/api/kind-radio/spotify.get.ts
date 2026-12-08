// /server/api/kind-radio/spotify.get.ts
//
// The Spotify station's card. The embed player works with no credentials at
// all; when SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET are set, the playlist's
// own name, cover and track count come from the Web API (client credentials).
// Missing or refused credentials fall back to the embed-only card.
import { defineEventHandler, getQuery, setHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  KIND_RADIO_SPOTIFY_PLAYLIST,
  KIND_RADIO_STATIONS,
} from '@/utils/kindRadio/stations'
import {
  spotifyEmbedUrl,
  spotifyOpenUrl,
  type KindRadioSpotifyCard,
} from '@/utils/kindRadio/spotify'

let cachedToken: { value: string; expiresAt: number } | null = null
const cachedCards = new Map<
  string,
  { card: KindRadioSpotifyCard; at: number }
>()
const CARD_TTL_MS = 6 * 60 * 60 * 1000

function spotifyConfigured(): boolean {
  return Boolean(
    process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET,
  )
}

async function spotifyToken(): Promise<string | null> {
  const id = process.env.SPOTIFY_CLIENT_ID
  const secret = process.env.SPOTIFY_CLIENT_SECRET
  if (!id || !secret) return null
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value
  }
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
    },
    body: 'grant_type=client_credentials',
  })
  if (!response.ok) return null
  const body = (await response.json()) as {
    access_token?: string
    expires_in?: number
  }
  if (!body.access_token) return null
  const lifetime = Math.max(60, (body.expires_in ?? 3600) - 60)
  cachedToken = {
    value: body.access_token,
    expiresAt: Date.now() + lifetime * 1000,
  }
  return cachedToken.value
}

async function playlistCard(playlist: string): Promise<KindRadioSpotifyCard> {
  const card: KindRadioSpotifyCard = {
    playlist,
    embedUrl: spotifyEmbedUrl(playlist),
    openUrl: spotifyOpenUrl(playlist),
    apiConfigured: spotifyConfigured(),
    name: null,
    image: null,
    tracks: null,
  }
  try {
    const token = await spotifyToken()
    if (!token) return card
    const response = await fetch(
      `https://api.spotify.com/v1/playlists/${playlist}?fields=name,images,tracks.total`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    if (!response.ok) return card
    const body = (await response.json()) as {
      name?: string
      images?: { url?: string }[]
      tracks?: { total?: number }
    }
    card.name = body.name ?? null
    card.image = body.images?.[0]?.url ?? null
    card.tracks = body.tracks?.total ?? null
  } catch {
    // The embed still plays; the card just stays plain.
  }
  return card
}

export default defineEventHandler(async (event) => {
  try {
    const requested = String(getQuery(event).station ?? 'kind-spotify')
    const station = KIND_RADIO_STATIONS.find(
      (item) => item.id === requested && item.source === 'spotify',
    )
    const playlist = station?.spotifyPlaylist ?? KIND_RADIO_SPOTIFY_PLAYLIST
    const cached = cachedCards.get(playlist)
    const card =
      cached && Date.now() - cached.at < CARD_TTL_MS
        ? cached.card
        : await playlistCard(playlist)
    if (card.name) cachedCards.set(playlist, { card, at: Date.now() })
    setHeader(event, 'Cache-Control', 'public, max-age=600')
    return {
      success: true,
      statusCode: 200,
      message: 'Spotify station.',
      data: card,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
