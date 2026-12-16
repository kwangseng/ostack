# Proposal: add `slugify(text)` to textkit

## Why
Users of textkit who need URL- or filename-safe identifiers from human text (titles, names) currently have to hand-roll the conversion, and accented input such as "Café Crème" is easy to get wrong. A single `slugify` function gives one predictable, ASCII-only result.

## What changes
- Add `slugify(text: str) -> str` to `textkit/__init__.py` (next to `word_count`, `textkit/__init__.py:1`).
- Behaviour: strip accents (Unicode NFKD decomposition, drop non-ASCII remainder), lowercase, drop punctuation, join words with single hyphens, no leading/trailing hyphens.
- Add tests to `test_textkit.py`, wired into its `__main__` runner (`test_textkit.py:6-7`), so `python3 test_textkit.py` covers them.

## Out of scope
- Transliteration of non-decomposable scripts/letters (e.g. CJK, Cyrillic, `ß`, `ø`) — they are dropped, not transliterated.
- Options/parameters (custom separator, max length, stop words, allow-unicode mode).
- New dependencies (stdlib `unicodedata` / `re` only).
- Changes to `word_count`.

## Intent & boundaries
<frozen>
- `slugify` output SHALL contain only characters `a-z`, `0-9` and `-`; never two hyphens in a row; never a leading or trailing hyphen.
- Accented Latin letters SHALL map to their unaccented base letter (é→e, ñ→n), not be dropped.
- `slugify` SHALL be a pure function: same input, same output; no I/O, no global state.
- `word_count` behaviour and the existing test SHALL remain unchanged.
- No third-party dependency may be added.
</frozen>

## Assumptions
- Input is a `str`; non-str input is not validated (Python raises naturally). 
- "Words" are runs of ASCII letters/digits after accent stripping; whitespace, hyphens and underscores between them become a single hyphen.
- Punctuation inside a word is removed without splitting it (`"Don't"` → `"dont"`), matching the common Django-style convention.
- Characters with no ASCII decomposition are removed (`"straße"` → `"strae"`, `"日本"` → `""`).
- Empty or all-separator/all-punctuation input returns `""` (no error).
- Digits are kept as-is.
- Tests follow the existing plain-function style run by `python3 test_textkit.py` (no pytest dependency assumed).

Size: single small change, one build session. No split needed.
