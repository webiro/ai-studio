"""Persian text normalization.

Preserves semantic content: only character-level canonicalization, never removes
meaningful punctuation. Raw (pre-normalization) text is always retained upstream.
"""

# Arabic ↔ Persian character unification
_CHAR_MAP = {
    "ي": "ی", "ى": "ی", "ئ": "ی",  # arabic yeh variants → persian yeh
    "ك": "ک",                        # arabic kaf → persian kaf
    "ۀ": "ه", "ة": "ه",             # variants of heh
    "أ": "ا", "إ": "ا", "آ": "آ",   # alef variants (آ kept)
    "ؤ": "و",
}

# Persian presentation/width variants of digits
_PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
_ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩"

# ZWNJ (نیم‌فاصله) and space variants
_ZWNJ = "\u200c"
_SPACE_VARIANTS = ["\u200f", "\u200e", "\u00a0", "\u2007", "\u202f", "\t"]

_NOISE = [
    "\ufeff",  # BOM
    "\u0640",  # tatweel (kashida) — purely decorative
]


def normalize(text: str) -> str:
    out = []
    for ch in text:
        ch = _CHAR_MAP.get(ch, ch)
        if ch in _PERSIAN_DIGITS:
            ch = str(_PERSIAN_DIGITS.index(ch))  # canonical: western digits (searchable)
        elif ch in _ARABIC_DIGITS:
            ch = str(_ARABIC_DIGITS.index(ch))
        elif ch in _SPACE_VARIANTS:
            ch = " "
        elif ch == "\r":
            continue
        out.append(ch)
    text = "".join(out)

    for n in _NOISE:
        text = text.replace(n, "")

    # collapse excessive whitespace but keep newlines
    lines = [" ".join(line.split()) for line in text.split("\n")]
    text = "\n".join(lines)

    # ZWNJ hygiene: no space before ZWNJ, no doubled ZWNJ
    text = text.replace(" " + _ZWNJ, _ZWNJ).replace(_ZWNJ + " ", _ZWNJ)
    text = text.replace(_ZWNJ + _ZWNJ, _ZWNJ)
    return text.strip()
