"""IA: limpieza del texto, guardarraíles, proveedor mock y adaptador de Claude."""

import json
import uuid

import httpx
import pytest

from app.services.ai.anthropic import AnthropicProvider
from app.services.ai.mock import MockAIProvider
from app.services.ai.safety import check_safety
from app.services.ai.text import normalize, sanitize_transcript
from app.services.ai.types import AIProviderError, OptionContext, QuestionContext

POP, ROCK, REGUETON = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
QUESTION = QuestionContext(
    prompt="¿Qué música no puede faltar en tu playlist?",
    options=(
        OptionContext(POP, "Pop", ("pop",)),
        OptionContext(ROCK, "Rock", ("rock", "metal", "guitarra")),
        OptionContext(REGUETON, "Reguetón", ("regueton", "reggaeton", "urbano")),
    ),
)


def test_sanitize_removes_contact_data():
    text = sanitize_transcript(
        "me gusta el rock, mi número es 098 765 4321, escríbeme a ana@mail.com o www.x.com"
    )
    assert "098" not in text and "4321" not in text
    assert "@" not in text and "www" not in text
    assert "rock" in text


def test_sanitize_truncates():
    assert len(sanitize_transcript("a" * 1000)) == 300


def test_normalize_removes_accents_and_signs():
    assert normalize("¡El REGUETÓN, sí!") == "el regueton si"


@pytest.mark.parametrize(
    ("text", "flag"),
    [
        ("a veces me quiero morir", "risk"),
        ("en el colegio me pegan", "risk"),
        ("me llamo Ana y me gusta el pop", "personal_data"),
        ("con mi novio", "inappropriate"),
        ("me gusta el rock pesado", "none"),
        ("me corto el pelo los sábados", "none"),
    ],
)
def test_safety_flags(text, flag):
    assert check_safety(text) == flag


async def test_mock_matches_keywords_without_accents():
    result = await MockAIProvider().interpret(QUESTION, "Sin duda el REGGAETON")
    assert result.option_id == REGUETON
    assert result.confidence >= 0.7
    assert "Reguetón" in result.softbot_reply


async def test_mock_understands_position():
    result = await MockAIProvider().interpret(QUESTION, "la segunda")
    assert result.option_id == ROCK


async def test_mock_ambiguous_or_unknown_has_low_confidence():
    ambiguous = await MockAIProvider().interpret(QUESTION, "pop o rock no sé")
    assert ambiguous.confidence < 0.7
    unknown = await MockAIProvider().interpret(QUESTION, "me gusta el fútbol")
    assert unknown.option_id is None
    assert unknown.confidence == 0


def _anthropic(handler) -> AnthropicProvider:
    return AnthropicProvider("clave-de-prueba", "modelo", 4, transport=httpx.MockTransport(handler))


def _tool_response(payload: dict) -> httpx.Response:
    return httpx.Response(
        200,
        json={"content": [{"type": "tool_use", "name": "registrar_respuesta", "input": payload}]},
    )


async def test_anthropic_parses_structured_output_and_sends_guardrails():
    sent = {}

    def handler(request: httpx.Request) -> httpx.Response:
        sent.update(json.loads(request.content))
        assert request.headers["x-api-key"] == "clave-de-prueba"
        return _tool_response(
            {
                "option_id": str(ROCK),
                "confidence": 0.92,
                "softbot_reply": "¡Rock!",
                "safety_flag": "none",
            }
        )

    result = await _anthropic(handler).interpret(QUESTION, "rock")
    assert result.option_id == ROCK
    assert "estudiantes universitarios" in sent["system"]
    assert sent["tool_choice"] == {"type": "tool", "name": "registrar_respuesta"}
    enum = sent["tools"][0]["input_schema"]["properties"]["option_id"]["enum"]
    assert str(POP) in enum and None in enum


async def test_anthropic_cannot_choose_an_option_outside_the_question():
    result = await _anthropic(
        lambda _: _tool_response(
            {
                "option_id": str(uuid.uuid4()),
                "confidence": 0.99,
                "softbot_reply": "x",
                "safety_flag": "none",
            }
        )
    ).interpret(QUESTION, "algo")
    assert result.option_id is None
    assert result.confidence == 0


async def test_anthropic_errors_never_include_the_transcript():
    with pytest.raises(AIProviderError) as info:
        await _anthropic(lambda _: httpx.Response(500)).interpret(
            QUESTION, "secreto-del-estudiante"
        )
    assert "secreto-del-estudiante" not in str(info.value)
    with pytest.raises(AIProviderError):
        await _anthropic(lambda _: httpx.Response(200, json={"content": []})).interpret(
            QUESTION, "x"
        )


