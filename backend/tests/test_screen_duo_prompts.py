from app.services.screen_duo.generator import standalone_prompt


def test_quita_entradas_que_dependen_del_orden() -> None:
    assert (
        standalone_prompt("Última: si mañana viajaras dentro de Ecuador, ¿a dónde irías?")
        == "Si mañana viajaras dentro de Ecuador, ¿a dónde irías?"
    )
    assert (
        standalone_prompt("Empecemos con música: ¿qué no puede faltar en tu playlist?")
        == "¿Qué no puede faltar en tu playlist?"
    )
    assert (
        standalone_prompt("Pregunta importante: ¿dulce, salado o picante?")
        == "¿Dulce, salado o picante?"
    )


def test_deja_igual_las_preguntas_sin_entrada() -> None:
    for prompt in [
        "¿Qué plan te suena mejor para un sábado?",
        "Si pudieras aprender algo nuevo esta semana, ¿qué sería?",
        "En un trabajo en grupo, ¿qué papel tomas?",
    ]:
        assert standalone_prompt(prompt) == prompt
