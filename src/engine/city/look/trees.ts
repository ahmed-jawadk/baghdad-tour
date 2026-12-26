import { CanvasTexture, DoubleSide, MeshLambertNodeMaterial, SRGBColorSpace } from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  cos,
  float,
  Fn,
  mix,
  normalGeometry,
  positionGeometry,
  positionWorld,
  sin,
  smoothstep,
  texture,
  transformNormalToView,
  uv,
  vec3,
  color,
} from 'three/tsl'
import { seededRandom } from '@/shared/random.ts'
import { chance, time, type Vec3, type Vec4 } from './parts.ts'

export const TREE_PLACE = 'treePlace'
const place = attribute(TREE_PLACE, 'vec4') as unknown as Vec4

/**
 * The picture for both kinds of tree, painted when the game starts.
 * Left half: a bunch of leaves. Right half: one long palm leaf, with its stem along the middle.
 */
export function createLeafPicture(): CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size * 2
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot paint leaves')
  const random = seededRandom(5)
  const green = (from: number, spread: number): string => {
    const light = from + random() * spread
    return `rgb(${light * 0.93} ${light} ${light * 0.62})`
  }
  for (let i = 0; i < 1100; i++) {
    const [angle, away] = [random() * Math.PI * 2, Math.sqrt(random()) * size * 0.43]
    const [x, y] = [size / 2 + Math.cos(angle) * away, size / 2 + Math.sin(angle) * away]
    context.save()
    context.translate(x, y)
    context.rotate(random() * Math.PI * 2)
    context.fillStyle = green(95, 120)
    context.beginPath()
    context.ellipse(0, 0, 5 + random() * 3.5, 2.2 + random() * 1.4, 0, 0, Math.PI * 2)
    context.fill()
    context.restore()
  }
  // The palm leaf grows from the bottom of the picture to the top.
  const middle = size * 1.5
  context.lineCap = 'round'
  for (let i = 0; i < 74; i++) {
    const along = i / 74
    const y = size * (0.97 - along * 0.9)
    const length = size * 0.46 * Math.sin(Math.PI * Math.min(1, along * 0.82 + 0.16)) ** 0.7
    for (const side of [-1, 1]) {
      context.strokeStyle = green(110, 80)
      context.lineWidth = 3.6 - along * 1.2
      context.beginPath()
      context.moveTo(middle, y)
      context.lineTo(middle + side * length, y - length * (0.42 + random() * 0.16))
      context.stroke()
    }
  }
  context.strokeStyle = 'rgb(176 170 112)'
  context.lineWidth = 6
  context.beginPath()
  context.moveTo(middle, size)
  context.lineTo(middle, size * 0.08)
  context.stroke()
  const picture = new CanvasTexture(canvas)
  picture.colorSpace = SRGBColorSpace
  picture.anisotropy = 4
  return picture
}

/** One material for trunks and leaves. Where the picture is empty, nothing is drawn. */
export function createTreeMaterial(leaves: CanvasTexture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ side: DoubleSide })
  material.name = 'trees'
  /** 0 for the trunk, 1 for leaves. */
  const leafy = attribute('leafy', 'float') as unknown as ReturnType<typeof float>
  const shade = attribute('shade', 'float') as unknown as ReturnType<typeof float>
  const [size, angle] = [place.z, place.w]
  const [c, s] = [cos(angle), sin(angle)]
  const turned = (v: Vec3): Vec3 =>
    vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s)))

  material.positionNode = Fn(() => {
    const own = turned(positionGeometry).mul(size)
    // A light wind: the higher, the more it moves.
    const phase = time.mul(1.1).add(place.x.mul(0.31)).add(place.y.mul(0.17))
    const sway = sin(phase)
      .add(sin(phase.mul(2.3).add(own.y)).mul(0.4))
      .mul(own.y)
      .mul(0.008)
    return own.add(vec3(place.x.add(sway), 0, place.y.add(sway.mul(0.6))))
  })()
  // Leaves are lit like one round crown. Lit one by one, they would look like loose paper.
  material.normalNode = transformNormalToView(turned(normalGeometry).toVarying('treeNormal'))

  const picture = texture(leaves, uv())
  const own = chance(place.x.mul(3).floor(), place.y.mul(3).floor(), float(5)).toVarying('treeOwn')
  // A tree right in front of the camera would fill the whole screen, so it steps aside.
  const clear = smoothstep(3, 6, positionWorld.sub(cameraPosition).length())
  material.opacityNode = mix(float(1), picture.a, leafy).mul(clear)
  material.alphaTest = 0.42
  material.colorNode = Fn(() => {
    const dusty = mix(color('#6d8a48'), color('#97a066'), own)
    const bark = color('#7d6a50').mul(positionWorld.y.mul(9).sin().mul(0.12).add(0.9))
    return mix(bark, picture.rgb.mul(dusty).mul(1.7), leafy).mul(shade)
  })()
  return material
}
