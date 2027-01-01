from rest_framework import serializers

from .models import Story

TEXT_MAX = 8000


class StorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Story
        fields = ["id", "title", "text", "language", "created_at"]
        read_only_fields = ["id", "created_at"]
        extra_kwargs = {"title": {"max_length": 120}, "text": {"max_length": TEXT_MAX}}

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
