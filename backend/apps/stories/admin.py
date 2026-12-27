from django.contrib import admin

from .models import Story


@admin.register(Story)
class StoryAdmin(admin.ModelAdmin):
    list_display = ("id", "title_pt", "title_en", "title_ja", "original_lang", "author", "created_at")
    list_filter = ("original_lang",)
    search_fields = ("title_pt", "title_en", "title_ja", "author__email")
    list_select_related = ("author",)
