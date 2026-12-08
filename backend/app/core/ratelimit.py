"""Límite de peticiones en endpoints públicos.

La clave solo vive en memoria del proceso; nunca se guarda la IP en la base de datos.
Detrás del túnel y del proxy de Vite todas las peticiones llegan desde 127.0.0.1,
por eso se usa la IP original que envían cloudflared o el proxy.
"""

import hashlib

from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings


def client_key(request: Request) -> str:
    if get_settings().trust_proxy_headers:
        cf_ip = request.headers.get("cf-connecting-ip")
        if cf_ip:
            return cf_ip.strip()
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return str(get_remote_address(request))


def screen_duo_key(request: Request) -> str:
    """Límite por partida del Dúo, no por IP: en la universidad muchos celulares comparten red."""
    session_id = request.path_params.get("session_id")
    if isinstance(session_id, str) and session_id:
        return "d:" + session_id
    return client_key(request)


def participant_key(request: Request) -> str:
    """Límite por dispositivo (hash del token), no por IP: en la universidad comparten red."""
    token = request.headers.get("x-participant-token")
    if token:
        return "p:" + hashlib.sha256(token.encode()).hexdigest()[:24]
    return client_key(request)


limiter = Limiter(key_func=client_key, headers_enabled=False)
