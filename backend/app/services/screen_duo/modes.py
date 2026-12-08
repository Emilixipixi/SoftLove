"""Modos del Dúo en pantalla: Amistad, Crush y Pareja.

Público: estudiantes universitarios (mayores de edad). Crush y Pareja solo existen si el
organizador los activa en el evento (vienen apagados). En ningún modo hay contenido sexual,
preguntas sobre el cuerpo ni datos personales.
"""

from typing import Literal

from app.models.enums import QuestionCategory
from app.services.compatibility.affinity import softbot_message as friendship_message

DuoMode = Literal["amistad", "crush", "pareja"]
ROMANTIC_MODES: frozenset[str] = frozenset({"crush", "pareja"})

MODE_LABEL: dict[DuoMode, str] = {"amistad": "Amistad", "crush": "Crush", "pareja": "Pareja"}


def is_romantic(mode: DuoMode) -> bool:
    return mode in ROMANTIC_MODES


# Qué tipo de preguntas pide cada modo a la IA (va dentro del system prompt).
QUESTION_FOCUS: dict[DuoMode, str] = {
    "amistad": (
        "una actividad de AMISTAD. Preguntas para descubrir gustos en común: música, películas y "
        "series, pasatiempos, actividades, entretenimiento, comida, viajes soñados, personalidad "
        "en el grupo de amigos. Nada de romance ni pareja."
    ),
    "crush": (
        "el modo CRUSH: dos personas que quieren ver si hay química. Preguntas coquetas, ligeras "
        "y divertidas: primera cita ideal, detalles que conquistan, qué les saca una sonrisa, "
        "planes para conocerse, música para compartir, cómo demuestran interés. Tono juguetón "
        "y respetuoso."
    ),
    "pareja": (
        "el modo PAREJA: dos personas que quieren ver qué tan compatibles serían como pareja. "
        "Preguntas sobre citas ideales, detalles, cómo pasan el tiempo juntos, cómo resuelven un "
        "desacuerdo, planes y sueños, cómo demuestran cariño. Tono cálido, divertido y respetuoso."
    ),
}

# Qué mide la similitud en cada modo (va dentro del system prompt del juez).
JUDGE_FOCUS: dict[DuoMode, str] = {
    "amistad": "qué tan parecidos son sus gustos como amigos",
    "crush": "qué tanta química muestran sus respuestas (gustos y formas de ver las citas)",
    "pareja": "qué tan compatibles serían como pareja según sus respuestas",
}

