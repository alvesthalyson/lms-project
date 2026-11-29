"""Fill the Português / English / 日本語 titles of the books that do not have them yet, from the built-in table.

    python manage.py seed_book_titles
"""

from django.core.management.base import BaseCommand

from apps.books.models import Book
from apps.books.title_i18n import fill_titles


class Command(BaseCommand):
    help = "Fill the blank per-language titles of the books from the catalogued table."

    def handle(self, *args, **options):
        changed = fill_titles(Book.objects.all())
        self.stdout.write(self.style.SUCCESS(f"{changed} book(s) updated."))
