from django.contrib import admin

from .models import Story


@admin.register(Story)
class StoryAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "language", "author", "created_at")
    list_filter = ("language",)
    search_fields = ("title", "author__email")
    list_select_related = ("author",)
