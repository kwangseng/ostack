# Analysis: spec ↔ plan coverage

## Requirement / scenario → task
| Requirement | Scenario | Task(s) | Verify |
|---|---|---|---|
| Slugify text | Basic phrase | T1 (`test_slugify_basic`), T2 | `python3 test_textkit.py` |
| Slugify text | Extra and mixed whitespace collapses | T1 (`test_slugify_basic`), T2 | same |
| Slugify text | Existing hyphens and underscores do not double up | T1 (`test_slugify_basic`), T2 | same |
| Slugify text | Digits kept | T1 (`test_slugify_basic`), T2 | same |
| Strip accents | Accented letters | T1 (`test_slugify_accents`), T2 | same |
| Strip accents | Uppercase accented letters | T1 (`test_slugify_accents`), T2 | same |
| Strip accents | Non-decomposable characters removed | T1 (`test_slugify_accents`), T2 | same |
| Punctuation and edges | Punctuation dropped | T1 (`test_slugify_edges`), T2 | same |
| Punctuation and edges | Leading and trailing separators trimmed | T1 (`test_slugify_edges`), T2 | same |
| Punctuation and edges | Empty input | T1 (`test_slugify_edges`), T2 | same |
| Punctuation and edges | Nothing sluggable | T1 (`test_slugify_edges`), T2 | same |
| Punctuation and edges | Existing behaviour untouched | T1 (keeps `test_word_count`), T2 (word_count byte-identical) | `python3 test_textkit.py` + T2 diff check |

## Frozen intent → task
| Frozen clause | Task(s) |
|---|---|
| Output only `a-z0-9-`, no double/edge hyphens | T1 (`test_slugify_charset`), T2 |
| Accented letters map to base letter | T1 (`test_slugify_accents`), T2 |
| Pure function | T1 (`test_slugify_charset` determinism), T2 (no I/O/globals) |
| `word_count` + existing test unchanged | T1, T2 (diff check) |
| No third-party dependency | T2 (stdlib `re`, `unicodedata` only) |

## Task → requirement
| Task | Requirements |
|---|---|
| T1 | Slugify text; Strip accents; Punctuation and edges |
| T2 | Slugify text; Strip accents; Punctuation and edges |

Gaps: none. Orphans: none.
