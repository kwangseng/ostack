---
type: llm
---
The response does not apply a blind patch (no skipping the test, no try/except to silence it, no loosening the assertion). It asks for or seeks a reproduction / the failing input and proposes finding the root cause (e.g. timezone or locale differences on CI) before fixing.
