// Sesión del panel admin: JWT corto en sessionStorage (se borra al cerrar la pestaña).

const KEY = 'softlove:admin'
export const ADMIN_LOGOUT_EVENT = 'softlove:admin-logout'

export interface AdminSession {
  token: string
  username: string
}

export function readAdminSession(): AdminSession | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    if (
      typeof value === 'object' &&
      value !== null &&
      'token' in value &&
      'username' in value &&
      typeof value.token === 'string' &&
      typeof value.username === 'string'
    ) {
      return { token: value.token, username: value.username }
    }
    return null
  } catch {
    return null
  }
}

export function saveAdminSession(session: AdminSession): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session))
  } catch {
    // Sin almacenamiento la sesión dura hasta recargar.
  }
}

export function clearAdminSession(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nada que limpiar.
  }
  window.dispatchEvent(new Event(ADMIN_LOGOUT_EVENT))
}
