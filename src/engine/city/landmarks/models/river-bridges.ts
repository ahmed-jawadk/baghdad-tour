import { DECK_EDGE } from '@/engine/city/build/railings.ts'
import { at } from '@/shared/outline.ts'
import type { BridgeDesign, Deck } from '../kit/bridge/design.ts'
import {
  addEndPillars,
  addFence,
  addFootpaths,
  addPosts,
  floorsOf,
  railingSolids,
} from '../kit/bridge/footpaths.ts'
import { addGirders, addRibs } from '../kit/bridge/girders.ts'
import { addLamps } from '../kit/bridge/lamps.ts'
import { addAbutments, addPiers } from '../kit/bridge/piers.ts'
import { Track } from '../kit/bridge/track.ts'
import { Shaper } from '../kit/shaper.ts'
import { layered, smooth } from '../kit/stuff.ts'
import type { ModelBuilder } from '../model.ts'

/** Two bridges of 1957 by the same engineers. Shape and sizes from their report and a photo of 2020. */
const TWINS = {
  girder: { middle: 1.75, pier: 4.3, end: 1.8, inner: [-0.34, 0.34] },
  ribs: 3.13,
  edge: 0.62,
  railing: 'bars',
  pier: { half: 1.6, look: 'rings' },
  lamp: 'arms',
} as const

const JUMHURIYA: BridgeDesign = {
  ...TWINS,
  paths: [1.5, 1.5],
  stuff: {
    steel: smooth('#ddb158'),
    shade: smooth('#6b5a3e'),
    trim: smooth('#e4bd68'),
    fence: smooth('#3f3a32'),
    pier: smooth('#b3a68f'),
    post: smooth('#5a5c5a'),
  },
}

/** Nobody has shown us the colour of today, so this one has the plain grey of steel. */
const AIMMA: BridgeDesign = {
  ...TWINS,
  paths: [1.6, 1.6],
  stuff: {
    steel: smooth('#8d938f'),
    shade: smooth('#535a58'),
    trim: smooth('#9aa09b'),
    fence: smooth('#4c5250'),
    pier: smooth('#b3a68f'),
    post: smooth('#5a5c5a'),
  },
}

/** The two older bridges, both green, with lattice railings and old lanterns. Read from photos of 2019 and 2024. */
const SISTERS = {
  girder: { middle: 1.5, pier: 3.5, end: 1.7, inner: [0] },
  ribs: 3.2,
  edge: 0.42,
  railing: 'diamonds',
  pier: { half: 1.3, look: 'lines' },
  lamp: 'lanterns',
} as const

const AHRAR: BridgeDesign = {
  ...SISTERS,
  // The wide footpath looks up the river, to جسر الشهداء.
  paths: [2.4, 1.3],
  kerb: { side: -1, colours: [smooth('#d9a92c'), smooth('#2b2b2b')] },
  stuff: {
    steel: smooth('#476f62'),
    shade: smooth('#375449'),
    trim: smooth('#4e7668'),
    fence: smooth('#476f62'),
    pier: layered('#e6e2d8'),
    post: smooth('#3b5a4f'),
  },
}

const SHUHADA: BridgeDesign = {
  ...SISTERS,
  paths: [2.9, 2.9],
  stuff: {
    steel: smooth('#5d8257'),
    shade: smooth('#466043'),
    trim: smooth('#668e5f'),
    fence: smooth('#5f8659'),
    pier: layered('#d8caa8'),
    post: smooth('#3b4d3f'),
  },
}

/** A steel bridge over the Tigris. Its road belongs to the streets of the city, and the map says where it runs. */
const bridge =
  (design: BridgeDesign): ModelBuilder =>
  ({ id, x, y, deck: line }, { main, near, lattice, floors }) => {
    if (!line) throw new Error(`${id} has no deck`)
    const { points, half, spans } = line
    const turn = Math.atan2(
      at(points, points.length - 1) - at(points, 1),
      at(points, points.length - 2) - at(points, 0),
    )
    const model = new Shaper(main, x, y, turn)
    const track = new Track(model, line)
    let along = 0
    const deck: Deck = {
      road: half,
      slab: half + DECK_EDGE,
      piers: spans.slice(0, -1).map((span) => (along += span)),
    }
    const close = new Track(model.into(near), line)
    addGirders(track, design, deck)
    addFootpaths(track, design, deck)
    addLamps(track, model, design, deck)
    addRibs(close, design, deck)
    addPosts(close, model.into(near), design, deck)
    addFence(track, model.into(lattice), design, deck)
    floors.push(...floorsOf(track, model, design, deck))
    return [
      ...addPiers(track, model, design, deck),
      ...addAbutments(track, model, design, deck),
      ...addEndPillars(track, model, design, deck),
      ...railingSolids(track, model, design, deck),
    ]
  }

export const buildJumhuriyaBridge = bridge(JUMHURIYA)
export const buildAhrarBridge = bridge(AHRAR)
export const buildShuhadaBridge = bridge(SHUHADA)
export const buildAimmaBridge = bridge(AIMMA)
