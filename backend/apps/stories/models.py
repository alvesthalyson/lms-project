from django.conf import settings
from django.db import models

from apps.core.models import TimeStampedModel

LANGS = ("pt", "en", "ja")


class Lang(models.TextChoices):
    PT = "pt", "Português"
    EN = "en", "English"
    JA = "ja", "日本語"


class Story(TimeStampedModel):
    """
    A tale a reader wrote on the third floor. It is kept in the three languages of the site: the one it was
    written in, and the other two translated. A language left empty has not been translated yet.
    """

    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="stories")
    original_lang = models.CharField(max_length=2, choices=Lang.choices)
    title_pt = models.CharField(max_length=120, blank=True)
    title_en = models.CharField(max_length=120, blank=True)
    title_ja = models.CharField(max_length=120, blank=True)
    text_pt = models.TextField(blank=True)
    text_en = models.TextField(blank=True)
    text_ja = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name_plural = "stories"

    def __str__(self) -> str:
        return f"{self.title_for(self.original_lang)} ({self.author_id})"

    def title_for(self, lang: str) -> str:
        return getattr(self, f"title_{lang}")

    def text_for(self, lang: str) -> str:
        return getattr(self, f"text_{lang}")

    def set_language(self, lang: str, title: str, text: str) -> None:
        setattr(self, f"title_{lang}", title)
        setattr(self, f"text_{lang}", text)

    def missing_langs(self) -> list[str]:
        return [lang for lang in LANGS if not self.text_for(lang).strip()]

    @property
    def is_complete(self) -> bool:
        return not self.missing_langs()
