## ADDED Requirements

### Requirement: Slugify text
The system SHALL provide `textkit.slugify(text: str) -> str` that returns a lowercase ASCII slug whose words are joined by single hyphens.

#### Scenario: Basic phrase
- WHEN `slugify("Hello World")` is called
- THEN it returns `"hello-world"`

#### Scenario: Extra and mixed whitespace collapses
- WHEN `slugify("  Hello \t  World\n")` is called
- THEN it returns `"hello-world"`

#### Scenario: Existing hyphens and underscores do not double up
- WHEN `slugify("foo - bar__baz")` is called
- THEN it returns `"foo-bar-baz"`

#### Scenario: Digits kept
- WHEN `slugify("Top 10 Tips")` is called
- THEN it returns `"top-10-tips"`

### Requirement: Strip accents
The system SHALL replace accented Latin letters with their unaccented base letter and SHALL remove characters that have no ASCII decomposition.

#### Scenario: Accented letters
- WHEN `slugify("Café Crème Brûlée")` is called
- THEN it returns `"cafe-creme-brulee"`

#### Scenario: Uppercase accented letters
- WHEN `slugify("ÉCOLE Ñandú")` is called
- THEN it returns `"ecole-nandu"`

#### Scenario: Non-decomposable characters removed
- WHEN `slugify("straße 日本 test")` is called
- THEN it returns `"strae-test"`

### Requirement: Punctuation and edges
The system SHALL drop punctuation, SHALL never emit leading, trailing or consecutive hyphens, and SHALL return `""` when no letters or digits remain.

#### Scenario: Punctuation dropped
- WHEN `slugify("Hello, World! Don't stop.")` is called
- THEN it returns `"hello-world-dont-stop"`

#### Scenario: Leading and trailing separators trimmed
- WHEN `slugify("--Hello World--")` is called
- THEN it returns `"hello-world"`

#### Scenario: Empty input
- WHEN `slugify("")` is called
- THEN it returns `""`

#### Scenario: Nothing sluggable
- WHEN `slugify("!!! ---")` is called
- THEN it returns `""`

#### Scenario: Existing behaviour untouched
- WHEN `python3 test_textkit.py` is run after the change
- THEN it prints `ok` and `word_count("a b c")` still equals `3`
