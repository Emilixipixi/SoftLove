"""Llamada con salida estructurada a Claude o ChatGPT, con errores claros para el log.

Los errores dicen qué respondió el proveedor (por ejemplo "HTTP 401: Incorrect API key" o
"HTTP 404: model not found"), nunca lo que dijeron los estudiantes.
"""

import json
from typing import Any, Literal

import httpx

from app.services.ai.anthropic import API_URL as ANTHROPIC_URL
from app.services.ai.anthropic import API_VERSION
from app.services.ai.openai import API_URL as OPENAI_URL
from app.services.ai.openai import openai_model

Vendor = Literal["anthropic", "openai"]


class StructuredCallError(Exception):
    """Fallo de la IA con un detalle seguro para el log."""


def _provider_detail(response: httpx.Response) -> str:
    try:
        error = response.json().get("error", {})
        message = error.get("message") if isinstance(error, dict) else str(error)
    except ValueError:
        message = ""
    return f"HTTP {response.status_code}: {str(message)[:160]}"


def _openai_request(
    api_key: str, model: str, system: str, user: str, tool: dict[str, Any], max_tokens: int
) -> tuple[str, dict[str, str], dict[str, Any]]:
    body: dict[str, Any] = {
        "model": openai_model(model),
        "max_completion_tokens": max_tokens,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "tools": [{"type": "function", "function": tool}],
        "tool_choice": {"type": "function", "function": {"name": tool["name"]}},
    }
    return OPENAI_URL, {"Authorization": f"Bearer {api_key}"}, body


def _anthropic_request(
    api_key: str, model: str, system: str, user: str, tool: dict[str, Any], max_tokens: int
) -> tuple[str, dict[str, str], dict[str, Any]]:
    body: dict[str, Any] = {
        "model": model,
        "max_tokens": max_tokens,
        "system": system,
        "tools": [
            {
                "name": tool["name"],
                "description": tool["description"],
                "input_schema": tool["parameters"],
            }
        ],
        "tool_choice": {"type": "tool", "name": tool["name"]},
        "messages": [{"role": "user", "content": user}],
    }
    return ANTHROPIC_URL, {"x-api-key": api_key, "anthropic-version": API_VERSION}, body


def _tool_arguments(vendor: Vendor, data: Any, name: str) -> Any:
    try:
        if vendor == "openai":
            calls = data["choices"][0]["message"].get("tool_calls") or []
            call = next(c for c in calls if c.get("function", {}).get("name") == name)
            return json.loads(call["function"]["arguments"])
        return next(
            b["input"]
            for b in data.get("content", [])
            if b.get("type") == "tool_use" and b.get("name") == name
        )
    except (ValueError, KeyError, IndexError, StopIteration, TypeError, AttributeError):
        raise StructuredCallError("La IA respondió en un formato inesperado") from None


async def call_structured(
    *,
    vendor: Vendor,
    api_key: str,
    model: str,
    timeout: float,  # noqa: ASYNC109 (tiempo de httpx, no de asyncio)
    system: str,
    user: str,
    name: str,
    description: str,
    parameters: dict[str, Any],
    max_tokens: int,
    transport: httpx.AsyncBaseTransport | None = None,
) -> Any:
    tool = {"name": name, "description": description, "parameters": parameters}
    build = _openai_request if vendor == "openai" else _anthropic_request
    url, headers, body = build(api_key, model, system, user, tool, max_tokens)
    try:
        async with httpx.AsyncClient(timeout=timeout, transport=transport) as client:
            response = await client.post(url, json=body, headers=headers)
    except httpx.HTTPError as exc:
        raise StructuredCallError(f"Sin conexión con la IA ({type(exc).__name__})") from None
    if response.status_code >= 400:
        raise StructuredCallError(_provider_detail(response))
    try:
        data = response.json()
    except ValueError:
        raise StructuredCallError("La IA respondió en un formato inesperado") from None
    return _tool_arguments(vendor, data, name)
