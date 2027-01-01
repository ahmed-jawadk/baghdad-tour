/** Opens the finished files exactly as the game will, and checks them against reality. Fails loudly when something is wrong. */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { distanceToLine } from '../src/engine/world/geometry.ts'
import { blocksOf } from '../src/shared/blocks.ts'
import { decodeFar, TILES_PER_CHUNK } from '../src/shared/far.ts'
import { lonLatToWorld } from '../src/shared/geo.ts'
import type { LandmarkSite } from '../src/shared/landmarks.ts'
import { formatName } from '../src/shared/streets.ts'
import {
  decodeTile,
  quantise,
  TILE_SIZE,
  tileIndex,
  tileKey,
  type Coordinates,
  type RoadPiece,
  type Tile,
} from '../src/shared/tile.ts'
import {
  FABRIC_FULL,
  type Districts,
  type Manifest,
  type StartingPlace,
  type TrafficSignal,
} from '../src/shared/world.ts'
import { FILES } from './config.ts'
import { HIDDEN_NAME } from './lib/names.ts'

const results: { ok: boolean; text: string }[] = []
const check = (ok: boolean, text: string): void => {
  results.push({ ok, text })
}

const manifest = JSON.parse(readFileSync(`${FILES.world}manifest.json`, 'utf8')) as Manifest
const folder = `${FILES.world}${manifest.build}/`
const districts = JSON.parse(readFileSync(`${folder}districts.json`, 'utf8')) as Districts
const places = JSON.parse(readFileSync(`${folder}places.json`, 'utf8')) as StartingPlace[]
const landmarks = JSON.parse(readFileSync(`${folder}landmarks.json`, 'utf8')) as LandmarkSite[]
const openTile = (file: string): Tile => decodeTile(gunzipSync(readFileSync(file)))

