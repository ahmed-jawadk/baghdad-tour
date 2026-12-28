import { BLACK, STEEL, VehicleWriter, type Coat, type ModelData } from './vehicle-writer.ts'

const LENSES: readonly Coat[] = [
  { colour: '#5a1512', gloss: 0.5, lamp: 3 },
  { colour: '#5e4310', gloss: 0.5, lamp: 4 },
  { colour: '#0f4a2c', gloss: 0.5, lamp: 5 },
]

/** A traffic light on a pole. It looks towards the traffic, so towards +z. */
export function trafficLight(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  shape.tube(
    [
      [0, 0, 0],
      [0, 3.05, 0],
    ],
    0.055,
    STEEL,
    10,
    1,
  )
  shape.turned(
    [0, 0.09, 0],
    [
      [-0.1, 0.09],
      [0.1, 0.09],
    ],
    STEEL,
    10,
  )
  shape.block([0, 3.35, 0.03], [0.34, 1.02, 0.2], BLACK)
  shape.block([0, 3.35, 0], [0.52, 1.2, 0.025], BLACK)
  LENSES.forEach((lens, i) => {
    const y = 3.67 - i * 0.32
    shape.ball([0, y, 0.125], [0.115, 0.115, 0.03], lens)
    if (!shape.fine) return
    // A small roof above each lens keeps the sun out.
    shape.ring([0, y, 0.13], 0.128, [0.001, 0.006], BLACK, { from: 0, to: 180 })
    shape.block([0, y + 0.13, 0.2], [0.24, 0.012, 0.16], BLACK)
  })
  return shape.model()
}
