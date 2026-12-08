"""Dirección pública de SoftLove: la que va en el QR y en los enlaces del panel.

Con un dominio propio en PUBLIC_BASE_URL se usa tal cual. Con "auto" o una dirección local, el
backend busca el túnel rápido de Cloudflare que corre en esta PC y usa su dirección: cuando el
túnel cambia, el QR cambia solo, sin tocar el .env ni reiniciar.
"""

import asyncio
import logging
import re

import httpx

from app.core.config import get_settings

log = logging.getLogger(__name__)

LOCAL_FALLBACK = "http://localhost:5173"
# cloudflared publica sus métricas en el primer puerto libre de este rango.
METRICS_PORTS = range(20241, 20246)
CHECK_EVERY_SECONDS = 10

_LOCAL = re.compile(r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$")
_TUNNEL_HOST = re.compile(r"^[a-z0-9-]+\.trycloudflare\.com$")

_detected: dict[str, str | None] = {"url": None}


def wants_detection() -> bool:
    base = get_settings().public_base_url
    return base == "auto" or bool(_LOCAL.match(base))


def public_base_url() -> str:
    detected = _detected["url"]
    if wants_detection() and detected:
        return detected
    base = get_settings().public_base_url
    return LOCAL_FALLBACK if base == "auto" else base


async def detect_quick_tunnel(client: httpx.AsyncClient) -> str | None:
    """Pregunta a cloudflared (solo en esta PC) qué dirección le dio al túnel rápido."""
    for port in METRICS_PORTS:
        try:
            response = await client.get(f"http://127.0.0.1:{port}/quicktunnel")
            host = response.json().get("hostname") if response.status_code == 200 else None
        except (httpx.HTTPError, ValueError, AttributeError):
            continue
        if isinstance(host, str) and _TUNNEL_HOST.match(host):
            return f"https://{host}"
    return None


async def tunnel_watch_loop() -> None:
    async with httpx.AsyncClient(timeout=0.5) as client:
        while True:
            found = await detect_quick_tunnel(client)
            if found != _detected["url"]:
                log.info("Dirección pública del QR: %s", found or public_base_url())
                _detected["url"] = found
            await asyncio.sleep(CHECK_EVERY_SECONDS)
