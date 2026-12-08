"""Tokens aleatorios, hashes y contraseñas."""

import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError

_hasher = PasswordHasher()

# Crockford base32 sin I, L, O, U: evita confusiones al leer o dictar.
CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
# Para el código de dúo además se quitan 0 y 1 (se confunden con O e I).
DUO_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"


def new_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def random_code(length: int, alphabet: str = CODE_ALPHABET) -> str:
    return "".join(secrets.choice(alphabet) for _ in range(length))


def new_event_code() -> str:
    """Código de evento no secuencial: 'SL' + 7 caracteres aleatorios."""
    return "SL" + random_code(7)


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except (VerifyMismatchError, InvalidHashError):
        return False
