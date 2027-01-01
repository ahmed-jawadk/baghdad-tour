import {
  ACESFilmicToneMapping,
  Color,
  DataTexture,
  DirectionalLight,
  GPUTimer,
  Group,
  HemisphereLight,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  RGBAFormat,
  Scene,
  SRGBColorSpace,
  UnsignedByteType,
  WebGPURenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
} from 'three/webgpu'
import { texture } from 'three/tsl'
import { CAMERA, SKY, SUN, type Quality } from '@/config/city.ts'
import type { CityFiles } from '@/engine/world/city-index.ts'
import { NUMBERS_PER_FAR_BOX } from '@/shared/far.ts'
import { ROOF_COLOURS, WALL_COLOURS } from '@/shared/building-look.ts'
import { FABRIC_FULL } from '@/shared/world.ts'
import type { OverviewMeshes } from './build/tile-build.ts'
import { NUMBERS_PER_BOX } from './build/box-writer.ts'
import { rgb } from './build/mesh-writer.ts'
import { leafTree } from './build/tree-shapes.ts'
import { createFarMaterial } from './look/boxes.ts'
import { createFacadeMaterial } from './look/facade.ts'
import { createGroundMaterial, createLandMaterial, createOpeningMaterial } from './look/ground.ts'
import { createKitMaterial, createRailingMaterial } from './look/kit-boxes.ts'
import { createLatticeMaterial } from './look/lattice.ts'
import { createGoodsPicture } from './look/goods-picture.ts'
import { DRAW_ORDER } from './look/layers.ts'
import { createNoise } from './look/noise.ts'
import { time } from './look/parts.ts'
import { ShadowRings } from './look/shadow-rings.ts'
import { createSignSheet } from './look/sign-sheet.ts'
import { standsStill } from './look/still.ts'
import { haze, skyBackground, SUN_DIRECTION } from './look/sky.ts'
import { TileMask } from './look/tile-mask.ts'
import { createFleetMaterial } from '@/engine/traffic/fleet-look.ts'
import { createLeafPicture, createTreeMaterial } from './look/trees.ts'
import { createWaterMaterial } from './look/water.ts'
import {
  ballAround,
  boxGeometry,
  farGeometry,
  meshGeometry,
  sampleMesh,
  treeGeometry,
} from './shapes.ts'
import type { TileMaterials } from './tile-layer.ts'

/** Metres. Larger than anybody can see through the haze. */
const PLAIN_SIZE = 120_000
const EXPOSURE = 0.66

/** Roof colours in the first row and wall colours in the second. */
function createPalette(): DataTexture {
  const width = 16
  const data = new Uint8Array(width * 2 * 4)
  const write = (colours: readonly string[], row: number): void =>
    colours.forEach((hex, i) => data.set([...rgb(hex), 255], (row * width + i) * 4))
  write(ROOF_COLOURS, 0)
  write(WALL_COLOURS, 1)
  const palette = new DataTexture(data, width, 2, RGBAFormat, UnsignedByteType)
  palette.colorSpace = SRGBColorSpace
  palette.needsUpdate = true
  return palette
}

/** Sky, sun, ground, river and all materials: everything that is there before the first building. */
export class Stage {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(CAMERA.angle, 1, CAMERA.near, CAMERA.far)
  readonly renderer: WebGPURenderer
  readonly mask: TileMask
  readonly shadows: ShadowRings
  readonly tileMaterials: TileMaterials
  readonly farMaterial: Material
  readonly vehicles: Material
  private readonly water: Material
  private readonly farGround: Material
  private readonly land: Material
  private readonly noise = createNoise()
  private readonly signs = createSignSheet()
  private readonly textures: Texture[]
  private readonly cover = texture(new DataTexture(new Uint8Array(4), 1, 1, RedFormat))
  /** Milliseconds the graphics card worked on the last picture. Only when measuring, and 0 when it can't tell. */
  graphicsTime = 0
  private readonly timer: GPUTimer | null
  private readonly samples: Group[] = []
  private readonly files: CityFiles

