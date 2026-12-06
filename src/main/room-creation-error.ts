export type CreationFailure =
  | 'make_previous_open'
  | 'make_mp_unavailable'
  | 'make_force_available'
  | 'make_review'
  | 'make_bound_room'
  | 'make_storage'
  | 'make_tab_limit'
  | 'make_busy'
  | 'make_name'
  | 'make_access'

export class RoomCreationError extends Error {
  readonly reason: CreationFailure
  constructor(reason: CreationFailure, message: string = reason) {
    super(message)
    this.reason = reason
  }
}
