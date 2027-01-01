from __future__ import annotations

import logging

from apps.stories.models import LANGS, Story

from . import translator

logger = logging.getLogger(__name__)


def translate_story(story: Story) -> str | None:
    """
    Fills the languages the story lacks, translating from the one it was written in.
    Returns None when the story ends up in all three, else why not ("no_key" or "failed"); the story is left as it is.
    """
    targets = [lang for lang in LANGS if lang != story.original_lang and not story.text_for(lang).strip()]
    if not targets:
        return None
    try:
        done = translator.translate(
            story.title_for(story.original_lang), story.text_for(story.original_lang), story.original_lang, targets
        )
    except translator.TranslationUnavailable as error:
        logger.info("Story %s stays untranslated: %s", story.pk, error)
        return error.reason
    for lang, entry in done.items():
        story.set_language(lang, entry["title"], entry["text"])
    story.save()
    return None if story.is_complete else "failed"
