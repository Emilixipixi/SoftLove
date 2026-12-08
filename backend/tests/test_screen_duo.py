"""Dúo en pantalla: preguntas abiertas de la IA, respuestas libres y afinidad estimada."""

import httpx
import pytest

from app.api.screen_duo import get_pair_judge, get_question_generator
from app.main import app
from app.services.ai.budget import budget
from app.services.screen_duo.generator import AIQuestionGenerator, validate_generated
from app.services.screen_duo.judge import AIPairJudge, WordOverlapJudge

BASE = "/api/v1/screen-duo"


@pytest.fixture(autouse=True)
def _reset():
    budget.reset()
    yield
    app.dependency_overrides.clear()


def test_open_question_is_accepted_when_safe():
    q = validate_generated(
        {"category": "activities", "prompt": "¿Qué harías en un día sin clases?"}
    )
    assert q is not None and q.source == "ia"


@pytest.mark.parametrize(
    "data",
    [
        {"category": "general", "prompt": "¿Qué te atrae de una pareja?"},
        {"category": "general", "prompt": "¿Cuántos años tienes y en qué colegio estás?"},
        {"category": "general", "prompt": "¿Qué religión practica tu familia?"},
        {"category": "otra", "prompt": "¿Qué te gusta hacer?"},
        None,
    ],
)
def test_unsafe_or_malformed_questions_are_discarded(data):
    assert validate_generated(data) is None


async def test_word_overlap_judge():
    same = await WordOverlapJudge().judge(
        "¿Qué música?", "me encanta el reguetón", "el reguetón para bailar"
    )
    assert same.similarity > 0.4 and same.common and "regueton" in same.common
    different = await WordOverlapJudge().judge(
        "¿Qué música?", "rock pesado", "música clásica tranquila"
    )
    assert different.similarity == 0


async def _start(client, fx):
    resp = await client.post(BASE, json={"event_code": fx.event.code})
    assert resp.status_code == 201, resp.text
    return resp.json()["session_id"]


async def _play(client, sid, answers):
    for i in range(1, 6):
        q = (await client.post(f"{BASE}/{sid}/questions/{i}")).json()
        a, b = answers(i)
        first = await client.post(
            f"{BASE}/{sid}/questions/{i}/answer", json={"player": "A", "transcript": a}
        )
        assert first.json()["both_answered"] is False
        second = (
            await client.post(
                f"{BASE}/{sid}/questions/{i}/answer", json={"player": "B", "transcript": b}
            )
        ).json()
        assert second["both_answered"] is True
        assert q["prompt"]


async def test_free_answers_game_without_ai(client, make_event):
    fx = await make_event()
    sid = await _start(client, fx)
    await _play(
        client, sid, lambda i: ("me gusta jugar futbol con amigos", "futbol con amigos siempre")
    )
    result = (await client.get(f"{BASE}/{sid}/result")).json()
    assert result["affinity"] > 50
    assert result["common"]


async def test_second_player_cannot_answer_first(client, make_event):
    fx = await make_event()
    sid = await _start(client, fx)
    await client.post(f"{BASE}/{sid}/questions/1")
    resp = await client.post(
        f"{BASE}/{sid}/questions/1/answer", json={"player": "B", "transcript": "hola"}
    )
    assert resp.status_code == 409


async def test_risk_signal_gets_safe_reply(client, make_event):
    fx = await make_event()
    sid = await _start(client, fx)
    await client.post(f"{BASE}/{sid}/questions/1")
    body = (
        await client.post(
            f"{BASE}/{sid}/questions/1/answer",
            json={"player": "A", "transcript": "me quiero morir"},
        )
    ).json()
    assert body["safety_flag"] == "risk"
    assert "alguien de confianza" in body["softbot_reply"]


async def test_cannot_skip_or_finish_early(client, make_event):
    fx = await make_event()
    sid = await _start(client, fx)
    await client.post(f"{BASE}/{sid}/questions/1")
    assert (await client.post(f"{BASE}/{sid}/questions/2")).status_code == 409
    assert (await client.get(f"{BASE}/{sid}/result")).status_code == 409


def _openai(name, args):
    import json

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


