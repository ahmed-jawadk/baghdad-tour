import type { Footing, Terrain, Touch } from './terrain.ts'

type Meet = (x: number, y: number, radius: number, low: number, high: number) => Touch | null

/** The city with everything that moves in it: you can bump into a wall, and into a tuk-tuk. */
export class BusyTerrain implements Terrain {
  private readonly city: Terrain
  private readonly meet: Meet

  constructor(city: Terrain, meet: Meet) {
    this.city = city
    this.meet = meet
  }

  footing(x: number, y: number, near: number): Footing {
    return this.city.footing(x, y, near)
  }

  touch(...place: Parameters<Terrain['touch']>): Touch | null {
    const [x, y, radius, low, high] = place
    const wall = this.city.touch(...place)
    const vehicle = this.meet(x, y, radius, low, high)
    if (!wall || !vehicle) return wall ?? vehicle
    return vehicle.depth > wall.depth ? vehicle : wall
  }
}
