"""QR escaneable generado al vuelo desde PUBLIC_BASE_URL (no se guardan imágenes)."""

import io

import segno


def qr_svg(url: str) -> bytes:
    qr = segno.make(url, error="q", micro=False)
    buffer = io.BytesIO()
    qr.save(buffer, kind="svg", scale=10, border=2, dark="#17152D", light="#FFFFFF", xmldecl=False)
    return buffer.getvalue()


def qr_png(url: str, scale: int = 16) -> bytes:
    qr = segno.make(url, error="q", micro=False)
    buffer = io.BytesIO()
    qr.save(buffer, kind="png", scale=scale, border=2, dark="#17152D", light="#FFFFFF")
    return buffer.getvalue()
