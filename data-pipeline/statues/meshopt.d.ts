/** Three.js ships this library without types. Only what we use. See https://github.com/zeux/meshoptimizer/tree/master/js */
declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    readonly ready: Promise<void>
    simplifyWithAttributes(
      indices: Uint32Array,
      positions: Float32Array,
      positionStride: number,
      attributes: Float32Array,
      attributeStride: number,
      weights: readonly number[],
      locked: Uint8Array | null,
      targetIndexCount: number,
      targetError: number,
    ): [indices: Uint32Array, error: number]
  }
}
