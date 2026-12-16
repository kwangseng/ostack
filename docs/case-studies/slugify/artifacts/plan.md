# Plan: add `slugify(text)` to textkit

## Header
- Goal: `textkit.slugify(text: str) -> str` — lowercase, accent-stripped, ASCII `a-z0-9` words joined by single hyphens (see `specs/text-slugify.md`).
- Approach: Add one stdlib-only function (`unicodedata`, `re`) to `textkit/__init__.py` beside `word_count`. Pipeline: NFKD-normalize → `encode("ascii","ignore").decode()` → lowercase → delete chars not in `[a-z0-9\s_-]` → collapse runs of `[\s_-]+` to `-` → `strip("-")`. Tests are plain `test_*` functions in `test_textkit.py`, called from its `__main__` block.
- Base ref: `d218a37` (branch point; no local `main` exists — repo default is `master`). All diffs below use it so they fail loudly if the ref is wrong.
- Commands: test `python3 test_textkit.py` (expects `ok`, exit 0). Lint/typecheck: none configured in repo (no config files, no deps) — not run.
- Quality baseline (ratchet floor, P3): `python3 test_textkit.py` → prints `ok`, exit 0 (observed at plan time). 0 failing tests, 0 warnings.

## Tasks

### T1: Add slugify tests (red)   (wave 1, depends: none)
read: `test_textkit.py`, `specs/text-slugify.md`      write: `test_textkit.py`
do: Add `import re` as the first line, and change the textkit import to `from textkit import word_count, slugify`. Add these functions, one assert per spec scenario, exact values:
  - `test_slugify_basic`: `slugify("Hello World") == "hello-world"`; `slugify("  Hello \t  World\n") == "hello-world"`; `slugify("foo - bar__baz") == "foo-bar-baz"`; `slugify("Top 10 Tips") == "top-10-tips"`
  - `test_slugify_accents`: `slugify("Café Crème Brûlée") == "cafe-creme-brulee"`; `slugify("ÉCOLE Ñandú") == "ecole-nandu"`; `slugify("straße 日本 test") == "strae-test"`
  - `test_slugify_edges`: `slugify("Hello, World! Don't stop.") == "hello-world-dont-stop"`; `slugify("--Hello World--") == "hello-world"`; `slugify("") == ""`; `slugify("!!! ---") == ""`
  - `test_slugify_charset`: define module-level `ADVERSARIAL = ["a\u00a0b", "x\u2014y", "\ufb01", "x\u00b2", "_a_", "a\r\n\x0bb", "\u216b", "\u0130stanbul", "\u0142\u00f3d\u017a \u00f8", "--", " ", "Hello, World! Don't stop.", "straße 日本 test", "!!! ---"]`. For each `x`, `out = slugify(x)`; assert `out == "" or re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", out)` (frozen charset / no double / no edge hyphen rule) and `slugify(x) == out` (pure). Also assert `slugify("\u0142\u00f3d\u017a \u00f8") == "odz"` (pins proposal's out-of-scope: non-decomposable ł/ø dropped).
  Replace the `__main__` body with calls to `test_word_count()`, then the four new tests, then `print("ok")`. Keep `test_word_count` unchanged.
test-first: this task IS the failing test — running it now must fail with `ImportError: cannot import name 'slugify' from 'textkit'`.
verify: `python3 test_textkit.py 2>&1 | grep -q "cannot import name 'slugify'"`     done: the run fails with that ImportError (red confirmed); `git diff test_textkit.py` shows `test_word_count` unchanged.

### T2: Implement slugify (green)   (wave 2, depends: T1)
read: `textkit/__init__.py`      write: `textkit/__init__.py`
do: Add at top `import re` and `import unicodedata`. Leave `word_count` byte-identical. Add:
  ```python
  def slugify(text: str) -> str:
      text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii").lower()
      text = re.sub(r"[^a-z0-9\s_-]", "", text)
      return re.sub(r"[\s_-]+", "-", text).strip("-")
  ```
  No other files, no dependencies.
test-first: T1's tests (currently failing with ImportError).
verify: `set -o pipefail; python3 test_textkit.py && git rev-parse -q --verify d218a37 >/dev/null && ! git diff d218a37 -- textkit/__init__.py | grep -E '^-[^-]' && git show d218a37:test_textkit.py | sed -n '3,4p' | python3 -c "import sys; assert sys.stdin.read() in open('test_textkit.py').read()" && test -z "$(git status --porcelain | grep -vE '^\?\? (\.ostack/|.*__pycache__/)' | grep -vE ' (textkit/__init__\.py|test_textkit\.py)$')"`
done: prints `ok`, exit 0; diff on `textkit/__init__.py` has only added lines (word_count untouched); `test_word_count` lines from main still present verbatim in `test_textkit.py`; no changed/new files besides `textkit/__init__.py`, `test_textkit.py` (ignoring `.ostack/`, `__pycache__/`).
