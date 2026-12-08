"""Voz de SoftBot generada en el servidor."""

import base64

import httpx
import pytest

from app.main import app
from app.services.tts import windows as tts
from app.services.tts.provider import (
    AzureTTSProvider,
    ElevenLabsTTSProvider,
    OpenAITTSProvider,
    Speech,
    TTSError,
    clean_speech_text,
    get_tts_provider,
)
from app.services.tts.service import speech_cache


class FakeTTS:
    name = "fake"

    def __init__(self, voice: str | None = "Voz de prueba", fail: bool = False) -> None:
        self.voice = voice
        self.fail = fail
        self.calls: list[str] = []

    def voice_name(self):
        return self.voice

    def synthesize(self, text):
        if self.fail:
            raise TTSError("caída")
        self.calls.append(text)
        return Speech(b"RIFF-audio-" + text.encode(), "audio/wav")


def _use(provider):
    speech_cache.clear()
    app.dependency_overrides[get_tts_provider] = lambda: provider


async def test_status_reports_the_voice(client):
    _use(FakeTTS())
    try:
        body = (await client.get("/api/v1/voice/status")).json()
    finally:
        app.dependency_overrides.clear()
    assert body == {"available": True, "provider": "fake", "voice": "Voz de prueba"}


async def test_speech_returns_audio_and_caches_it(client):
    fake = FakeTTS()
    _use(fake)
    try:
        first = await client.get("/api/v1/voice/speech", params={"text": "  Hola,   ¿qué tal?  "})
        second = await client.get("/api/v1/voice/speech", params={"text": "Hola, ¿qué tal?"})
    finally:
        app.dependency_overrides.clear()
    assert first.status_code == 200
    assert first.headers["content-type"] == "audio/wav"
    assert first.content == second.content
    # Se generó una sola vez: el resto sale de la caché en memoria.
    assert fake.calls == ["Hola, ¿qué tal?"]


async def test_without_voice_returns_503_so_the_phone_falls_back(client):
    _use(FakeTTS(voice=None))
    try:
        resp = await client.get("/api/v1/voice/speech", params={"text": "Hola"})
    finally:
        app.dependency_overrides.clear()
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "VOICE_UNAVAILABLE"


async def test_provider_failure_returns_503(client):
    _use(FakeTTS(fail=True))
    try:
        resp = await client.get("/api/v1/voice/speech", params={"text": "Hola"})
    finally:
        app.dependency_overrides.clear()
    assert resp.status_code == 503


async def test_text_is_required_and_limited(client):
    _use(FakeTTS())
    try:
        empty = await client.get("/api/v1/voice/speech", params={"text": "   "})
        long = await client.get("/api/v1/voice/speech", params={"text": "a" * 601})
    finally:
        app.dependency_overrides.clear()
    assert empty.status_code == 422
    assert long.status_code == 422


def test_windows_provider_passes_text_as_base64(monkeypatch):
    seen = {}

    class Result:
        returncode = 0
        stdout = base64.b64encode(b"RIFFwav")

    def fake_run(args, **kwargs):
        script = base64.b64decode(args[-1]).decode("utf-16-le")
        seen["script"] = script
        return Result()

    monkeypatch.setattr(tts.shutil, "which", lambda _: "powershell.exe")
    monkeypatch.setattr(tts.subprocess, "run", fake_run)
    speech = tts.WindowsTTSProvider("", 5).synthesize("Hola'; Remove-Item C:\\ -Recurse; '")
    assert speech == Speech(b"RIFFwav", "audio/wav")
    # El texto nunca aparece literal dentro del script de PowerShell.
    assert "Remove-Item" not in seen["script"]


def test_windows_provider_without_spanish_voice(monkeypatch):
    class Result:
        returncode = 3
        stdout = b""

    monkeypatch.setattr(tts.shutil, "which", lambda _: "powershell.exe")
    monkeypatch.setattr(tts.subprocess, "run", lambda *a, **k: Result())
    assert tts.WindowsTTSProvider("", 5).voice_name() is None


def test_openai_provider_requests_mp3():
    sent = {}

    def handler(request: httpx.Request) -> httpx.Response:
        sent["body"] = request.content.decode()
        return httpx.Response(200, content=b"ID3mp3")

    provider = OpenAITTSProvider("clave", "modelo", "", 5, transport=httpx.MockTransport(handler))
    assert provider.synthesize("Hola") == Speech(b"ID3mp3", "audio/mpeg")
    assert '"response_format":"mp3"' in sent["body"].replace(" ", "")


