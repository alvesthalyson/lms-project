from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Story
from .serializers import StorySerializer
from .services import story_service


class StoryViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """The stories of the reader, and only theirs (even staff only see their own: they are personal writing)."""

    serializer_class = StorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Story.objects.filter(author=self.request.user)

    def _saved_and_translated(self, serializer) -> Response:
        story = serializer.save()
        story_service.translate_story(story)
        return Response(self.get_serializer(story).data)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        response = self._saved_and_translated(serializer)
        response.status_code = status.HTTP_201_CREATED
        return response

    def update(self, request, *args, **kwargs):
        serializer = self.get_serializer(self.get_object(), data=request.data, partial=kwargs.pop("partial", False))
        serializer.is_valid(raise_exception=True)
        return self._saved_and_translated(serializer)

    @action(detail=True, methods=["post"])
    def translate(self, request, pk=None):
        """Tries again to translate a story that was saved without its translations."""
        story = self.get_object()
        story_service.translate_story(story)
        return Response(self.get_serializer(story).data)
