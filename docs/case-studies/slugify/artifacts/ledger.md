# Ledger: add-a-slugify-text-function-to

## intake (2026-12-11, headless)
- Ruling: Non-decomposable non-ASCII chars (ß, ø, CJK) are dropped, not transliterated — no dependency allowed and stdlib can't transliterate; matches Django slugify — cost if wrong: users expecting "strasse" need a follow-up with a transliteration table.
- Ruling: Punctuation is deleted in place (Don't → dont) rather than treated as a word break — common convention, avoids "don-t" — cost if wrong: one regex tweak + scenario update.
- Ruling: Underscores and hyphens count as word separators → single hyphen — request says "join words with hyphens"; keeps output charset to a-z0-9- — cost if wrong: trivial change.
- Ruling: Empty / all-punctuation input returns "" instead of raising — most conservative, non-throwing for a pure string helper — cost if wrong: callers wanting an error add a check.
- Ruling: No type validation for non-str input — smallest change (P2); Python raises on misuse anyway — cost if wrong: add an isinstance check later.
- Ruling: Tests use existing plain-function style run by `python3 test_textkit.py` — README documents that command; no pytest assumed — cost if wrong: none, pytest also collects test_* functions.
- Ruling: Zero [NEEDS CLARIFICATION] items raised — headless run; all ambiguities resolved above as assumptions.

## plan (2026-12-11, headless)
- Ruling: Scouting done inline (3 source files, ~10 lines) instead of scout subagents — repo too small for fan-out to pay off — cost if wrong: none; all files read.
- Ruling: Lint/typecheck commands left as "none" — repo has no config or dependencies; adding tooling would break P2 — cost if wrong: add a linter in a follow-up.
- Ruling: Critic must-fix #1 (missing `import re` in tests) accepted. Should-fixes #2 (precise red check), #3 (adversarial charset inputs), #4 (status-based scope check; README check dropped), #7 (T2 re-checks test_word_count) accepted.
- Ruling: Critic #5 (ł/ø/æ dropped vs frozen "accented → base letter") NOT applied as a spec change — proposal Out-of-scope already says non-decomposable letters like ø/ß are dropped, and intake ruled the same; the plan pins `slugify("łódź ø") == "odz"` in T1 so the behaviour is explicit — cost if wrong: add a small stdlib translate table (ł→l, ø→o, æ→ae, đ→d) + scenario.
- Ruling: Critic #6 (punctuation/non-ASCII between words merges them: "AC/DC"→"acdc", "x—y"→"xy") NOT changed — consistent with intake Ruling "punctuation deleted in place"; changing it is a spec decision, not a plan one — cost if wrong: one regex change (replace with space instead of delete) + scenarios.
- Ruling: Single critique round — only one must-fix found and it was mechanical; re-running critic would not change the plan — cost if wrong: a reviewer stage catches residual issues.
- Ruling: Diff checks use base ref `d218a37`, not `main` — no local `main` branch exists (default is `master`); `git diff main` failed silently and made the T2 verify pass vacuously. Verify now uses `set -o pipefail` + `git rev-parse` guard; mutation-tested (word_count edit, test edit, stray file each fail it) — cost if wrong: base ref moves if branch is rebased; update the ref.

## build (2026-12-11, headless)
- T1 fa686da: slugify tests, red confirmed with ImportError (verified: `python3 test_textkit.py` → cannot import name 'slugify').
- T2 950abee: slugify implemented, plan verify chain exit 0 (verified: `python3 test_textkit.py` → ok; diff only adds lines; only textkit/__init__.py + test_textkit.py changed).
- Review (fresh reviewer): quality ✅, spec ❌ on one item — ADVERSARIAL[0] held a plain space instead of U+00A0. Fixed in follow-up commit (verified: ascii(ADVERSARIAL[0]) == 'a\xa0b', `python3 test_textkit.py` → ok).
- Verifier: all 12 spec scenarios met, word_count untouched, no new deps (verified by verifier running each scenario).
- Ruling: Em dash between words merges them ("x—y"→"xy"); reviewer noted untested/unspecified — matches earlier intake Ruling (punctuation deleted in place), left as is — cost if wrong: one regex change.
- Ruling: Single fix loop sufficed; no deviations from plan scope. Baseline held: test suite ok, no lint/typecheck configured, no skips added.

## review (2026-12-11, headless)
- Ruling: Diff base is `master`, not `main` — `main` does not exist locally — cost if wrong: none, the merge-base is the same init commit d218a37.
- Ruling: Security review skipped — the diff is a pure string function with no I/O, auth, shell, SQL, paths or network, and its regexes are linear — cost if wrong: low; a security reviewer can run on the PR.
- Ruling: Kept and fixed the Unicode-whitespace finding (U+0085/1680/2028/2029 glued words). Reproduced, then fixed test-first in d0ecee6 (verified: `python3 test_textkit.py` → ok) — cost if wrong: none, the behaviour now matches the proposal's whitespace assumption.
- Ruling: Re-review of the post-fix diff was run by a fresh reviewer, because the fix commit voided the first receipt. It returned no findings — cost if wrong: QA/PR stage catches residuals.
- Ruling: Dropped 3 non-findings (em dash merge, ł/ø dropped, tautological assert). Each is consistent with an earlier Ruling, out of scope, or has no failure scenario; see review.md.
- Ruling: QA stage skipped as N/A — change is a pure library function with no UI/HTTP surface — cost if wrong: none; unit tests cover behaviour.

## ship (2026-12-11, headless)
- Preconditions verified this turn: review receipt tree ca67fff == HEAD^{tree}; `python3 test_textkit.py` → ok (exit 0); no skips added; branch is ostack/add-a-slugify-text-function-to.
- Ruling: No git remote configured (`git push` failed: no repository) — stopped at step 2 per skill; no PR opened, no PR URL — cost if wrong: human adds a remote, pushes the branch, and opens the PR from the body drafted from proposal.md.
- Not merged, not pushed to main.

## compound (2026-12-11, headless)
- Ruling: No new lesson. The one real defect (Unicode whitespace glued words) is already enforced by a committed test, `test_slugify_unicode_whitespace` (d0ecee6), which was seen red then green. The `main`-vs-`master` vacuous diff check was fixed in the plan and is specific to this repo's ref name; a learning would not change what a future run does — cost if wrong: one repeat of a cheap, quickly caught mistake.
- Sediment: none — no file added — the Unicode-whitespace lesson is covered by an existing test (rung 2); nothing else cleared the bar.
