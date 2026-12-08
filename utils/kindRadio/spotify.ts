// /utils/kindRadio/spotify.ts
//
// Spotify stations play in Spotify's own embed player, which needs no
// credentials and lets a listener with a Spotify login hear full tracks.

export type KindRadioSpotifyCard = {
  playlist: string
  embedUrl: string
  openUrl: string
  apiConfigured: boolean
  name: string | null
  image: string | null
  tracks: number | null
}

const PLAYLIST_ID = /^[A-Za-z0-9]{10,40}$/

export function isSpotifyPlaylistId(value: string): boolean {
  return PLAYLIST_ID.test(value)
}

export function spotifyEmbedUrl(playlist: string): string {
  return `https://open.spotify.com/embed/playlist/${playlist}?utm_source=generator&theme=0`
}

export function spotifyOpenUrl(playlist: string): string {
  return `https://open.spotify.com/playlist/${playlist}`
}

export function spotifyFallbackCard(playlist: string): KindRadioSpotifyCard {
  return {
    playlist,
    embedUrl: spotifyEmbedUrl(playlist),
    openUrl: spotifyOpenUrl(playlist),
    apiConfigured: false,
    name: null,
    image: null,
    tracks: null,
  }
}
