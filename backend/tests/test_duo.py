"""Modo Dúo: código, doble consentimiento, cálculo determinístico y privacidad."""

from datetime import timedelta
from decimal import Decimal

from sqlalchemy import update

from app.core.db import get_sessionmaker
from app.models import DuoSession, Event
from app.models.base import utcnow
from app.models.enums import QuestionCategory
from app.services.compatibility.affinity import Answer, compute_affinity
from tests.conftest import join, play

DUO = "/api/v1/participant/duo"


async def _two_players(client, fx, choice_a=0, choice_b=0):
    a = await join(client, fx.event.code)
    b = await join(client, fx.event.code)
    await play(client, a, fx.questions, choice=choice_a)
    await play(client, b, fx.questions, choice=choice_b)
    return a, b


async def _paired(client, fx, choice_a=0, choice_b=0):
    a, b = await _two_players(client, fx, choice_a, choice_b)
    created = (await client.post(DUO, headers=a)).json()
    joined = await client.post(f"{DUO}/join", headers=b, json={"code": created["code"].lower()})
    assert joined.status_code == 200, joined.text
    return a, b, created["id"]


def _answer(qid, option, tags=(), category=QuestionCategory.MUSIC, weight="1"):
    return Answer(
        qid, int(qid[-1]), category, Decimal(weight), option, option, "music", tuple(tags)
    )


def test_affinity_formula():
    a = [_answer("q1", "pop", ["ritmo"]), _answer("q2", "rock", ["energia"]), _answer("q3", "x")]
    b = [_answer("q1", "pop", ["ritmo"]), _answer("q2", "edm", ["energia"]), _answer("q3", "y")]
    result = compute_affinity(a, b)
    # (1 + 0.5 + 0) / 3
    assert result.affinity == 50
    assert [c.label for c in result.common] == ["pop"]
    assert len(result.differences) == 1
    assert result.suggestion == "Armar una playlist compartida."


def test_affinity_is_symmetric_and_deterministic():
    a = [_answer("q1", "pop", ["ritmo"]), _answer("q2", "rock", ["energia"])]
    b = [_answer("q1", "reg", ["ritmo"]), _answer("q2", "rock", ["energia"])]
    assert compute_affinity(a, b).affinity == compute_affinity(b, a).affinity
    assert compute_affinity(a, b) == compute_affinity(a, b)


def test_affinity_language_is_about_friendship():
    from app.services.compatibility import affinity

    texts = [affinity.softbot_message(v) for v in (10, 45, 65, 95)]
    texts += list(affinity.DIFFERENCE_TEXT.values()) + list(affinity.SUGGESTIONS.values())
    joined = " ".join(texts).lower()
    for word in ("pareja", "romántic", "química", "novi", "cita", "match"):
        assert word not in joined


async def test_full_duo_flow_with_double_consent(client, make_event):
    fx = await make_event()
    a, b, duo_id = await _paired(client, fx)

    # Nadie ve un resultado hasta que ambos confirman.
    first = (await client.post(f"{DUO}/{duo_id}/confirm", headers=a)).json()
    assert first["status"] == "pending_confirmation"
    assert first["me_confirmed"] and not first["partner_confirmed"]
    assert first["result"] is None

    done = (await client.post(f"{DUO}/{duo_id}/confirm", headers=b)).json()
    assert done["status"] == "completed"
    assert done["result"]["affinity"] == 100
    host_view = (await client.get(f"{DUO}/{duo_id}", headers=a)).json()
    assert host_view["result"] == done["result"]
    assert host_view["role"] == "host" and done["role"] == "guest"


async def test_result_never_lists_the_partners_own_answers(client, make_event):
    fx = await make_event()
    a, b, duo_id = await _paired(client, fx, choice_a=0, choice_b=1)
    await client.post(f"{DUO}/{duo_id}/confirm", headers=a)
    result = (await client.post(f"{DUO}/{duo_id}/confirm", headers=b)).json()["result"]
    partner_labels = {q.options[1].label for q in fx.questions}
    my_labels = {q.options[0].label for q in fx.questions}
    shown = {c["label"] for c in result["common"]}
    # Solo aparece lo que ambos eligieron igual.
    assert shown <= (partner_labels & my_labels)
    assert all(label not in " ".join(result["differences"]) for label in partner_labels - my_labels)


