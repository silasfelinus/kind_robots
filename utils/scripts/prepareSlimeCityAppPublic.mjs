import { cp, mkdir, rm } from 'node:fs/promises'

// The website's public folder is ~600 MB of every game's art. The Slime City
// app bundles only its own static assets plus the shared icons; everything
// under /images and /api is fetched from the canonical origin at runtime.
const target = '.app-public/slime-city'
const folders = ['slime-city', 'slime-city-pvp']
const files = ['favicon.ico', 'icon-192x192.png', 'apple-touch-icon.png']

await rm(target, { recursive: true, force: true })
await mkdir(target, { recursive: true })
for (const folder of folders) {
  await cp(`public/${folder}`, `${target}/${folder}`, { recursive: true })
}
for (const file of files) {
  await cp(`public/${file}`, `${target}/${file}`)
}
console.log(`Slime City app public folder prepared at ${target}`)
