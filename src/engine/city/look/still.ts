import { RenderObjectRefreshType, type NodeMaterial } from 'three/webgpu'

/**
 * Tells Three.js that objects with this material never move or change.
 *
 * Three.js prepares every object with its own shader code again for every picture, in case something changed. That took
 * most of the processor time. Here an object is prepared once, and then only the values that all objects share,
 * such as the camera, the shadows and the time.
 */
class StillObserver {
  private readonly prepared = new WeakSet<object>()
  private lastRender = -1

  needsRefresh(object: object, { renderId }: { readonly renderId: number }): number {
    const first = !this.prepared.has(object)
    const newPicture = this.lastRender !== renderId
    this.lastRender = renderId
    if (first) {
      this.prepared.add(object)
      return RenderObjectRefreshType.FULL
    }
    return newPicture ? RenderObjectRefreshType.SHARED : RenderObjectRefreshType.NONE
  }
}

/** Use it only for materials whose own values and pictures never change. Shared values need `renderGroup`. */
export function standsStill<T extends NodeMaterial>(material: T): T {
  material.setupObserver = () =>
    new StillObserver() as unknown as ReturnType<NodeMaterial['setupObserver']>
  return material
}
