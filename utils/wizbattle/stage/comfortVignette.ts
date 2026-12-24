// Holodeck closes the edges of a headset's view while somebody runs. Nobody wears one here.
export class ComfortVignette {
  enabled: boolean
  constructor(_scene: unknown) {
    this.enabled = false
  }
  update(..._: unknown[]) {}
  dispose() {}
}