  constructor(
    canvas: HTMLCanvasElement,
    files: CityFiles,
    quality: Quality,
    { forceWebGL, measure }: { forceWebGL: boolean; measure: boolean },
  ) {
    this.files = files
    this.renderer = new WebGPURenderer({
      canvas,
      antialias: true,
      // Precise at every distance, so thin layers on the ground don't flicker far away.
      reversedDepthBuffer: true,
      powerPreference: 'high-performance',
      forceWebGL,
    })
    this.timer = measure ? new GPUTimer(this.renderer) : null
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = EXPOSURE
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap

    const sun = new DirectionalLight(SUN.colour, SUN.strength)
    sun.position.copy(SUN_DIRECTION).multiplyScalar(1000)
    sun.castShadow = true
    this.shadows = new ShadowRings(sun, quality)
    ;(sun.shadow as unknown as { shadowNode: ShadowRings }).shadowNode = this.shadows
    this.scene.add(sun, new HemisphereLight(SUN.sky, SUN.ground, SUN.ambient))
    this.shadows.addTo(this.scene)

    this.scene.background = new Color(SKY.horizon)
    this.scene.backgroundNode = skyBackground(this.noise)
    this.scene.fogNode = haze()

    this.mask = new TileMask(files.manifest.tiles)
    const leaves = createLeafPicture()
    const palette = createPalette()
    const goods = createGoodsPicture()
    this.textures = [this.noise, leaves, palette, goods, this.signs.picture]
    this.tileMaterials = {
      facade: standsStill(createFacadeMaterial(this.noise, goods)),
      ground: standsStill(createGroundMaterial(this.noise, null)),
      boxes: standsStill(createKitMaterial(this.noise, this.signs.picture)),
      railings: standsStill(createRailingMaterial()),
      lattice: standsStill(createLatticeMaterial()),
      trees: standsStill(createTreeMaterial(leaves)),
      opening: standsStill(createOpeningMaterial()),
    }
    this.vehicles = createFleetMaterial(this.signs.picture)
    this.farMaterial = createFarMaterial(this.noise, this.mask, palette)
    this.farGround = createGroundMaterial(this.noise, this.mask)
    this.water = createWaterMaterial(this.noise)
    this.land = this.addPlain()
  }

  get usesWebGPU(): boolean {
    return 'isWebGPUBackend' in this.renderer.backend
  }

  /**
   * Translates all shaders for this graphics card in the background. The first use of a shader would otherwise stop
   * everything for up to a few seconds. `far` is ready first: sky, ground, river and the far city.
   */
  prepare(motorcycle: Object3D): { far: Promise<void>; near: Promise<void> } {
    const ball = ballAround(1, 1)
    const sample = (geometry: BufferGeometry, material: Material, casts = true): Mesh => {
      const mesh = new Mesh(geometry, material)
      mesh.castShadow = casts
      mesh.receiveShadow = material !== this.tileMaterials.opening
      mesh.frustumCulled = false
      return mesh
    }
    const box = (): BufferGeometry => boxGeometry(new Float32Array(NUMBERS_PER_BOX), ball)
    const tower = farGeometry(new Float32Array(NUMBERS_PER_FAR_BOX), ball)
    const flat = (): BufferGeometry => meshGeometry(sampleMesh(), ball)
    const { facade, ground, boxes, railings, lattice, trees, opening } = this.tileMaterials
    const compile = (...samples: Mesh[]): Promise<void> => {
      const group = new Group().add(...samples)
      // Three.js forgets a shader when nothing uses it any more, so the samples stay until the end.
      this.samples.push(group)
      return this.renderer.compileAsync(group, this.camera, this.scene)
    }
    const far = compile(
      sample(new PlaneGeometry(), this.land, false),
      sample(flat(), this.water, false),
      sample(flat(), opening, false),
      sample(flat(), this.farGround, false),
      sample(flat(), ground, false),
      sample(tower, this.farMaterial),
    )
    const leaf = treeGeometry(leafTree(1, 1), new Float32Array(4), ball)
    // A picture on the graphics card can't change behind the back of still objects, so the signs come first.
    const near = Promise.all([far, this.signs.ready])
      .then(() =>
        compile(
          sample(flat(), facade),
          sample(box(), boxes),
          sample(box(), railings),
          sample(flat(), lattice, false),
          sample(leaf, trees),
        ),
      )
      .then(() => this.prepareHidden(motorcycle))
    return { far, near }
  }

