import pytest

from app.models.enums import QuestionCategory
from app.services.screen_duo.generator import (
    BankQuestionGenerator,
    DuoQuestion,
    prepare_set,
    validate_generated,
)
from app.services.screen_duo.judge import WordOverlapJudge, judge_pair
from app.services.screen_duo.zodiac import ZODIAC_PROMPT, parse_sign, zodiac_match


def test_reconoce_el_signo_como_lo_dice_la_gente() -> None:
    assert parse_sign("Soy Leo") == "leo"
    assert parse_sign("escorpión") == "escorpio"
    assert parse_sign("GÉMINIS") == "geminis"
    assert parse_sign("no sé") is None


def test_compatibilidad_por_signo_y_elemento() -> None:
    same = zodiac_match("leo", "Leo")
    assert same is not None and same.similarity == 1.0
    element = zodiac_match("aries", "sagitario")  # los dos de fuego
    assert element is not None and element.similarity == 0.9
    friendly = zodiac_match("tauro", "cáncer")  # tierra y agua
    assert friendly is not None and friendly.similarity == 0.75
    different = zodiac_match("leo", "tauro")  # fuego y tierra
    assert different is not None and different.similarity == 0.45
    assert zodiac_match("leo", "no me acuerdo") is None


async def test_el_signo_se_compara_sin_ia() -> None:
    verdict = await judge_pair(None, ZODIAC_PROMPT, "soy piscis", "escorpio")
    assert verdict.similarity == 0.9
    assert "agua" in (verdict.common or "")
    # Si no dicen un signo, se compara como cualquier otra respuesta.
    fallback = await judge_pair(None, ZODIAC_PROMPT, "no sé", "tampoco sé")
    assert fallback == await WordOverlapJudge().judge(ZODIAC_PROMPT, "no sé", "tampoco sé")


@pytest.mark.parametrize("mode", ["amistad", "crush", "pareja"])
async def test_la_primera_pregunta_siempre_es_el_signo(mode) -> None:
    bank = BankQuestionGenerator(
        [
            DuoQuestion(f"¿Qué superpoder {i} elegirías?", QuestionCategory.GENERAL, "banco")
            for i in range(6)
        ]
    )
    questions = await prepare_set(None, bank, 5, mode)
    assert len(questions) == 5
    assert questions[0].prompt == ZODIAC_PROMPT
    assert sum(q.prompt == ZODIAC_PROMPT for q in questions) == 1


def test_la_ia_no_puede_repetir_la_del_signo() -> None:
    assert (
        validate_generated({"category": "personality", "prompt": "¿Qué signo del zodiaco eres?"})
        is None
    )
    ok = {"category": "general", "prompt": "Si fueras una mezcla de dos animales, ¿cuáles serían?"}
    assert validate_generated(ok) is not None


def test_preguntas_abiertas_sin_opciones_ni_por_que() -> None:
    # Solo opciones para elegir: no es el objetivo.
    assert validate_generated({"category": "general", "prompt": "¿Playa o montaña?"}) is None
    # Pedir que expliquen: tampoco.
    assert (
        validate_generated({"category": "general", "prompt": "¿Por qué te gusta el mar?"}) is None
    )
    assert (
        validate_generated({"category": "general", "prompt": "¿Cómo sería tu día ideal?"}) is None
    )
    # Abierta y de pocas palabras, aunque tenga una "o": sí.
    good = {"category": "music", "prompt": "¿Qué canción o artista pondrías en una fiesta?"}
    assert validate_generated(good) is not None


@pytest.mark.parametrize("mode", ["amistad", "crush", "pareja"])
def test_el_banco_de_cada_modo_es_abierto_y_seguro(mode) -> None:
    from app.services.screen_duo.generator import is_closed_or_why, is_safe_text, mode_bank

    bank = mode_bank(mode)
    assert len(bank) >= 8
    for q in bank:
        assert not is_closed_or_why(q.prompt), q.prompt
        assert is_safe_text(q.prompt, mode), q.prompt
        assert len(q.prompt) <= 80, q.prompt


def test_displayed_affinity_curve():
    from app.services.screen_duo.service import displayed_affinity

    assert displayed_affinity(0) == 50
    assert displayed_affinity(1) == 100
    assert displayed_affinity(0.37) == 68
    assert displayed_affinity(1.5) == 100
