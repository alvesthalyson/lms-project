from django.db import migrations, models


def keep_the_original(apps, schema_editor):
    """Each story keeps only the text of the language it was written in (the translations are dropped)."""
    Story = apps.get_model("stories", "Story")
    for story in Story.objects.all():
        story.title = getattr(story, f"title_{story.language}")
        story.text = getattr(story, f"text_{story.language}")
        story.save(update_fields=["title", "text"])


class Migration(migrations.Migration):
    dependencies = [("stories", "0001_initial")]

    operations = [
        migrations.RenameField("story", "original_lang", "language"),
        migrations.AddField("story", "title", models.CharField(default="", max_length=120), preserve_default=False),
        migrations.AddField("story", "text", models.TextField(default=""), preserve_default=False),
        migrations.RunPython(keep_the_original, migrations.RunPython.noop),
        migrations.RemoveField("story", "title_pt"),
        migrations.RemoveField("story", "title_en"),
        migrations.RemoveField("story", "title_ja"),
        migrations.RemoveField("story", "text_pt"),
        migrations.RemoveField("story", "text_en"),
        migrations.RemoveField("story", "text_ja"),
    ]