async def test_either_can_cancel(client, make_event):
    fx = await make_event()
    a, b, duo_id = await _paired(client, fx)
    cancelled = (await client.post(f"{DUO}/{duo_id}/cancel", headers=b)).json()
    assert cancelled["status"] == "cancelled"
    resp = await client.post(f"{DUO}/{duo_id}/confirm", headers=a)
    assert resp.status_code == 409


async def test_code_is_single_use_and_not_self(client, make_event):
    fx = await make_event()
    a, b = await _two_players(client, fx)
    c = await join(client, fx.event.code)
    await play(client, c, fx.questions)
    code = (await client.post(DUO, headers=a)).json()["code"]
    assert len(code) == 6
    own = await client.post(f"{DUO}/join", headers=a, json={"code": code})
    assert own.json()["error"]["code"] == "DUO_SELF"
    assert (await client.post(f"{DUO}/join", headers=b, json={"code": code})).status_code == 200
    reused = await client.post(f"{DUO}/join", headers=c, json={"code": code})
    assert reused.status_code == 404


async def test_code_expires_after_ten_minutes(client, make_event):
    fx = await make_event()
    a, b = await _two_players(client, fx)
    created = (await client.post(DUO, headers=a)).json()
    async with get_sessionmaker()() as session:
        await session.execute(
            update(DuoSession)
            .where(DuoSession.code == created["code"])
            .values(expires_at=utcnow() - timedelta(seconds=1))
        )
        await session.commit()
    resp = await client.post(f"{DUO}/join", headers=b, json={"code": created["code"]})
    assert resp.status_code == 404
    assert (await client.get(f"{DUO}/{created['id']}", headers=a)).json()["status"] == "expired"


async def test_needs_a_finished_conversation(client, make_event):
    fx = await make_event()
    a = await join(client, fx.event.code)
    resp = await client.post(DUO, headers=a)
    assert resp.json()["error"]["code"] == "DUO_NEEDS_RESULT"


async def test_outsiders_cannot_read_a_duo(client, make_event):
    fx = await make_event()
    _, _, duo_id = await _paired(client, fx)
    stranger = await join(client, fx.event.code)
    assert (await client.get(f"{DUO}/{duo_id}", headers=stranger)).status_code == 404


async def test_disabled_and_limit(client, make_event):
    fx = await make_event()
    async with get_sessionmaker()() as session:
        await session.execute(
            update(Event).where(Event.id == fx.event.id).values(max_duos_per_device=1)
        )
        await session.commit()
    a, b, duo_id = await _paired(client, fx)
    await client.post(f"{DUO}/{duo_id}/confirm", headers=a)
    await client.post(f"{DUO}/{duo_id}/confirm", headers=b)
    again = await client.post(DUO, headers=a)
    assert again.json()["error"]["code"] == "DUO_LIMIT"

    async with get_sessionmaker()() as session:
        await session.execute(
            update(Event).where(Event.id == fx.event.id).values(duo_enabled=False)
        )
        await session.commit()
    off = await client.post(DUO, headers=b)
    assert off.json()["error"]["code"] == "DUO_DISABLED"


async def test_duo_results_never_reach_live(client, make_event):
    fx = await make_event()
    a, b, duo_id = await _paired(client, fx)
    await client.post(f"{DUO}/{duo_id}/confirm", headers=a)
    await client.post(f"{DUO}/{duo_id}/confirm", headers=b)
    from app.services.live.updates import build_snapshot

    async with get_sessionmaker()() as session:
        from sqlalchemy.orm import selectinload

        event = await session.get(Event, fx.event.id, options=[selectinload(Event.school)])
        snapshot = await build_snapshot(session, event)
    assert "duo" not in str(snapshot).lower()
    assert "affinity" not in str(snapshot)
