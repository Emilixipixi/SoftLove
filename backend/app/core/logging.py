"""Logging sin contenido sensible.

Regla del proyecto: las transcripciones y los tokens nunca se escriben en logs.
El log de acceso de uvicorn se reduce a método, ruta sin query string y estado.
"""

import logging
import re

_TOKEN_IN_PATH = re.compile(r"[?#].*$")


class _NoQueryStringFilter(logging.Filter):
    """Quita la query string de las líneas de acceso (allí podrían viajar tokens)."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.args, tuple) and len(record.args) >= 3:
            args = list(record.args)
            if isinstance(args[2], str):
                args[2] = _TOKEN_IN_PATH.sub("", args[2])
                record.args = tuple(args)
        return True


def configure_logging() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    logging.getLogger("uvicorn.access").addFilter(_NoQueryStringFilter())
