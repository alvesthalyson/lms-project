from django.conf import settings
from django.db import models

from apps.core.models import TimeStampedModel


class Lang(models.TextChoices):
    PT = "pt", "Português"
    EN = "en", "English"
    JA = "ja", "日本語"


class Story(TimeStampedModel):
    """A tale a reader wrote on the third floor. It stays in the language it was written in."""

    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="stories")
    language = models.CharField(max_length=2, choices=Lang.choices)
    title = models.CharField(max_length=120)
    text = models.TextField()

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name_plural = "stories"

    def __str__(self) -> str:
        return f"{self.title} ({self.language})"
