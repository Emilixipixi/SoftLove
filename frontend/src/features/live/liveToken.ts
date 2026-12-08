// El enlace de Live trae el token en el fragmento (#k=...), que el navegador nunca envía
// al servidor. Se guarda en sessionStorage y se quita de la barra de direcciones para que
// no quede visible en el proyector.

const storageKey = (eventId: string) => `softlove:live:${eventId}`

export function takeLiveToken(eventId: string): string | null {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const fromHash = params.get('k')
  try {
    if (fromHash) {
      sessionStorage.setItem(storageKey(eventId), fromHash)
      window.history.replaceState(null, '', window.location.pathname)
      return fromHash
    }
    return sessionStorage.getItem(storageKey(eventId))
  } catch {
    return fromHash
  }
}
