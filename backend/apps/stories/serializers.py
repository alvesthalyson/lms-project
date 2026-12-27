from rest_framework import serializers

from .models import LANGS, Lang, Story

TEXT_MAX = 8000


class StorySerializer(serializers.ModelSerializer):
    """Reads: the story in its three languages. Writes: a title, a text and the language they are written in."""

    title = serializers.CharField(write_only=True, max_length=120)
    text = serializers.CharField(write_only=True, max_length=TEXT_MAX)
    language = serializers.ChoiceField(choices=Lang.choices, write_only=True)
    translations = serializers.SerializerMethodField()
    missing = serializers.SerializerMethodField()
    complete = serializers.SerializerMethodField()

    class Meta:
        model = Story
        fields = ["id", "original_lang", "title", "text", "language", "translations", "missing", "complete", "created_at"]
        read_only_fields = ["id", "original_lang", "created_at"]

    def get_translations(self, story: Story) -> dict[str, dict[str, str]]:
        return {lang: {"title": story.title_for(lang), "text": story.text_for(lang)} for lang in LANGS}

    def get_missing(self, story: Story) -> list[str]:
        return story.missing_langs()

    def get_complete(self, story: Story) -> bool:
        return story.is_complete

    def validate_title(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_text(self, value: str) -> str:
        value = value.strip()
        if len(value) < 20:
            raise serializers.ValidationError("The story is too short.")
        return value

    def create(self, validated_data: dict) -> Story:
        lang = validated_data["language"]
        story = Story(author=self.context["request"].user, original_lang=lang)
        story.set_language(lang, validated_data["title"], validated_data["text"])
        story.save()
        return story

    def update(self, story: Story, validated_data: dict) -> Story:
        """Rewriting a story throws its translations away: they are made again from the new text."""
        lang = validated_data.get("language", story.original_lang)
        for other in LANGS:
            story.set_language(other, "", "")
        story.original_lang = lang
        story.set_language(lang, validated_data.get("title", story.title_for(lang)), validated_data.get("text", story.text_for(lang)))
        story.save()
        return story
