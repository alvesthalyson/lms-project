from __future__ import annotations

import logging

from apps.stories.models import LANGS, Story

from . import translator

logger = logging.getLogger(__name__)


def translate_story(story: Story) -> bool:
    """
    Fills the languages the story lacks, translating from the one it was written in.
    Returns True when the story ends up in all three. On failure the story is left as it is.
    """
    targets = [lang for lang in LANGS if lang != story.original_lang and not story.text_for(lang).strip()]
    if not targets:
        return True
    try:
        done = translator.translate(
            story.title_for(story.original_lang), story.text_for(story.original_lang), story.original_lang, targets
        )
    except translator.TranslationUnavailable as error:
        logger.info("Story %s stays untranslated: %s", story.pk, error)
        return False
    for lang, entry in done.items():
        story.set_language(lang, entry["title"], entry["text"])
    story.save()
    return story.is_complete
