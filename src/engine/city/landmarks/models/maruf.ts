import { at } from '@/shared/outline.ts'
import type { LandmarkSite } from '@/shared/landmarks.ts'
import type { MeshWriter } from '@/engine/city/build/mesh-writer.ts'
import { Shaper } from '../kit/shaper.ts'
import { blockOf, outlineOf, roundOf, type ModelBuilder } from '../model.ts'
import { addAnnex } from './maruf/annex.ts'
import { addDriveway } from './maruf/driveway.ts'
import { addGable } from './maruf/gable.ts'
import { addHall } from './maruf/hall.ts'
import { DOME, GABLE, MINARET, RIM, ringAt, WALLS } from './maruf/sizes.ts'
import { addDome, addMinaret } from './maruf/towers.ts'

/**
 * جامع الشيخ معروف الكرخي: seen from the air a large eye, with two wings of blue tiles, a white roof between them and a
 * blue dome in the middle. Nobody has drawn it on the map, so its outline and all sizes were measured in photos.
 */
export const buildMaruf: ModelBuilder = (site, { main, near, lattice, floors }) => {
  const model = standBehindFront(site, main)
  const fine = model.into(near)
  addHall(model)
  addGable(model, fine)
  addDome(model.at(0, -DOME.behind))
  // An eighth of a turn, so that one of its eight sides looks at the street.
  const tower = model.at(0, -MINARET.behind, Math.PI / 8)
  addMinaret(tower, tower.into(near))
  const annex = outlineOf(site, 1)
  addAnnex(model, model.localRing(annex))
  const half = GABLE.half
  return [
    { ring: model.worldRing(ringAt(WALLS.share)), foot: -0.5, top: RIM.up },
    { ring: model.worldRing(ringAt(1)), foot: RIM.up - RIM.thick, top: RIM.up + 2 },
    roundOf(model, [0, -DOME.behind], DOME.radius, RIM.up, DOME.top),
    roundOf(model, [0, -MINARET.behind], MINARET.shaft, RIM.up, MINARET.corbel),
    roundOf(model, [0, -MINARET.behind], MINARET.roof, MINARET.corbel, MINARET.tip),
    blockOf(model, [-half, -GABLE.deep, half, GABLE.out], -0.5, GABLE.deck + GABLE.high * 0.8),
    { ring: annex, foot: -0.5, top: 6.2 },
    ...addDriveway(model, { main: model, fine, lattice: model.into(lattice), floors }),
  ]
}

/** The first side of its outline is the front of the gable, from left to right. */
function standBehindFront({ id, shapes }: LandmarkSite, mesh: MeshWriter): Shaper {
  const ring = shapes[0]?.[0]
  if (!ring) throw new Error(`${id} has no outline`)
  const [ax, ay, bx, by] = [at(ring, 0), at(ring, 1), at(ring, 2), at(ring, 3)]
  const middle = new Shaper(mesh, (ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax))
  return middle.at(0, -GABLE.out)
}
