import { describe, expect, it } from 'vitest'

import { crossedMilestone } from './useLiveSocket'

describe('crossedMilestone', () => {
  it('celebra al cruzar cada decena de participantes', () => {
    expect(crossedMilestone(9, 10)).toBe(true)
    expect(crossedMilestone(19, 21)).toBe(true)
    expect(crossedMilestone(10, 11)).toBe(false)
    expect(crossedMilestone(3, 4)).toBe(false)
  })

  it('no celebra si el número baja (por ejemplo, al borrar datos)', () => {
    expect(crossedMilestone(12, 9)).toBe(false)
  })
})
