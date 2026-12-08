/**
 * El backend arma el enlace con PUBLIC_BASE_URL, que puede ser un túnel que ya no existe.
 * Se usa la misma dirección desde la que se abrió el panel (localhost o el túnel actual);
 * el token va en el fragmento (#k=) y sirve igual en cualquier dirección.
 */
export function liveUrlForThisBrowser(serverUrl: string): string {
  try {
    const url = new URL(serverUrl)
    return `${window.location.origin}${url.pathname}${url.hash}`
  } catch {
    return serverUrl
  }
}
