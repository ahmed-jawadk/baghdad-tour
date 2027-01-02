import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshLambertNodeMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Object3D,
} from 'three/webgpu'
import zawraaLeft from '@/assets/murals/zawraa-left.webp?url'
import zawraaRight from '@/assets/murals/zawraa-right.webp?url'
import { freeMesh } from '../shapes.ts'
import type { Mural, MuralName } from './model.ts'

/** Real works of art, as pictures. Where each one comes from stands in CREDITS.md. */
const FILES: Readonly<Record<MuralName, string>> = {
  'zawraa-left': zawraaLeft,
  'zawraa-right': zawraaRight,
}

function geometryOf({ corners }: Mural, x: number, y: number): BufferGeometry {
  const geometry = new BufferGeometry()
  const position = corners.flatMap(([east, north, up]) => [east - x, up, y - north])
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1])
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

/** The murals of one famous place. Their pictures are only loaded for somebody who comes close. */
export class MuralWalls {
  private readonly walls: Mesh<BufferGeometry, MeshLambertNodeMaterial>[] = []
  private gone = false

  constructor(
    parent: Object3D,
    place: { readonly x: number; readonly y: number; readonly murals: readonly Mural[] },
    onChange: () => void,
  ) {
    for (const mural of place.murals) void this.hang(parent, mural, place, onChange)
  }

  dispose(): void {
    this.gone = true
    for (const wall of this.walls) {
      wall.material.map?.dispose()
      wall.material.dispose()
      freeMesh(wall)
    }
    this.walls.length = 0
  }

  private async hang(
    parent: Object3D,
    mural: Mural,
    { x, y }: { readonly x: number; readonly y: number },
    onChange: () => void,
  ): Promise<void> {
    try {
      const picture = await new TextureLoader().loadAsync(FILES[mural.name])
      if (this.gone) {
        picture.dispose()
        return
      }
      picture.colorSpace = SRGBColorSpace
      picture.anisotropy = 8
      const wall = new Mesh(
        geometryOf(mural, x, y),
        new MeshLambertNodeMaterial({ map: picture, name: 'mural' }),
      )
      wall.position.set(x, 0, -y)
      wall.updateMatrixWorld()
      wall.matrixAutoUpdate = false
      wall.receiveShadow = true
      parent.add(wall)
      this.walls.push(wall)
      onChange()
    } catch (error) {
      // The wall stays plain, and the game goes on.
      console.error(`The mural ${mural.name} is missing: ${String(error)}`)
    }
  }
}
