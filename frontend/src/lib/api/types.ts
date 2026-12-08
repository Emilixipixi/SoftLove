// Tipos generados desde el OpenAPI del backend (npm run gen:api). No se duplican a mano.
import type { components } from './schema'

type Schemas = components['schemas']

export type PublicEvent = Schemas['PublicEvent']
export type JoinResponse = Schemas['JoinResponse']
export type ParticipantStatus = Schemas['ParticipantStatusOut']
export type Activity = Schemas['ActivityOut']
export type Question = Schemas['QuestionOut']
export type Option = Schemas['OptionOut']
export type Attempt = Schemas['AttemptOut']
export type Profile = Schemas['ProfileOut']
export type GroupStats = Schemas['GroupStatsOut']
export type QuestionStats = Schemas['QuestionStatsOut']
export type EventStatus = PublicEvent['status']
export type TurnRequest = Schemas['TurnRequest']
export type Turn = Schemas['TurnOut']
export type Duo = Schemas['DuoOut']
export type DuoResult = Schemas['DuoResultOut']