async def test_ai_questions_and_ai_judge(client, make_event):
    calls = {"gen": 0, "judge": 0}
    questions = [
        {"category": "music", "prompt": f"¿Qué canción número {i} pondrías?"} for i in range(4)
    ]
    questions.append({"category": "general", "prompt": "¿Tienes pareja?"})

    def gen_handler(request):
        calls["gen"] += 1
        return _openai("crear_preguntas", {"questions": questions})

    def judge_handler(request):
        calls["judge"] += 1
        return _openai(
            "comparar_respuestas",
            {"similarity": 0.8, "common": "música para bailar", "reply": "¡Los dos aman bailar!"},
        )

    app.dependency_overrides[get_question_generator] = lambda: AIQuestionGenerator(
        "openai", "k", "m", 5, transport=httpx.MockTransport(gen_handler)
    )
    app.dependency_overrides[get_pair_judge] = lambda: AIPairJudge(
        "openai", "k", "m", 5, transport=httpx.MockTransport(judge_handler)
    )
    fx = await make_event()
    sid = await _start(client, fx)
    sources = []
    for i in range(1, 6):
        q = (await client.post(f"{BASE}/{sid}/questions/{i}")).json()
        sources.append(q["source"])
        assert "pareja" not in q["prompt"].lower()
        await client.post(
            f"{BASE}/{sid}/questions/{i}/answer",
            json={"player": "A", "transcript": "algo para bailar"},
        )
        b = (
            await client.post(
                f"{BASE}/{sid}/questions/{i}/answer", json={"player": "B", "transcript": "reguetón"}
            )
        ).json()
        assert b["softbot_reply"] == "¡Los dos aman bailar!"
    result = (await client.get(f"{BASE}/{sid}/result")).json()
    # Una llamada para las 5 preguntas y una por pregunta para comparar.
    assert calls == {"gen": 1, "judge": 5}
    # La primera es la fija del signo zodiacal; las otras 4, de la IA ("pareja" se descarta).
    assert sources == ["banco", "ia", "ia", "ia", "ia"]
    assert result["affinity"] == 90  # curva: 50 + 50 * 0.8
    assert [d["similarity"] for d in result["details"]] == [80] * 5
    assert result["details"][0]["comment"] == "¡Los dos aman bailar!"
    # El resultado nunca trae lo que dijeron: eso solo vive en el navegador de la PC.
    assert "algo para bailar" not in str(result) and "reguetón" not in str(result)


async def test_ai_status_explains_the_problem(client):
    error = httpx.Response(401, json={"error": {"message": "Incorrect API key provided"}})
    app.dependency_overrides[get_question_generator] = lambda: AIQuestionGenerator(
        "openai", "k", "m", 5, transport=httpx.MockTransport(lambda _: error)
    )
    body = (await client.get(f"{BASE}/ai-status")).json()
    assert body["ok"] is False
    assert "401" in body["detail"] and "Incorrect API key" in body["detail"]


def test_romance_is_only_allowed_in_romantic_modes():
    q = {"category": "activities", "prompt": "¿Qué lugar elegirías para una primera cita?"}
    assert validate_generated(q) is None
    assert validate_generated(q, "crush") is not None
    assert validate_generated(q, "pareja") is not None
    # Nunca contenido sexual ni sobre el cuerpo, en ningún modo.
    for prompt in ("¿Qué opinas del sexo en una cita?", "¿Qué parte del cuerpo te gusta más?"):
        assert validate_generated({"category": "general", "prompt": prompt}, "pareja") is None


async def test_romantic_modes_are_off_by_default(client, make_event):
    fx = await make_event()
    modes = (await client.get(f"{BASE}/modes/{fx.event.code}")).json()
    assert modes["modes"] == ["amistad"]
    resp = await client.post(BASE, json={"event_code": fx.event.code, "mode": "pareja"})
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "MODE_DISABLED"


async def test_pareja_mode_with_bank_and_romantic_answers(client, make_event):
    fx = await make_event(romantic_modes_enabled=True)
    modes = (await client.get(f"{BASE}/modes/{fx.event.code}")).json()
    assert modes["modes"] == ["amistad", "crush", "pareja"]
    resp = await client.post(BASE, json={"event_code": fx.event.code, "mode": "pareja"})
    assert resp.status_code == 201 and resp.json()["mode"] == "pareja"
    sid = resp.json()["session_id"]
    q = (await client.post(f"{BASE}/{sid}/questions/1")).json()
    assert q["source"] == "banco"
    # "novio" se acepta en Pareja; en Amistad se habría bloqueado.
    first = (
        await client.post(
            f"{BASE}/{sid}/questions/1/answer",
            json={"player": "A", "transcript": "una cena con mi novio en la playa"},
        )
    ).json()
    assert first["action"] == "confirm"
    await client.post(
        f"{BASE}/{sid}/questions/1/answer",
        json={"player": "B", "transcript": "una cena en la playa"},
    )
    for i in range(2, 6):
        await client.post(f"{BASE}/{sid}/questions/{i}")
        for player, text in (("A", "caminar en la playa"), ("B", "caminar por la playa")):
            await client.post(
                f"{BASE}/{sid}/questions/{i}/answer", json={"player": player, "transcript": text}
            )
    result = (await client.get(f"{BASE}/{sid}/result")).json()
    assert result["mode"] == "pareja"
    assert result["differences"] == []
    assert result["affinity"] > 0


async def test_sexual_content_is_blocked_even_in_pareja(client, make_event):
    fx = await make_event(romantic_modes_enabled=True)
    sid = (await client.post(BASE, json={"event_code": fx.event.code, "mode": "pareja"})).json()[
        "session_id"
    ]
    await client.post(f"{BASE}/{sid}/questions/1")
    body = (
        await client.post(
            f"{BASE}/{sid}/questions/1/answer",
            json={"player": "A", "transcript": "algo sexual"},
        )
    ).json()
    assert body["safety_flag"] == "inappropriate"


async def test_rejects_unexpected_fields(client, make_event):
    fx = await make_event()
    resp = await client.post(BASE, json={"event_code": fx.event.code, "nombre": "Ana"})
    assert resp.status_code == 422
