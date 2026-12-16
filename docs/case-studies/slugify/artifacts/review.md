tree: ca67fff954d4fb50518ca0a48b997a1aaad93ea3   reviewers: ostack:reviewer ×2 (claude-opus-5-5, fresh contexts)   author model: claude-opus-5-5

# Review — add-a-slugify-text-function-to

Base: `master` (no `main` branch exists). Diff: `diff.patch` (`git diff master...HEAD`).

## Kept findings
1. **Some Unicode whitespace glued words together.** Location: `textkit/__init__.py:10` (original). The code ran the ASCII `encode(..., "ignore")` before the whitespace collapse. Whitespace with no NFKD mapping to an ASCII space was therefore deleted instead of becoming a separator. Repro (run): `slugify('Hello'+c+'World')` for c in U+0085, U+1680, U+2028, U+2029 → `'helloworld'`, expected `'hello-world'`. This broke the proposal's whitespace→hyphen assumption.
   **Fixed** in d0ecee6: test-first, with the new test `test_slugify_unicode_whitespace` red then green. The fix collapses `\s+` to a space after NFKD and before the ASCII encode.

## Re-review of the post-fix diff
No findings. The reviewer ran every Unicode code point through `slugify` as `c`, `a+c+b` and `c+c`. Zero outputs fell outside `[a-z0-9]+(-[a-z0-9]+)*`. All spec scenarios are asserted and pass.

## Security review
Skipped. The function is pure string manipulation with no I/O, auth, SQL, shell, paths or network. Its regexes are linear (no nested quantifiers).

## Verification
Suite green (verified: `python3 test_textkit.py` → `ok`, exit 0). The receipt tree equals `HEAD^{tree}` at d0ecee6.

## Dropped findings
- Em dash or slash between words merges them (`x—y`→`xy`, `foo/bar`→`foobar`). Not a defect: it matches the intake Ruling that punctuation is deleted in place.
- `łódź ø`→`odz`. The proposal declares this out of scope (non-decomposable letters are dropped).
- The determinism assert in `test_slugify_charset` is near-tautological. It is harmless, and there is no failure scenario.