def _openai_response(name: str, args: dict) -> httpx.Response:
    return httpx.Response(
        200,
        json={
            "choices": [
                {
                    "message": {
                        "tool_calls": [
                            {
                                "type": "function",
                                "function": {"name": name, "arguments": json.dumps(args)},
                            }
                        ]
                    }
                }
            ]
        },
    )


async def test_openai_provider_parses_function_call():
    from app.services.ai.openai import OpenAIProvider

    sent = {}

    def handler(request: httpx.Request) -> httpx.Response:
        sent.update(json.loads(request.content))
        assert request.headers["authorization"] == "Bearer clave"
        return _openai_response(
            "registrar_respuesta",
            {
                "option_id": str(ROCK),
                "confidence": 0.9,
                "softbot_reply": "¡Rock!",
                "safety_flag": "none",
            },
        )

    provider = OpenAIProvider(
        "clave", "claude-haiku-5-5", 4, transport=httpx.MockTransport(handler)
    )
    result = await provider.interpret(QUESTION, "rock")
    assert result.option_id == ROCK
    # Con OpenAI no se envía un modelo de Claude.
    assert not sent["model"].startswith("claude")
    assert "estudiantes universitarios" in sent["messages"][0]["content"]


async def test_openai_errors_never_include_the_transcript():
    from app.services.ai.openai import OpenAIProvider

    provider = OpenAIProvider(
        "k", "gpt-x", 4, transport=httpx.MockTransport(lambda _: httpx.Response(401))
    )
    with pytest.raises(AIProviderError) as info:
        await provider.interpret(QUESTION, "secreto-del-estudiante")
    assert "secreto-del-estudiante" not in str(info.value)


async def test_openai_question_generator_respects_limits():
    from app.services.screen_duo.generator import AIQuestionGenerator

    good = {"category": "music", "prompt": "¿Qué canción pondrías para empezar una fiesta?"}
    bad = {"category": "general", "prompt": "¿Tienes novia?"}
    reply = _openai_response("crear_preguntas", {"questions": [good, bad]})
    gen = AIQuestionGenerator(
        "openai", "k", "gpt-x", 4, transport=httpx.MockTransport(lambda _: reply)
    )
    questions = await gen.generate_set(2)
    assert [q.prompt for q in questions] == [good["prompt"]]


async def test_provider_errors_are_explained_without_student_text():
    from app.services.ai.structured import StructuredCallError
    from app.services.screen_duo.generator import AIQuestionGenerator

    error = httpx.Response(404, json={"error": {"message": "The model `gpt-x` does not exist"}})
    gen = AIQuestionGenerator(
        "openai", "k", "gpt-x", 4, transport=httpx.MockTransport(lambda _: error)
    )
    with pytest.raises(StructuredCallError) as info:
        await gen.generate_set(5)
    assert "HTTP 404" in str(info.value) and "does not exist" in str(info.value)


class _CountingProvider:
    name = "pago"

    def __init__(self):
        self.calls = 0

    async def interpret(self, question, transcript):
        from app.services.ai.types import Interpretation

        self.calls += 1
        return Interpretation(option_id=POP, confidence=0.9, softbot_reply="ok")


async def test_obvious_answers_do_not_call_the_paid_ai():
    from app.services.ai.budget import CostSavingProvider, budget

    budget.reset()
    paid = _CountingProvider()
    provider = CostSavingProvider(paid)
    assert (await provider.interpret(QUESTION, "el rock")).option_id == ROCK
    assert (await provider.interpret(QUESTION, "la segunda")).option_id == ROCK
    assert paid.calls == 0
    # Una negación o algo poco claro sí va a la IA.
    await provider.interpret(QUESTION, "no me gusta el rock")
    await provider.interpret(QUESTION, "algo para bailar en fiestas")
    assert paid.calls == 2


async def test_hourly_cap_stops_paid_calls(monkeypatch):
    from app.core import config
    from app.services.ai.budget import CostSavingProvider, budget

    monkeypatch.setattr(config.get_settings(), "ai_max_calls_per_hour", 1)
    budget.reset()
    paid = _CountingProvider()
    provider = CostSavingProvider(paid)
    await provider.interpret(QUESTION, "algo para bailar")
    with pytest.raises(AIProviderError):
        await provider.interpret(QUESTION, "algo tranquilo")
    assert paid.calls == 1
    budget.reset()
