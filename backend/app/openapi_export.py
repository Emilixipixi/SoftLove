"""Exporta el esquema OpenAPI para generar los tipos del frontend.

Uso (desde backend/): python -m app.openapi_export ../frontend/openapi.json
"""

import json
import sys
from pathlib import Path

from app.main import app


def main() -> None:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("openapi.json")
    target.write_text(json.dumps(app.openapi(), indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"OpenAPI exportado en {target}")


if __name__ == "__main__":
    main()