def test_azure_provider_sends_escaped_ssml_with_natural_prosody():
    sent = {}

    def handler(request: httpx.Request) -> httpx.Response:
        sent["url"] = str(request.url)
        sent["headers"] = request.headers
        sent["body"] = request.content.decode()
        return httpx.Response(200, content=b"ID3mp3")

    provider = AzureTTSProvider(
        "clave", "eastus", "", "+6%", "+3%", 5, transport=httpx.MockTransport(handler)
    )
    assert provider.voice_name() == "es-EC-AndreaNeural"
    assert provider.synthesize("Hola <b>& chao") == Speech(b"ID3mp3", "audio/mpeg")
    assert sent["url"] == "https://eastus.tts.speech.microsoft.com/cognitiveservices/v1"
    assert sent["headers"]["Ocp-Apim-Subscription-Key"] == "clave"
    assert sent["headers"]["Content-Type"] == "application/ssml+xml"
    # El texto nunca se interpreta como SSML.
    assert "Hola &lt;b&gt;&amp; chao" in sent["body"]
    assert "xml:lang='es-EC'" in sent["body"]
    assert "rate='+6%' pitch='+3%'" in sent["body"]


def test_azure_provider_failure_is_tts_error():
    provider = AzureTTSProvider(
        "clave",
        "eastus",
        "es-EC-LuisNeural",
        "+6%",
        "+3%",
        5,
        transport=httpx.MockTransport(lambda r: httpx.Response(401)),
    )
    with pytest.raises(TTSError):
        provider.synthesize("Hola")


def test_stretched_letters_are_said_normally():
    assert clean_speech_text("¡Holaaa! ¡Wooow, qué  bien!") == "¡Hola! ¡Wow, qué bien!"


def test_numbers_are_not_shortened():
    assert clean_speech_text("Somos 1000 en el evento") == "Somos 1000 en el evento"


def test_elevenlabs_provider_requests_mp3_with_voice_and_fast_model():
    sent = {}

    def handler(request: httpx.Request) -> httpx.Response:
        sent["url"] = str(request.url)
        sent["key"] = request.headers["xi-api-key"]
        sent["body"] = request.content.decode()
        return httpx.Response(200, content=b"ID3mp3")

    provider = ElevenLabsTTSProvider(
        "clave", "voz123", "gpt-4o-mini-tts", 5, transport=httpx.MockTransport(handler)
    )
    assert provider.synthesize("Hola") == Speech(b"ID3mp3", "audio/mpeg")
    assert sent["url"].startswith("https://api.elevenlabs.io/v1/text-to-speech/voz123")
    assert "output_format=mp3_44100_128" in sent["url"]
    assert sent["key"] == "clave"
    # El modelo de OpenAI que trae TTS_MODEL por defecto no se manda a ElevenLabs.
    assert '"model_id":"eleven_flash_v2_5"' in sent["body"].replace(" ", "")


def test_elevenlabs_without_voice_or_with_error_is_tts_error():
    ok = httpx.MockTransport(lambda r: httpx.Response(200, content=b"x"))
    with pytest.raises(TTSError):
        ElevenLabsTTSProvider("clave", "", "", 5, transport=ok).synthesize("Hola")
    fail = httpx.MockTransport(lambda r: httpx.Response(401))
    with pytest.raises(TTSError):
        ElevenLabsTTSProvider("clave", "voz123", "", 5, transport=fail).synthesize("Hola")


def test_elevenlabs_retries_without_language_and_reports_reason():
    bodies = []

    def handler(request: httpx.Request) -> httpx.Response:
        bodies.append(request.content.decode())
        if len(bodies) == 1:
            return httpx.Response(400, json={"detail": {"status": "unsupported_language"}})
        return httpx.Response(200, content=b"ID3mp3")

    provider = ElevenLabsTTSProvider(
        "clave", "voz123", "", 5, transport=httpx.MockTransport(handler)
    )
    assert provider.synthesize("Hola") == Speech(b"ID3mp3", "audio/mpeg")
    assert "language_code" in bodies[0] and "language_code" not in bodies[1]

    paid = httpx.MockTransport(
        lambda r: httpx.Response(
            402, json={"detail": {"status": "payment_required", "message": "Voz de pago"}}
        )
    )
    with pytest.raises(TTSError) as info:
        ElevenLabsTTSProvider("clave", "voz123", "", 5, transport=paid).synthesize("Hola")
    assert "HTTP 402" in str(info.value) and "payment_required" in str(info.value)
