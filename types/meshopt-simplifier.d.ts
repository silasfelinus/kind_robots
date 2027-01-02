declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    supported: boolean
    ready: Promise<void>
    simplifyWithAttributes: (
      indices: Uint32Array,
      positions: Float32Array,
      positionStride: number,
      attributes: Float32Array,
      attributeStride: number,
      attributeWeights: number[],
      locked: Uint8Array | null,
      targetIndexCount: number,
      targetError: number,
      flags?: ('LockBorder' | 'ErrorAbsolute' | 'Regularize' | 'Permissive')[],
    ) => [Uint32Array, number]
  }
}
