import pytest
from rest_framework.test import APIClient

from apps.stories.models import Story
from apps.users.tests.factories import MemberFactory

pytestmark = pytest.mark.django_db

TEXT = "Era uma vez uma coruja que guardava as estrelas dentro de um livro muito antigo."
PAYLOAD = {"title": "A coruja", "text": TEXT, "language": "pt"}


def as_user(user=None):
    client = APIClient()
    if user:
        client.force_authenticate(user)
    return client


class TestCreate:
    def test_anonymous_is_rejected(self):
        assert as_user().get("/api/v1/stories/").status_code == 401
        assert as_user().post("/api/v1/stories/", PAYLOAD, format="json").status_code == 401

    def test_a_story_stays_in_the_language_it_was_written_in(self, member):
        r = as_user(member).post("/api/v1/stories/", {**PAYLOAD, "language": "ja", "title": "ふくろう"}, format="json")
        assert r.status_code == 201
        assert r.json()["language"] == "ja"
        assert r.json()["title"] == "ふくろう"
        story = Story.objects.get()
        assert story.author == member and story.text == TEXT

    def test_validation(self, member):
        client = as_user(member)
        assert client.post("/api/v1/stories/", {**PAYLOAD, "title": "  "}, format="json").status_code == 400
        assert client.post("/api/v1/stories/", {**PAYLOAD, "text": "curto"}, format="json").status_code == 400
        assert client.post("/api/v1/stories/", {**PAYLOAD, "language": "fr"}, format="json").status_code == 400
        assert client.post("/api/v1/stories/", {**PAYLOAD, "text": "x" * 8001}, format="json").status_code == 400
        assert not Story.objects.exists()


class TestOwnership:
    def test_each_reader_only_sees_their_own_stories(self, member):
        other = MemberFactory()
        mine = as_user(member).post("/api/v1/stories/", PAYLOAD, format="json").json()
        as_user(other).post("/api/v1/stories/", {**PAYLOAD, "title": "B"}, format="json")
        listed = as_user(member).get("/api/v1/stories/").json()
        assert [s["id"] for s in listed["results"]] == [mine["id"]]
        assert as_user(other).get(f"/api/v1/stories/{mine['id']}/").status_code == 404
        assert as_user(other).delete(f"/api/v1/stories/{mine['id']}/").status_code == 404

    def test_rewrite_and_delete(self, member):
        client = as_user(member)
        story_id = client.post("/api/v1/stories/", PAYLOAD, format="json").json()["id"]
        r = client.put(f"/api/v1/stories/{story_id}/", {**PAYLOAD, "title": "The owl", "language": "en"}, format="json")
        assert r.status_code == 200 and r.json()["title"] == "The owl" and r.json()["language"] == "en"
        assert client.delete(f"/api/v1/stories/{story_id}/").status_code == 204
        assert not Story.objects.exists()
