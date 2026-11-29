"""Book titles in the site's languages: the catalogued table (book_titles.json) and the helpers that apply it."""

import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

LANGS = ("pt", "en", "ja")
TABLE = Path(__file__).with_name("book_titles.json")


def title_key(title: str) -> str:
    """A title as a lookup key: no case, accents, spaces or punctuation."""
    decomposed = unicodedata.normalize("NFD", title)
    bare = "".join(c for c in decomposed if not unicodedata.category(c).startswith("M"))
    return "".join(c for c in bare.lower() if c.isalnum())


@lru_cache(maxsize=1)
def _index() -> dict[str, dict[str, str]]:
    index: dict[str, dict[str, str]] = {}
    for names in json.loads(TABLE.read_text(encoding="utf-8")):
        for name in names.values():
            index[title_key(name)] = names
    return index


def find_names(title: str) -> dict[str, str] | None:
    """The entry of a catalogued title, also when the edition adds a note: "Kokoro (Tuttle Classics)", "Dom Casmurro: romance"."""
    bare = re.sub(r"\s*[(\[].*?[)\]]\s*", " ", title).strip()
    head = re.split(r"\s*[:\u2013\u2014]\s+|\s+-\s+", bare)[0] or bare
    index = _index()
    return index.get(title_key(title)) or index.get(title_key(bare)) or index.get(title_key(head))


def fill_titles(books) -> int:
    """Fill the blank title_xx fields of `books` (a queryset) from the table. Never overwrites what a librarian wrote."""
    changed = 0
    for book in books:
        names = find_names(book.title)
        if not names:
            continue
        update = []
        for lang in LANGS:
            if names.get(lang) and not getattr(book, f"title_{lang}"):
                setattr(book, f"title_{lang}", names[lang])
                update.append(f"title_{lang}")
        if update:
            book.save(update_fields=update)
            changed += 1
    return changed
