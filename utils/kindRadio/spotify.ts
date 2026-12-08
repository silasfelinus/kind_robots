// /utils/kindRadio/spotify.ts
//
// Spotify stations play in Spotify's own free embed player, which needs no
// credentials and lets a listener with a Spotify login hear full tracks.
// Silas, 2026-12-08 PT: keep only this free embed; no Spotify API, account
// connect or per-family playlists for now.

export type KindRadioSpotifyCard = {
  playlist: string
  embedUrl: string
  openUrl: string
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

export function spotifyCard(playlist: string): KindRadioSpotifyCard {
  return {
    playlist,
    embedUrl: spotifyEmbedUrl(playlist),
    openUrl: spotifyOpenUrl(playlist),
  }
}
