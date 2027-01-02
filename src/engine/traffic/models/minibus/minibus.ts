import { MINIBUS } from '../drawn-as.ts'
import { VehicleWriter, type ModelData } from '../vehicle-writer.ts'
import { addBesta } from './besta.ts'
import { addHiace } from './hiace.ts'
import { addPregio } from './pregio.ts'

/** الكيات: the minibuses that most people in Baghdad take. Three of them in one drawing, which saves draw calls. */
export function minibus(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  shape.only(MINIBUS.besta, () => addBesta(shape))
  shape.only(MINIBUS.pregio, () => addPregio(shape))
  shape.only(MINIBUS.hiace, () => addHiace(shape))
  return shape.model()
}
