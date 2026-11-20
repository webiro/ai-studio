from app.normalizers.persian import normalize


def test_arabic_to_persian_chars():
    assert normalize("يك") == "یک"


def test_persian_digits_become_western():
    assert normalize("۱۲۳") == "123"


def test_zwnj_cleanup():
    assert normalize("می \u200c رود") == "می\u200cرود"


def test_whitespace_collapse():
    assert normalize("سلام   دنیا") == "سلام دنیا"


def test_preserves_semantics():
    src = "قیمت: ۵۰,۰۰۰ ریال."
    assert normalize(src).endswith("ریال.")
