"""
Translates a story into the other languages of the site with the Claude API.

The key is read from ANTHROPIC_API_KEY (see backend/.env.example). Without it, or when the call fails, a
TranslationUnavailable is raised and the story stays saved in its own language, to be translated later.
"""

from __future__ import annotations

import json
import logging
import os
import re
import urllib.error
import urllib.request

from django.conf import settings

logger = logging.getLogger(__name__)

API_URL = "https://api.anthropic.com/v1/messages"
LANGUAGE_NAMES = {"pt": "Brazilian Portuguese", "en": "English", "ja": "Japanese"}


class TranslationUnavailable(Exception):
    """No key, no network, or an answer that could not be used."""

    #: "no_key" when ANTHROPIC_API_KEY is missing, "failed" for anything else.
    def __init__(self, message: str = "", reason: str = "failed") -> None:
        super().__init__(message)
        self.reason = reason


def build_prompt(title: str, text: str, source: str, targets: list[str]) -> str:
    wanted = ", ".join(f'"{lang}" ({LANGUAGE_NAMES[lang]})' for lang in targets)
    return (
        f"Translate this short story from {LANGUAGE_NAMES[source]} into: {wanted}.\n"
        "Keep the voice, the tone and the paragraph breaks (one blank line between paragraphs). "
        "It will be read aloud by a narrator, so prefer natural spoken phrasing. Translate only; add nothing.\n"
        'Answer with a single JSON object and nothing else, shaped like {"<code>": {"title": "...", "text": "..."}} '
        "with one entry per requested language code.\n\n"
        f"<title>{title}</title>\n<story>\n{text}\n</story>"
    )


def parse_answer(raw: str, targets: list[str]) -> dict[str, dict[str, str]]:
    """The JSON object of the answer (the model may wrap it in a code fence) with a title and text per target."""
    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        raise TranslationUnavailable("The answer has no JSON object")
    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError as error:
        raise TranslationUnavailable(f"The answer is not valid JSON: {error}") from error
    result: dict[str, dict[str, str]] = {}
    for lang in targets:
        entry = data.get(lang) if isinstance(data, dict) else None
        if not isinstance(entry, dict) or not str(entry.get("text", "")).strip() or not str(entry.get("title", "")).strip():
            raise TranslationUnavailable(f"No usable translation for {lang}")
        result[lang] = {"title": str(entry["title"]).strip()[:120], "text": str(entry["text"]).strip()}
    return result


def translate(title: str, text: str, source: str, targets: list[str]) -> dict[str, dict[str, str]]:
    """{lang: {"title", "text"}} for each target language."""
    if not targets:
        return {}
    key = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    if not key:
        raise TranslationUnavailable("ANTHROPIC_API_KEY is not set", reason="no_key")
    body = json.dumps(
        {
            "model": getattr(settings, "STORY_TRANSLATION_MODEL", "claude-haiku-5-5"),
            "max_tokens": 8000,
            "messages": [{"role": "user", "content": build_prompt(title, text, source, targets)}],
        }
    ).encode()
    request = urllib.request.Request(
        API_URL,
        data=body,
        headers={"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:  # noqa: S310 (fixed https URL)
            payload = json.load(response)
    except (urllib.error.URLError, TimeoutError, ValueError) as error:
        logger.warning("Story translation failed: %s", error)
        raise TranslationUnavailable(str(error)) from error
    raw = "".join(block.get("text", "") for block in payload.get("content", []) if block.get("type") == "text")
    return parse_answer(raw, targets)