function inside(x: number, y: number, ring: Coordinates): boolean {
  let hit = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [ring[i], ring[i + 1], ring[j], ring[j + 1]] as [
      number,
      number,
      number,
      number,
    ]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
const insideShape = (x: number, y: number, rings: readonly Coordinates[]): boolean =>
  rings.filter((r) => inside(x, y, r)).length % 2 === 1

const pairsOf = (points: readonly number[]): (readonly [number, number])[] =>
  Array.from({ length: points.length / 2 }, (_, i) => [points[i * 2] ?? 0, points[i * 2 + 1] ?? 0])

// 1. Every listed tile exists, opens and holds sensible data.
const expected = manifest.tiles.flatMap((run) =>
  Array.from({ length: run.count }, (_, i) => tileKey(run.tx + i, run.ty)),
)
const tiles = new Map<string, Tile>()
let badPoints = 0
let outsideRoads = 0
let badHeights = 0
for (const key of expected) {
  const file = `${folder}tiles/${key}.bin`
  if (!existsSync(file)) continue
  const tile = openTile(file)
  tiles.set(key, tile)
  const [x0, y0] = [tile.tx * TILE_SIZE, tile.ty * TILE_SIZE]
  for (const road of tile.roads) {
    for (let i = 0; i < road.points.length; i += 2) {
      const [x, y] = [road.points[i] as number, road.points[i + 1] as number]
      if (!Number.isFinite(x) || !Number.isFinite(y)) badPoints++
      if (x < x0 - 0.06 || x > x0 + TILE_SIZE + 0.06 || y < y0 - 0.06 || y > y0 + TILE_SIZE + 0.06)
        outsideRoads++
    }
  }
  for (const b of tile.buildings) {
    // Only the open ground of a famous place may have no height.
    const open = b.landmark && b.height === 0
    if (!open && !(b.height >= 0.5 && b.height < 260)) badHeights++
  }
}
check(
  tiles.size === expected.length && readdirSync(`${folder}tiles`).length === expected.length,
  `all ${expected.length} tiles exist and open`,
)
check(
  badPoints === 0 && outsideRoads === 0,
  `road points are valid and inside their tile (${badPoints} invalid, ${outsideRoads} outside)`,
)
check(badHeights === 0, `building heights are between 0.5 and 260 m (${badHeights} wrong)`)

// 2. Roads continue across tile borders.
const borderEnds = new Map<string, number>()
const borderLimit = 256 * 20
for (const tile of tiles.values()) {
  for (const { points } of tile.roads) {
    for (const i of [0, points.length - 2]) {
      const [x, y] = [quantise(points[i] as number), quantise(points[i + 1] as number)]
      if (x % borderLimit !== 0 && y % borderLimit !== 0) continue
      const neighbours = [
        [x - 1, y - 1],
        [x + 1, y + 1],
        [x - 1, y + 1],
        [x + 1, y - 1],
      ].every(([a, b]) =>
        tiles.has(tileKey(tileIndex((a as number) / 20), tileIndex((b as number) / 20))),
      )
      if (neighbours) borderEnds.set(`${x},${y}`, (borderEnds.get(`${x},${y}`) ?? 0) + 1)
    }
  }
}
const loose = [...borderEnds.values()].filter((n) => n < 2).length
check(
  loose / borderEnds.size < 0.001,
  `roads join across tile borders (${borderEnds.size - loose} of ${borderEnds.size})`,
)

// 3. Known places are where they should be.
const nearbyRoads = (x: number, y: number, radius: number): RoadPiece[] => {
  const found: RoadPiece[] = []
  for (let tx = tileIndex(x - radius); tx <= tileIndex(x + radius); tx++) {
    for (let ty = tileIndex(y - radius); ty <= tileIndex(y + radius); ty++) {
      for (const road of tiles.get(tileKey(tx, ty))?.roads ?? []) {
        for (let i = 0; i < road.points.length; i += 2) {
          if (
            Math.hypot((road.points[i] as number) - x, (road.points[i + 1] as number) - y) <= radius
          ) {
            found.push(road)
            break
          }
        }
      }
    }
  }
  return found
}
const STREETS: readonly (readonly [string, number, number, string])[] = [
  ['Tahrir Square', 33.3278, 44.4087, 'ساحة التحرير'],
  ['Al-Sa’doun tunnel', 33.3278, 44.4087, 'نفق السعدون'],
  ['Al-Jumhuriya Bridge', 33.3245, 44.404, 'جسر الجمهورية'],
  ['Al-Mutanabbi Street', 33.3404, 44.3882, 'شارع المتنبي'],
  ['Al-Rashid Street', 33.3413, 44.3911, 'شارع الرشيد'],
  ['Al-A’imma Bridge', 33.3745, 44.3555, 'جسر الائمة'],
]
for (const [label, lat, lon, name] of STREETS) {
  const { x, y } = lonLatToWorld({ lat, lon })
  const found = nearbyRoads(x, y, 260).filter((r) => r.name?.ar.replaceAll('أ', 'ا') === name)
  check(
    found.length > 0,
    `${label} (${name}) is on the map${found.some((r) => r.level !== 0) ? `, level ${found.find((r) => r.level !== 0)?.level}` : ''}`,
  )
}

// 4. The Tigris is unbroken and every city bridge crosses it.
const isWater = (x: number, y: number): boolean =>
  (tiles.get(tileKey(tileIndex(x), tileIndex(y)))?.areas ?? []).some(
    (a) => a.kind === 'water' && insideShape(x, y, a.rings),
  )
const BRIDGES: readonly (readonly [string, string])[] = [
  ['Al-Muthanna', 'جسر المثنى بن حارثة الشيباني'],
  ['Al-A’imma', 'جسر الائمة'],
  ['Al-Sarafiya', 'جسر الصرافية'],
  ['Bab Al-Mu’azzam', 'جسر باب المعظم'],
  ['Al-Shuhada', 'جسر الشهداء'],
  ['Al-Ahrar', 'جسر الاحرار'],
  ['Al-Sinak', 'جسر السنك'],
  ['Al-Jumhuriya', 'جسر الجمهورية'],
  ['14 July', 'الجسر المعلق'],
  ['Al-Jadriya', 'جسر الجادرية'],
  ['Two-storey', 'الجسر ذو الطابقين'],
]
const overWater = new Map<string, number>()
for (const tile of tiles.values()) {
  for (const road of tile.roads) {
    if (road.level <= 0 || !road.name) continue
    const { points } = road
    for (let i = 0; i + 3 < points.length; i += 2) {
      const [ax, ay, bx, by] = points.slice(i, i + 4) as [number, number, number, number]
      if (isWater((ax + bx) / 2, (ay + by) / 2)) {
        const key = road.name.ar.replaceAll('أ', 'ا')
        overWater.set(key, (overWater.get(key) ?? 0) + Math.hypot(bx - ax, by - ay))
      }
    }
  }
}
for (const [label, name] of BRIDGES)
  check(
    (overWater.get(name) ?? 0) > 60,
    `${label} Bridge crosses water (${Math.round(overWater.get(name) ?? 0)} m)`,
  )

const overview = openTile(`${folder}overview.bin`)
const TIGRIS: readonly (readonly [string, number, number])[] = [
  ['Al-Jumhuriya', 33.3245, 44.404],
  ['Al-A’imma', 33.3745, 44.3555],
  ['Al-Jadriya', 33.2837, 44.3742],
]
const riverAt = TIGRIS.map(([, lat, lon]) => {
  const { x, y } = lonLatToWorld({ lat, lon })
  return overview.areas.findIndex((a) => a.kind === 'water' && insideShape(x, y, a.rings))
})
check(
  riverAt[0] !== -1 && new Set(riverAt).size === 1,
  `The river is one piece from ${TIGRIS.map(([label]) => label).join(' to ')}, without banks across it`,
)

// 5. Districts and starting places.
check(districts.municipalities.length === 15, `${districts.municipalities.length} municipalities`)
check(
  districts.neighbourhoods.length >= 99,
  `${districts.neighbourhoods.length} neighbourhoods, ${districts.neighbourhoods.filter((n) => n.estimated).length} with an estimated municipality`,
)
const qahira = districts.neighbourhoods.find((n) => n.ar === 'حي القاهرة')
check(qahira?.municipality === 'adhamiya', 'Hayy Al-Qahira belongs to Al-Adhamiyah')
const belongs = (hood: string, municipality: string): void =>
  check(
    districts.neighbourhoods.find((n) => n.ar === hood)?.municipality === municipality,
    `${hood} belongs to ${municipality}, as on the map of Amanat Baghdad`,
  )
belongs('معسكر الرشيد', 'karrada')
belongs('حي طارق', 'sadr-1')
const covered = new Set(places.map((p) => p.municipality))
check(
  places.length >= 20 && covered.size === 15,
  `${places.length} starting places in ${covered.size} municipalities (missing: ${
    districts.municipalities
      .filter((m) => !covered.has(m.id))
      .map((m) => m.id)
      .join(', ') || 'none'
  })`,
)
for (const place of places) {
  const roads = nearbyRoads(place.x, place.y, 1)
  const names = [...new Set(roads.flatMap((r) => (r.name ? [formatName(r.name, 'en')] : [])))]
  const model = landmarks.find(({ shapes }) =>
    shapes.some((rings) => insideShape(place.x, place.y, rings.slice(0, 1))),
  )
  check(
    roads.length > 0 || model !== undefined,
    `start: ${place.en} (${place.municipality}) at ${names.join(' / ') || `the road of ${model?.id}`}`,
  )
}
check(
  places.filter((p) => p.default).length === 1 && places.find((p) => p.default)?.id === 'tahrir',
  'Tahrir Square is the default start',
)

// 6. No name from the former regime is shown.
const shown = [...tiles.values()].flatMap((t) =>
  [...t.roads, ...t.areas, ...t.buildings].flatMap((f) => [f.name?.ar ?? '', f.name?.en ?? '']),
)
check(!shown.some((n) => new RegExp(HIDDEN_NAME).test(n)), 'no hidden names are shown')
check(shown.includes('جسر الوليد'), 'the owner’s name for the southern motorway bridge is shown')
for (const name of ['كرادة خارج', 'شارع الصليخ', 'قناة الجيش', 'شارع العطارين'])
  check(shown.includes(name), `the name that people use is shown: ${name}`)
for (const name of ['شارع حيفا', 'شارع ابو نؤاس', 'شارع كرادة داخل'])
  check(shown.includes(name), `a well-known name stays: ${name}`)

// 7. The far-away picture covers the city: built up at Tahrir, empty on the river.
const { cell, west, north, columns, rows } = manifest.fabric
const fabric = gunzipSync(readFileSync(`${folder}fabric.bin`))
/** Average cover of 9 × 9 squares around a point. */
const builtUp = (x: number, y: number): number => {
  const [column, row] = [Math.floor((x - west) / cell), Math.floor((north - y) / cell)]
  let sum = 0
  for (let dx = -4; dx <= 4; dx++)
    for (let dy = -4; dy <= 4; dy++) sum += fabric[(row + dy) * columns + column + dx] ?? 0
  return Math.round((sum / 81 / FABRIC_FULL) * 100)
}
check(fabric.length === columns * rows, `the far picture has ${columns} × ${rows} squares`)
const home = places.find((p) => p.ar === 'حي القاهرة')
const cover = home ? builtUp(home.x, home.y) : 0
const river = lonLatToWorld({ lat: 33.3245, lon: 44.404 })
check(cover > 25, `the far picture is built up in Hayy Al-Qahira (${cover}%)`)
check(builtUp(river.x, river.y) < 5, `and empty on the river (${builtUp(river.x, river.y)}%)`)

// 8. Bridges and tunnels have a height, and roads meet at the same height everywhere.
const heightsAt = new Map<string, number[]>()
const steep: string[] = []
let wrongCount = 0
for (const tile of tiles.values()) {
  for (const { points, heights, kind } of tile.roads) {
    if (heights && heights.length !== points.length / 2) wrongCount++
    const last = points.length / 2 - 1
    for (let i = 0; i <= last; i++) {
      const [x, y, h] = [points[i * 2] as number, points[i * 2 + 1] as number, heights?.[i] ?? 0]
      if (i < last && heights && kind !== 'path' && kind !== 'pedestrian') {
        const run = Math.hypot((points[i * 2 + 2] as number) - x, (points[i * 2 + 3] as number) - y)
        // Points are rounded to 5 cm, so very short pieces say nothing about the slope.
        if (run > 3 && Math.abs((heights[i + 1] as number) - h) / run > 0.2)
          steep.push(`${kind} at ${x.toFixed(0)} ${y.toFixed(0)}`)
      }
      if (i !== 0 && i !== last) continue
      if (quantise(x) % borderLimit !== 0 && quantise(y) % borderLimit !== 0) continue
      const key = `${quantise(x)},${quantise(y)}`
      heightsAt.set(key, [...(heightsAt.get(key) ?? []), h])
    }
  }
}
// A road under a bridge may cross the border at the same point, so two different pairs are fine.
const steps = [...heightsAt.values()].filter(
  (list) => list.length === 2 && Math.abs((list[0] as number) - (list[1] as number)) > 0.06,
).length
check(wrongCount === 0, `every road point has its height (${wrongCount} roads wrong)`)
check(steps === 0, `roads have the same height on both sides of a tile border (${steps} steps)`)
check(
  steep.length === 0,
  `no road is steeper than 20% (${steep.length ? steep.join(', ') : '0 pieces'})`,
)

const heightNear = (label: string, lat: number, lon: number, name: string): number[] => {
  const { x, y } = lonLatToWorld({ lat, lon })
  const found = nearbyRoads(x, y, 120).filter((r) => r.name?.ar === name)
  if (found.length === 0) check(false, `${label} was not found`)
  return found.flatMap((r) => r.heights ?? [0])
}
const underpass = heightNear('the Tahrir underpass', 33.3278, 44.4087, 'نفق السعدون')
check(Math.min(...underpass) === -5.5, `the Tahrir underpass is ${Math.min(...underpass)} m deep`)
const bridge = heightNear('Al-Jumhuriya Bridge', 33.3245, 44.404, 'جسر الجمهورية')
// 6 m like all bridges over the river, and the 2.5 m that it rises to its middle.
check(Math.max(...bridge) === 8.5, `Al-Jumhuriya Bridge is ${Math.max(...bridge)} m high`)

// 9. The far city holds the same buildings, in the same tiles.
let farBoxes = 0
let farMissing = 0
let tallestFar = 0
for (const { cy, cx, count } of manifest.far) {
  for (let i = 0; i < count; i++) {
    const chunk = decodeFar(gunzipSync(readFileSync(`${folder}far/${cx + i}_${cy}.bin`)))
    chunk.tiles.forEach((boxes, t) => {
      const key = tileKey(
        chunk.cx * TILES_PER_CHUNK + (t % TILES_PER_CHUNK),
        chunk.cy * TILES_PER_CHUNK + Math.floor(t / TILES_PER_CHUNK),
      )
      farBoxes += boxes.length
      for (const { height } of boxes) tallestFar = Math.max(tallestFar, height)
      const close = tiles.get(key)?.buildings.flatMap(blocksOf).length ?? 0
      if (boxes.length > close) farMissing++
    })
  }
}
const allBuildings = [...tiles.values()].reduce((sum, t) => sum + t.buildings.length, 0)
check(
  farMissing === 0 && farBoxes > allBuildings * 0.93,
  `the far city has ${farBoxes} of ${allBuildings} buildings (${farMissing} tiles don't match)`,
)

const tallest = [...tiles.values()].reduce(
  (most, t) => t.buildings.reduce((m, b) => Math.max(m, b.height), most),
  0,
)
check(
  Math.abs(tallest - tallestFar) <= 0.5,
  `the tallest building is ${tallest} m close by and ${tallestFar} m from far away`,
)

// 10. Famous places have their own models, and no plain building stands in the same place.
const models = [...tiles.values()].flatMap((t) => t.buildings.filter((b) => b.landmark))
const homeless = landmarks.filter(
  ({ x, y }) => !models.some(({ rings }) => insideShape(x, y, rings.slice(0, 1))),
)
check(landmarks.length >= 31, `${landmarks.length} famous places have a position`)
check(
  homeless.length === 0,
  `the detailed city leaves room for all of them${homeless.length ? `, but not for ${homeless.map((l) => l.id).join(', ')}` : ''}`,
)

// 11. Heights that we corrected, and things from the map that stand beside our streets.
const highestAt = (x: number, y: number): number =>
  Math.max(
    0,
    ...(tiles.get(tileKey(tileIndex(x), tileIndex(y)))?.buildings ?? [])
      .filter(({ rings }) => insideShape(x, y, rings))
      .map(({ height }) => height),
  )
for (const [name, x, y, height] of [
  ['برج جامعة بغداد', -2944, -5984, 82.7],
  ['فندق ريحان روتانا', -4079, -1752, 120],
  ['عمارة عبود', -1457, 1289, 29],
  ['كايرو مول', -1641, 5122, 35],
] as const)
  check(highestAt(x, y) === height, `${name} is ${highestAt(x, y)} m high`)
check(highestAt(-2193, -5298) === 0, 'nothing of ours stands in قوس جامعة بغداد')

const lists = [...tiles.values()]
const planted = lists.flatMap(({ trees, ...tile }) =>
  [...pairsOf(trees.palms), ...pairsOf(trees.leafy)].map((place) => ({ place, tile })),
)
const lamps = lists.flatMap(({ lamps, ...tile }) =>
  lamps.map(({ x, y }) => ({ place: [x, y] as const, tile })),
)
const onAsphalt = [...planted, ...lamps].filter(({ place: [x, y], tile }) =>
  tile.roads.some(
    (r) =>
      r.level === 0 &&
      r.kind !== 'path' &&
      r.kind !== 'pedestrian' &&
      distanceToLine(x, y, r.points) < r.width / 2,
  ),
)
check(planted.length > 9000, `${planted.length} trees from the map`)
check(lamps.length > 2000, `${lamps.length} street lamps from the map`)
check(onAsphalt.length === 0, `${onAsphalt.length} of them stand on the asphalt`)
const strips = lists.flatMap((t) => t.medians)
check(strips.length > 3000, `${strips.length} pieces of middle strip`)

// 12. Every traffic light stands on a street for vehicles.
const signals = JSON.parse(readFileSync(`${folder}signals.json`, 'utf8')) as TrafficSignal[]
const astray = signals.filter(
  ({ x, y }) => !nearbyRoads(x, y, 1).some((r) => r.level === 0 && r.kind !== 'path'),
)
check(signals.length >= 80, `${signals.length} traffic lights`)
check(astray.length === 0, `${astray.length} of them stand beside the street`)

const failed = results.filter((r) => !r.ok)
results.forEach((r) => console.log(`${r.ok ? '  ok ' : 'FAIL '} ${r.text}`))
const buildings = [...tiles.values()].flatMap((t) => t.buildings)
console.log(
  `\n${results.length - failed.length} of ${results.length} checks passed. ${buildings.length} buildings, ${buildings.filter((b) => b.heightEstimated).length} with an estimated height.`,
)
process.exitCode = failed.length ? 1 : 0
