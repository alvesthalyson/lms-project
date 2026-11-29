from io import StringIO

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.books.models import Book
from apps.books.title_i18n import find_names, fill_titles, title_key
from apps.books.tests.factories import BookFactory

pytestmark = pytest.mark.django_db


class TestTable:
    def test_title_key_ignores_case_accents_and_punctuation(self):
        assert title_key("Pedro Páramo") == title_key("pedro paramo!")

    def test_finds_a_title_in_any_language_and_with_an_edition_note(self):
        assert find_names("Clean Code")["pt"] == "Código Limpo"
        assert find_names("Código Limpo")["ja"] == "クリーンコード"
        assert find_names("Dom Casmurro: romance")["en"] == "Dom Casmurro"

    def test_unknown_title_is_not_found(self):
        assert find_names("A book nobody catalogued") is None


class TestFill:
    def test_fills_blank_languages_and_keeps_what_a_librarian_wrote(self):
        known = BookFactory(title="Clean Code", title_en="Clean Code (2nd ed.)")
        unknown = BookFactory(title="A book nobody catalogued")
        assert fill_titles(Book.objects.all()) == 1
        known.refresh_from_db()
        unknown.refresh_from_db()
        assert (known.title_pt, known.title_en, known.title_ja) == ("Código Limpo", "Clean Code (2nd ed.)", "クリーンコード")
        assert (unknown.title_pt, unknown.title_en, unknown.title_ja) == ("", "", "")

    def test_command_reports_how_many_books_it_updated(self):
        BookFactory(title="Cosmos")
        out = StringIO()
        call_command("seed_book_titles", stdout=out)
        assert "1 book(s) updated" in out.getvalue()


class TestApi:
    def test_list_shows_the_title_in_each_language_falling_back_to_the_catalogued_one(self):
        BookFactory(title="Clean Code", title_pt="Código Limpo", title_en="", title_ja="")
        row = APIClient().get("/api/v1/books/").json()["results"][0]
        assert row["title"] == "Clean Code"
        assert row["title_i18n"] == {"pt": "Código Limpo", "en": "Clean Code", "ja": "Clean Code"}

    def test_search_finds_a_book_by_its_translated_title(self):
        wanted = BookFactory(title="Clean Code", title_ja="クリーンコード")
        BookFactory(title="Something else")
        r = APIClient().get("/api/v1/books/", {"search": "クリーン"})
        assert [b["id"] for b in r.json()["results"]] == [wanted.pk]
