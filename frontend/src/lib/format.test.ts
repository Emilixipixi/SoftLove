import { describe, expect, it } from 'vitest'

import { formatCountdown } from './format'

describe('formatCountdown', () => {
  it('formatea minutos y segundos', () => {
    expect(formatCountdown(750)).toBe('12:30')
    expect(formatCountdown(65)).toBe('1:05')
  })

  it('nunca muestra valores negativos y redondea hacia arriba', () => {
    expect(formatCountdown(-3)).toBe('0:00')
    expect(formatCountdown(0.2)).toBe('0:01')
  })
})
