from django.db import migrations, models


def fill(apps, schema_editor):
    from apps.books.title_i18n import fill_titles

    fill_titles(apps.get_model("books", "Book").objects.all())


class Migration(migrations.Migration):
    dependencies = [("books", "0004_author_country")]

    operations = [
        migrations.AddField(
            model_name="book",
            name="title_pt",
            field=models.CharField(blank=True, max_length=255, verbose_name="title (Português)"),
        ),
        migrations.AddField(
            model_name="book",
            name="title_en",
            field=models.CharField(blank=True, max_length=255, verbose_name="title (English)"),
        ),
        migrations.AddField(
            model_name="book",
            name="title_ja",
            field=models.CharField(blank=True, max_length=255, verbose_name="title (日本語)"),
        ),
        migrations.RunPython(fill, migrations.RunPython.noop),
    ]
