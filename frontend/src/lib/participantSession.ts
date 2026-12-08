// Token anónimo del dispositivo, uno por evento. Solo vive en este teléfono.
// localStorage puede fallar (modo privado, almacenamiento lleno): nunca rompe el flujo.

const key = (code: string) => `softlove:participant:${code.toUpperCase()}`

export function readParticipantToken(code: string): string | null {
  try {
    return localStorage.getItem(key(code))
  } catch {
    return null
  }
}

export function saveParticipantToken(code: string, token: string): void {
  try {
    localStorage.setItem(key(code), token)
  } catch {
    // Sin almacenamiento el estudiante igual participa; solo pierde la sesión al recargar.
  }
}

export function clearParticipantToken(code: string): void {
  try {
    localStorage.removeItem(key(code))
  } catch {
    // Nada que limpiar.
  }
}