  /** An object that is already part of the scene but not visible yet. */
  async prepareHidden(object: Object3D): Promise<void> {
    object.visible = true
    const ready = this.renderer.compileAsync(object, this.camera, this.scene)
    object.visible = false
    await ready
  }

  /** The river and the main roads of the whole city. */
  addOverview({ ground, water }: OverviewMeshes): void {
    const add = (mesh: Mesh, order: number): void => {
      mesh.renderOrder = order
      mesh.receiveShadow = order !== DRAW_ORDER.openings
      mesh.matrixAutoUpdate = false
      this.scene.add(mesh)
    }
    add(new Mesh(meshGeometry(ground, null), this.farGround), DRAW_ORDER.farGround)
    add(new Mesh(meshGeometry(water.surface, null), this.water), DRAW_ORDER.below)
    add(new Mesh(meshGeometry(water.banks, null), this.tileMaterials.ground), DRAW_ORDER.below)
    const { opening } = this.tileMaterials
    add(new Mesh(meshGeometry(water.openings, null), opening), DRAW_ORDER.openings)
  }

  /** How built up the city is, for the colour of the ground far away. */
  addCover(cover: Uint8Array<ArrayBuffer>): void {
    const { columns, rows } = this.files.manifest.fabric
    const picture = new DataTexture(
      cover.map((value) => (value * 255) / FABRIC_FULL),
      columns,
      rows,
      RedFormat,
      UnsignedByteType,
    )
    picture.generateMipmaps = true
    picture.minFilter = LinearMipmapLinearFilter
    picture.magFilter = LinearFilter
    picture.needsUpdate = true
    this.cover.value = picture
    this.textures.push(picture)
  }

  resize(width: number, height: number, sharpness: number): void {
    this.camera.aspect = width / height
    this.camera.fov = width < height ? CAMERA.uprightAngle : CAMERA.angle
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(sharpness)
    this.renderer.setSize(width, height, false)
  }

  render(seconds: number): void {
    time.value = seconds
    this.timer?.begin()
    this.renderer.render(this.scene, this.camera)
    void this.timer?.end().then((result) => (this.graphicsTime = result?.delta ?? 0))
  }

  dispose(): void {
    this.shadows.dispose()
    for (const root of [this.scene, ...this.samples])
      root.traverse((object) => {
        if (object instanceof Mesh) (object.geometry as BufferGeometry).dispose()
      })
    for (const material of [
      ...Object.values(this.tileMaterials),
      this.farMaterial,
      this.vehicles,
      this.farGround,
      this.land,
      this.water,
    ])
      (material as Material).dispose()
    this.textures.forEach((t) => t.dispose())
    this.mask.dispose()
    this.renderer.dispose()
  }

  private addPlain(): Material {
    const { cell, west, north, columns, rows } = this.files.manifest.fabric
    const material = createLandMaterial(this.noise, {
      picture: this.cover,
      west,
      north,
      width: columns * cell,
      height: rows * cell,
    })
    const plain = new Mesh(
      new PlaneGeometry(PLAIN_SIZE, PLAIN_SIZE).rotateX(-Math.PI / 2),
      material,
    )
    plain.receiveShadow = true
    plain.renderOrder = DRAW_ORDER.plain
    plain.matrixAutoUpdate = false
    this.scene.add(plain)
    return material
  }
}
