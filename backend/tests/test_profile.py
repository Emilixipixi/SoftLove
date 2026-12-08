"""Perfil personal determinístico."""

from app.services.profile.catalog import compute_profile


def test_profile_is_deterministic():
    answers = [["musica", "social"], ["aventura"], ["aventura", "deporte"], ["creatividad"]]
    first = compute_profile(answers)
    second = compute_profile(list(reversed(answers)))
    assert first == second
    # Empate en segundo lugar: gana el primero del orden fijo (creatividad antes que música).
    assert first.key == "aventura__creatividad"
    assert first.title == "Espíritu aventurero con toque creativo"
    assert first.traits[0].percent == 100


def test_profile_tie_break_uses_fixed_order():
    profile = compute_profile([["humor"], ["calma"], ["social"]])
    assert profile.key == "social__calma"


def test_profile_without_traits_still_has_a_title():
    profile = compute_profile([])
    assert profile.title
    assert len(profile.traits) == 2
