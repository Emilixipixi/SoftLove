"""Genera la voz con caché en memoria y un límite de trabajos simultáneos."""

import asyncio
import hashlib
from collections import OrderedDict

from app.core.config import get_settings
from app.services.tts.provider import Speech, TTSProvider


class SpeechCache:
    """LRU en memoria del proceso. Nada se escribe en disco."""

    def __init__(self) -> None:
        self._items: OrderedDict[str, Speech] = OrderedDict()

    def get(self, key: str) -> Speech | None:
        item = self._items.get(key)
        if item is not None:
            self._items.move_to_end(key)
        return item

    def put(self, key: str, speech: Speech) -> None:
        limit = get_settings().tts_cache_entries
        if limit <= 0:
            return
        self._items[key] = speech
        self._items.move_to_end(key)
        while len(self._items) > limit:
            self._items.popitem(last=False)

    def clear(self) -> None:
        self._items.clear()


speech_cache = SpeechCache()
# PowerShell es pesado: como mucho dos voces generándose a la vez.
_slots = asyncio.Semaphore(2)


def _key(provider: TTSProvider, text: str) -> str:
    raw = f"{provider.name}|{provider.voice_name()}|{text}"
    return hashlib.sha256(raw.encode()).hexdigest()


async def voice_available(provider: TTSProvider) -> str | None:
    return await asyncio.to_thread(provider.voice_name)


async def speak(provider: TTSProvider, text: str) -> Speech:
    key = await asyncio.to_thread(_key, provider, text)
    cached = speech_cache.get(key)
    if cached is not None:
        return cached
    async with _slots:
        cached = speech_cache.get(key)
        if cached is not None:
            return cached
        speech = await asyncio.to_thread(provider.synthesize, text)
    speech_cache.put(key, speech)
    return speech
