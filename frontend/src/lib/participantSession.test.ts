import { describe, expect, it } from 'vitest'

import { clearParticipantToken, readParticipantToken, saveParticipantToken } from './participantSession'

describe('participantSession', () => {
  it('guarda un token por evento sin distinguir mayúsculas en el código', () => {
    saveParticipantToken('slabc1234', 'token-1')
    expect(readParticipantToken('SLABC1234')).toBe('token-1')
    expect(readParticipantToken('SLOTRO000')).toBeNull()
    clearParticipantToken('SLABC1234')
    expect(readParticipantToken('SLABC1234')).toBeNull()
  })
})
