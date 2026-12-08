import httpx

from app.core.config import get_settings
from app.services import public_url


def _client(handler) -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


async def test_detecta_el_tunel_rapido_de_cloudflare():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.port == 20243:
            return httpx.Response(200, json={"hostname": "nuevo-tunel-abc.trycloudflare.com"})
        raise httpx.ConnectError("sin cloudflared", request=request)

    async with _client(handler) as client:
        assert (
            await public_url.detect_quick_tunnel(client)
            == "https://nuevo-tunel-abc.trycloudflare.com"
        )


async def test_ignora_direcciones_que_no_son_de_cloudflare():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"hostname": "sitio-raro.com"})

    async with _client(handler) as client:
        assert await public_url.detect_quick_tunnel(client) is None


def test_usa_el_tunel_solo_si_la_direccion_es_local_o_auto(monkeypatch):
    monkeypatch.setitem(public_url._detected, "url", "https://abc.trycloudflare.com")
    settings = get_settings()
    monkeypatch.setattr(settings, "public_base_url", "http://localhost:5173")
    assert public_url.public_base_url() == "https://abc.trycloudflare.com"
    monkeypatch.setattr(settings, "public_base_url", "auto")
    assert public_url.public_base_url() == "https://abc.trycloudflare.com"
    monkeypatch.setattr(settings, "public_base_url", "https://softlove.ec")
    assert public_url.public_base_url() == "https://softlove.ec"
