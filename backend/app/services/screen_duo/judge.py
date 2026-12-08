"""Compara las respuestas libres de los dos estudiantes a una misma pregunta.

La IA devuelve qué tan parecidas son (0 a 1), lo que tienen en común en pocas palabras y un
comentario de SoftBot. El porcentaje final es un estimado de SoftBot, no un cálculo exacto.
Sin IA (o si falla o se pasa el tope por hora) se compara por palabras en común.
"""

import logging
import re
from dataclasses import dataclass
from typing import Any, Protocol

from pydantic import BaseModel, Field, ValidationError

from app.services.ai.budget import budget
from app.services.ai.structured import StructuredCallError, Vendor, call_structured
from app.services.ai.text import normalize
from app.services.screen_duo.generator import is_safe_text
from app.services.screen_duo.modes import JUDGE_FOCUS, DuoMode, is_romantic
from app.services.screen_duo.zodiac import is_zodiac_question, zodiac_match

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class PairVerdict:
    similarity: float
    common: str | None
    reply: str


class PairJudge(Protocol):
    async def judge(
        self, question: str, answer_a: str, answer_b: str, mode: DuoMode = "amistad"
    ) -> PairVerdict: ...


_STOPWORDS = frozenset(
    {
        "a",
        "al",
        "algo",
        "algun",
        "alguna",
        "ante",
        "con",
        "de",
        "del",
        "el",
        "en",
        "es",
        "esa",
        "ese",
        "eso",
        "esta",
        "este",
        "esto",
        "la",
        "las",
        "le",
        "lo",
        "los",
        "me",
        "mi",
        "mis",
        "mucho",
        "muy",
        "no",
        "o",
        "para",
        "pero",
        "por",
        "porque",
        "que",
        "se",
        "si",
        "sin",
        "su",
        "sus",
        "te",
        "tambien",
        "tu",
        "un",
        "una",
        "uno",
        "unos",
        "y",
        "ya",
        "yo",
        "gusta",
        "gustan",
        "gusto",
        "prefiero",
        "creo",
        "seria",
        "pues",
        "bueno",
        "ehh",
        "mmm",
    }
)


def _words(text: str) -> set[str]:
    return {w for w in normalize(text).split() if len(w) > 2 and w not in _STOPWORDS}


class WordOverlapJudge:
    """Modo gratuito: palabras importantes en común."""

    async def judge(
        self, question: str, answer_a: str, answer_b: str, mode: DuoMode = "amistad"
    ) -> PairVerdict:
        a, b = _words(answer_a), _words(answer_b)
        shared = sorted(a & b)
        similarity = min(1.0, len(shared) / min(len(a), len(b))) if a and b else 0.0
        if shared:
            reply = "¡Coinciden en algo! Los dos mencionaron " + ", ".join(shared[:2]) + "."
            return PairVerdict(similarity, ", ".join(shared[:3]), reply)
        return PairVerdict(similarity, None, "¡Respuestas distintas! Eso también suma.")


class _Verdict(BaseModel):
    similarity: float = Field(ge=0, le=1)
    common: str = Field(default="", max_length=80)
    reply: str = Field(min_length=1, max_length=200)


TOOL_NAME = "comparar_respuestas"
SYSTEM_PROMPT = """Eres SoftBot, de SoftLove: un juego para dos estudiantes universitarios \
(mayores de edad), en modo {mode}. Te doy una pregunta y lo que respondió cada uno (texto \
transcrito, puede tener errores). Compara sus respuestas y llama a comparar_respuestas.

- similarity: de 0 a 1, {focus} en esta respuesta. Busca conexiones, no respuestas \
iguales: 1 = lo mismo, 0.7 = mismo estilo o gusto parecido, 0.4 = distintas pero combinan \
bien, 0.2 = opuestas.
- common: lo que tienen en común en 2 a 6 palabras (vacío si nada).
- reply: una frase corta (máximo 120 caracteres), divertida y amable, comentando las dos \
respuestas como algo positivo. Usa "los dos" o "ustedes", nunca nombres.
Reglas: {romance}nunca contenido sexual, nada sobre apariencia, religión, política, familia ni \
salud, no repitas datos personales, sin emojis, español neutro."""


def system_prompt(mode: DuoMode) -> str:
    romance = (
        "tono coqueto y respetuoso, "
        if is_romantic(mode)
        else "solo amistad (nunca romance ni pareja), "
    )
    return SYSTEM_PROMPT.format(mode=mode.upper(), focus=JUDGE_FOCUS[mode], romance=romance)


_PARAMETERS: dict[str, Any] = {
    "type": "object",
    "properties": {
        "similarity": {"type": "number", "minimum": 0, "maximum": 1},
        "common": {"type": "string", "maxLength": 80},
        "reply": {"type": "string", "maxLength": 200},
    },
    "required": ["similarity", "common", "reply"],
}


class AIPairJudge:
    def __init__(
        self, vendor: Vendor, api_key: str, model: str, timeout: float, transport: Any = None
    ) -> None:
        self._vendor = vendor
        self._api_key = api_key
        self._model = model
        self._timeout = timeout
        self._transport = transport

    async def judge(
        self, question: str, answer_a: str, answer_b: str, mode: DuoMode = "amistad"
    ) -> PairVerdict:
        args = await call_structured(
            vendor=self._vendor,
            api_key=self._api_key,
            model=self._model,
            timeout=self._timeout,
            system=system_prompt(mode),
            user=f"Pregunta: {question}\nRespuesta 1: {answer_a}\nRespuesta 2: {answer_b}",
            name=TOOL_NAME,
            description="Registra la comparación de las dos respuestas.",
            parameters=_PARAMETERS,
            max_tokens=150,
            transport=self._transport,
        )
        try:
            verdict = _Verdict.model_validate(args)
        except ValidationError:
            raise StructuredCallError("La IA respondió en un formato inesperado") from None
        common = verdict.common.strip() or None
        if common and not is_safe_text(common, mode):
            common = None
        reply = re.sub(r"\s+", " ", verdict.reply).strip()
        if not is_safe_text(reply, mode):
            reply = "¡Gracias a los dos! Vamos con la siguiente."
        return PairVerdict(verdict.similarity, common, reply)


async def judge_pair(
    judge: PairJudge | None,
    question: str,
    answer_a: str,
    answer_b: str,
    mode: DuoMode = "amistad",
) -> PairVerdict:
    # Signo zodiacal: regla fija de elementos, sin IA (siempre el mismo resultado).
    if is_zodiac_question(question):
        match = zodiac_match(answer_a, answer_b)
        if match is not None:
            return PairVerdict(match.similarity, match.common, match.reply)
    if judge is not None and budget.try_spend():
        try:
            return await judge.judge(question, answer_a, answer_b, mode)
        except StructuredCallError as exc:
            log.warning("Comparación de la IA no usada: %s. Se compara por palabras.", exc)
    return await WordOverlapJudge().judge(question, answer_a, answer_b, mode)