# Preguntas aprobadas de cada modo cuando la IA no está o falla. Abiertas pero simples y
# llamativas: se responden con pocas palabras, sin opciones para elegir y sin "por qué"
# (pedido de Emilio, 3 de diciembre de 2026). La del signo zodiacal va aparte, siempre primero.
_C = QuestionCategory
QUESTION_BANK: dict[DuoMode, list[tuple[QuestionCategory, str]]] = {
    "amistad": [
        (_C.PERSONALITY, "Si fueras una mezcla de dos animales, ¿cuáles serían?"),
        (_C.GENERAL, "¿Qué superpoder elegirías por un día?"),
        (_C.MUSIC, "¿Qué canción pondrías para empezar una fiesta?"),
        (_C.ENTERTAINMENT, "Si tu vida fuera una película, ¿qué género sería?"),
        (_C.GENERAL, "¿Qué comida podrías comer toda la semana?"),
        (_C.MOVIES_SERIES, "¿A qué personaje de serie te pareces?"),
        (_C.ACTIVITIES, "Si ganaras un viaje mañana, ¿a dónde irías?"),
        (_C.PERSONALITY, "Si fueras un sabor de helado, ¿cuál serías?"),
        (_C.HOBBIES, "¿Qué talento inútil te gustaría tener?"),
        (_C.GENERAL, "¿Qué objeto nunca falta en tu mochila?"),
    ],
    "crush": [
        (_C.MUSIC, "¿Qué canción le dedicarías a alguien que te gusta?"),
        (_C.ENTERTAINMENT, "Si una primera cita fuera una película, ¿cuál sería?"),
        (_C.PERSONALITY, "¿Qué detalle te conquista al instante?"),
        (_C.GENERAL, "¿Qué postre compartirías en una cita?"),
        (_C.PERSONALITY, "Si tu forma de coquetear fuera un animal, ¿cuál sería?"),
        (_C.ACTIVITIES, "¿Qué lugar de tu ciudad elegirías para una primera cita?"),
        (_C.PERSONALITY, "¿Qué palabra te describe cuando alguien te gusta?"),
        (_C.ACTIVITIES, "¿Qué plan te haría decir que sí al instante?"),
    ],
    "pareja": [
        (_C.ENTERTAINMENT, "Si fueran un dúo famoso, ¿cuál serían?"),
        (_C.MUSIC, "¿Qué canción sería la de ustedes dos?"),
        (_C.MOVIES_SERIES, "¿Qué serie verían juntos de principio a fin?"),
        (_C.GENERAL, "Si tuvieran una mascota juntos, ¿qué animal sería?"),
        (_C.ACTIVITIES, "¿A qué lugar del mundo viajarían juntos?"),
        (_C.GENERAL, "¿Qué comida cocinarían en una cita en casa?"),
        (_C.PERSONALITY, "¿Qué palabra describe una cita perfecta?"),
        (_C.ENTERTAINMENT, "Si su historia fuera una película, ¿qué género sería?"),
    ],
}


SUGGESTIONS: dict[DuoMode, dict[str, str]] = {
    "amistad": {
        "music": "Armar una playlist con las canciones favoritas de los dos.",
        "movies_series": "Organizar una tarde de películas con el grupo.",
        "activities": "Probar juntos una actividad nueva entre clases.",
        "hobbies": "Enseñarse algo que cada uno sabe hacer.",
        "personality": "Organizar juntos una salida con el grupo.",
        "entertainment": "Compartir sus videos o juegos favoritos.",
        "general": "Contarse sus gustos y descubrir algo nuevo juntos.",
    },
    "crush": {
        "music": "Mandarse una canción cada uno y ver qué dice del otro.",
        "movies_series": "Ver juntos la película que eligieron para una primera cita.",
        "activities": "Ir por un café y seguir la conversación.",
        "personality": "Seguir conversando: hay química para rato.",
        "general": "Ir por un café y seguir la conversación.",
    },
    "pareja": {
        "music": "Armar la playlist de los dos.",
        "movies_series": "Empezar juntos una serie nueva.",
        "activities": "Planear juntos esa cita ideal que describieron.",
        "hobbies": "Aprender juntos algo nuevo.",
        "personality": "Seguir conociéndose: se nota que hay buena conexión.",
        "general": "Planear juntos un plan nuevo para este fin de semana.",
    },
}


def suggestion(mode: DuoMode, category: str | None) -> str:
    options = SUGGESTIONS[mode]
    return options.get(category or "general", options["general"])


def final_message(mode: DuoMode, affinity: int) -> str:
    if mode == "amistad":
        return friendship_message(affinity)
    if mode == "crush":
        if affinity >= 80:
            return "¡Hay química de sobra! Esto pinta muy bien."
        if affinity >= 60:
            return "¡Hay chispa! Tienen bastante en común."
        if affinity >= 40:
            return "Hay cosas en común y otras por descubrir. ¡Vale la pena conocerse más!"
        return "Son bien distintos, y a veces eso es lo más divertido."
    if affinity >= 80:
        return "¡Wow! Son muy compatibles. Se nota que se entienden."
    if affinity >= 60:
        return "¡Hacen buen equipo! Y lo que es distinto también suma."
    if affinity >= 40:
        return "Tienen puntos en común y otros por conversar. ¡Eso también es compatibilidad!"
    return "Son bien distintos: tienen mucho que descubrir el uno del otro."
