from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Story
from .serializers import StorySerializer


class StoryViewSet(viewsets.ModelViewSet):
    """The stories of the reader, and only theirs (even staff only see their own: they are personal writing)."""

    serializer_class = StorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Story.objects.filter(author=self.request.user)

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
