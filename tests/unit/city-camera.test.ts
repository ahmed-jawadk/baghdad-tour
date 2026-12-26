import { describe, expect, it } from 'vitest'
import { CAMERA } from '../../src/config/city.ts'
import { CityCamera, turnBetween, type CityPose } from '../../src/engine/city/city-camera.ts'

const pose: CityPose = { x: 100, y: 200, distance: 400, heading: 0, pitch: Math.PI / 4 }
const camera = (from: CityPose = pose): CityCamera => {
  const made = new CityCamera(from)
  Object.assign(made, { width: 1600, height: 900, angle: 0.84 })
  return made
}
/** Lets the soft movement come to rest. */
const settle = (moving: CityCamera, seconds = 4): void => {
  for (let i = 0; i < seconds * 60; i++) moving.update(1 / 60)
}

describe('the free camera', () => {
  it('stands south of the point when it looks north', () => {
    const { x, y, up } = camera().eye
    expect(x).toBeCloseTo(100)
    expect(y).toBeCloseTo(200 - 400 * Math.SQRT1_2)
    expect(up).toBeCloseTo(400 * Math.SQRT1_2)
  })

  it('moves the city with the hand, in every direction it looks', () => {
    const north = camera()
    north.drag(100, 0)
    settle(north)
    expect(north.pose.x).toBeLessThan(100)
    expect(north.pose.y).toBeCloseTo(200)
    const east = camera({ ...pose, heading: Math.PI / 2 })
    east.drag(100, 0)
    settle(east)
    expect(east.pose.x).toBeCloseTo(100)
    expect(east.pose.y).toBeGreaterThan(200)
  })

  it('keeps the ground under the mouse in place while zooming', () => {
    const zooming = camera()
    const before = zooming.groundAt(1200, 700)
    zooming.zoom(0.5, 1200, 700)
    settle(zooming)
    const after = zooming.groundAt(1200, 700)
    expect(zooming.pose.distance).toBeCloseTo(200)
    expect(after.x).toBeCloseTo(before.x, 0)
    expect(after.y).toBeCloseTo(before.y, 0)
  })

  it('never goes below the ground, over the top or too far away', () => {
    const wild = camera()
    wild.turn(0, 99)
    wild.zoom(1e6)
    settle(wild)
    expect(wild.pose.pitch).toBeLessThanOrEqual(CAMERA.highest)
    expect(wild.pose.distance).toBeLessThanOrEqual(CAMERA.farthest)
    wild.turn(0, -99)
    settle(wild)
    expect(wild.eye.up).toBeGreaterThan(0)
  })

  it('looks at the horizon without jumping to infinity', () => {
    const flat = camera({ ...pose, pitch: CAMERA.lowest })
    const { x, y } = flat.groundAt(800, 0)
    expect(Math.hypot(x - 100, y - 200)).toBeLessThan(400 * 4)
  })

  it('flies to a place, turns the short way and arrives exactly', () => {
    const flying = camera({ ...pose, heading: 6 })
    flying.flyTo({ x: 5000, y: -900, distance: 300, heading: 0.2, pitch: 0.6 }, 3)
    expect(flying.destination.x).toBe(5000)
    settle(flying, 1.5)
    expect(flying.pose.distance).toBeGreaterThan(400)
    expect(flying.pose.heading).toBeGreaterThan(6)
    settle(flying, 2)
    expect(flying.flying).toBe(false)
    expect(flying.pose).toMatchObject({ x: 5000, y: -900, distance: 300 })
    expect(Math.cos(flying.pose.heading)).toBeCloseTo(Math.cos(0.2))
  })

  it('stops a flight as soon as somebody takes the controls', () => {
    const flying = camera()
    flying.flyTo({ ...pose, x: 9000 })
    settle(flying, 0.5)
    flying.drag(10, 0)
    expect(flying.flying).toBe(false)
  })

  it('finds the shorter turn', () => {
    expect(turnBetween(6.2, 0.1)).toBeCloseTo(0.183, 2)
    expect(turnBetween(0.1, 6.2)).toBeCloseTo(-0.183, 2)
  })
})
