from app.chunkers.registry import get_chunker


TEXT = "\n\n".join(
    f"پاراگراف شماره {i} با محتوای آزمایشی درباره هوش مصنوعی و بازیابی اطلاعات. " * 3
    for i in range(1, 12)
)


def test_recursive_respects_size():
    chunks = get_chunker("recursive").chunk(TEXT, chunk_size=400, chunk_overlap=50, min_chunk_length=20)
    assert len(chunks) > 1
    assert all(len(c["text"]) <= 600 for c in chunks)


def test_fixed_no_word_split():
    chunks = get_chunker("fixed").chunk("کلمه " * 300, 100, 10, 5)
    assert all(not c["text"].startswith(" ") for c in chunks)


def test_paragraph_chunking():
    chunks = get_chunker("paragraph").chunk("اول.\n\nدوم.\n\nسوم.", 100, 0, 1)
    assert len(chunks) == 3
