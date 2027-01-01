import pytest
from rest_framework.test import APIClient

from apps.stories.models import Story
from apps.stories.services import translator
from apps.users.tests.factories import MemberFactory

pytestmark = pytest.mark.django_db

TEXT = "Era uma vez uma coruja que guardava as estrelas dentro de um livro muito antigo."


def as_user(user=None):
    client = APIClient()
    if user:
        client.force_authenticate(user)
    return client


@pytest.fixture
def fake_translation(monkeypatch):
    calls = []

    def fake(title, text, source, targets):
        calls.append((source, list(targets)))
        return {lang: {"title": f"{title} [{lang}]", "text": f"{text} [{lang}]"} for lang in targets}

    monkeypatch.setattr(translator, "translate", fake)
    return calls


@pytest.fixture
def no_translation(monkeypatch):
    def down(*args, **kwargs):
        raise translator.TranslationUnavailable("no key")

    monkeypatch.setattr(translator, "translate", down)


class TestCreate:
    def test_anonymous_is_rejected(self):
        assert as_user().get("/api/v1/stories/").status_code == 401
        assert as_user().post("/api/v1/stories/", {}, format="json").status_code == 401

    def test_a_story_written_in_portuguese_is_translated_into_the_other_two(self, member, fake_translation):
        r = as_user(member).post("/api/v1/stories/", {"title": "A coruja", "text": TEXT, "language": "pt"}, format="json")
        assert r.status_code == 201
        body = r.json()
        assert fake_translation == [("pt", ["en", "ja"])]
        assert body["original_lang"] == "pt"
        assert body["complete"] is True and body["missing"] == []
        assert body["translation_error"] is None
        assert body["translations"]["pt"] == {"title": "A coruja", "text": TEXT}
        assert body["translations"]["en"]["title"] == "A coruja [en]"
        assert body["translations"]["ja"]["text"] == f"{TEXT} [ja]"

    def test_a_story_in_japanese_is_translated_into_portuguese_and_english(self, member, fake_translation):
        r = as_user(member).post(
            "/api/v1/stories/", {"title": "ふくろう", "text": "むかしむかし、星を本の中にしまうふくろうがいました。", "language": "ja"}, format="json"
        )
        assert r.status_code == 201
        assert fake_translation == [("ja", ["pt", "en"])]
        assert r.json()["complete"] is True

    def test_without_a_translator_the_story_is_saved_in_its_own_language(self, member, no_translation):
        r = as_user(member).post("/api/v1/stories/", {"title": "A coruja", "text": TEXT, "language": "pt"}, format="json")
        assert r.status_code == 201
        assert r.json()["complete"] is False
        assert r.json()["missing"] == ["en", "ja"]
        assert r.json()["translation_error"] == "failed"
        assert Story.objects.get().text_pt == TEXT

    def test_without_a_key_the_answer_says_so(self, member, monkeypatch):
        monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
        r = as_user(member).post("/api/v1/stories/", {"title": "A coruja", "text": TEXT, "language": "pt"}, format="json")
        assert r.status_code == 201
        assert r.json()["translation_error"] == "no_key"
        assert r.json()["complete"] is False

    def test_validation(self, member, fake_translation):
        client = as_user(member)
        assert client.post("/api/v1/stories/", {"title": "  ", "text": TEXT, "language": "pt"}, format="json").status_code == 400
        assert client.post("/api/v1/stories/", {"title": "A", "text": "curto", "language": "pt"}, format="json").status_code == 400
        assert client.post("/api/v1/stories/", {"title": "A", "text": TEXT, "language": "fr"}, format="json").status_code == 400
        assert client.post("/api/v1/stories/", {"title": "A", "text": "x" * 8001, "language": "pt"}, format="json").status_code == 400
        assert not Story.objects.exists()


class TestRetryAndEdit:
    def test_translate_again_after_a_failure(self, member, no_translation, monkeypatch):
        client = as_user(member)
        story_id = client.post("/api/v1/stories/", {"title": "A coruja", "text": TEXT, "language": "pt"}, format="json").json()["id"]
        monkeypatch.setattr(
            translator, "translate", lambda t, x, s, targets: {lang: {"title": f"{t}-{lang}", "text": f"{x}-{lang}"} for lang in targets}
        )
        r = client.post(f"/api/v1/stories/{story_id}/translate/")
        assert r.status_code == 200
        assert r.json()["complete"] is True
        assert r.json()["translations"]["en"]["title"] == "A coruja-en"

    def test_rewriting_translates_again_from_the_new_text(self, member, fake_translation):
        client = as_user(member)
        story_id = client.post("/api/v1/stories/", {"title": "A coruja", "text": TEXT, "language": "pt"}, format="json").json()["id"]
        r = client.put(
            f"/api/v1/stories/{story_id}/", {"title": "The owl", "text": "Once upon a time an owl kept the stars in a book.", "language": "en"}, format="json"
        )
        assert r.status_code == 200
        body = r.json()
        assert body["original_lang"] == "en"
        assert body["translations"]["en"]["title"] == "The owl"
        assert body["translations"]["pt"]["title"] == "The owl [pt]"
        assert fake_translation[-1] == ("en", ["pt", "ja"])


class TestOwnership:
    def test_each_reader_only_sees_their_own_stories(self, member, fake_translation):
        other = MemberFactory()
        mine = as_user(member).post("/api/v1/stories/", {"title": "A", "text": TEXT, "language": "pt"}, format="json").json()
        as_user(other).post("/api/v1/stories/", {"title": "B", "text": TEXT, "language": "pt"}, format="json")
        listed = as_user(member).get("/api/v1/stories/").json()
        assert [s["id"] for s in listed["results"]] == [mine["id"]]
        assert as_user(other).get(f"/api/v1/stories/{mine['id']}/").status_code == 404
        assert as_user(other).delete(f"/api/v1/stories/{mine['id']}/").status_code == 404

    def test_delete(self, member, fake_translation):
        client = as_user(member)
        story_id = client.post("/api/v1/stories/", {"title": "A", "text": TEXT, "language": "pt"}, format="json").json()["id"]
        assert client.delete(f"/api/v1/stories/{story_id}/").status_code == 204
        assert not Story.objects.exists()


class TestTranslatorParsing:
    def test_parses_json_inside_a_code_fence(self):
        raw = '```json\n{"en": {"title": "T", "text": "X"}, "ja": {"title": "題", "text": "文"}}\n```'
        assert translator.parse_answer(raw, ["en", "ja"]) == {"en": {"title": "T", "text": "X"}, "ja": {"title": "題", "text": "文"}}

    def test_rejects_a_missing_language_and_garbage(self):
        with pytest.raises(translator.TranslationUnavailable):
            translator.parse_answer('{"en": {"title": "T", "text": "X"}}', ["en", "ja"])
        with pytest.raises(translator.TranslationUnavailable):
            translator.parse_answer("sorry, no", ["en"])

    def test_no_key_means_unavailable(self, monkeypatch):
        monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
        with pytest.raises(translator.TranslationUnavailable):
            translator.translate("A", TEXT, "pt", ["en", "ja"])
