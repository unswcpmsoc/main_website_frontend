import base64
import time
from datetime import date, datetime, timedelta, timezone
from importlib import import_module
from unittest.mock import patch

from django.apps import apps
from django.contrib.auth.models import Permission, User
from django.core.cache import cache, caches
from django.core.exceptions import ValidationError
from django.test import TestCase

from . import calendar_events
from .logins import MAX_FROM_ADDRESS
from .models import BlogItem, CalendarSettings

POST = {
    "slug": "a-post",
    "blog_name": "A post",
    "date_published": "2026-01-01",
    "author": "Somebody",
    "tldr_text": "Short",
    "tags": ["Mathematics"],
    "tile_image": "https://example.com/a.png",
    "blog_image": "https://example.com/a.png",
    "text": "Long",
}


def feed(*rules: str) -> bytes:
    start = (datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y%m%dT%H%M%SZ")
    events = "".join(
        f"BEGIN:VEVENT\r\nUID:{i}\r\nSUMMARY:Event {i}\r\nDTSTART:{start if not rule else '20240101T080000Z'}\r\n{rule}END:VEVENT\r\n"
        for i, rule in enumerate(rules)
    )
    return f"BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\n{events}END:VCALENDAR\r\n".encode()


class Clean(TestCase):
    def setUp(self):
        cache.clear()
        caches["logins"].clear()


class BlogPermissions(Clean):
    def setUp(self):
        super().setUp()
        self.post = BlogItem.objects.create(**{**POST, "date_published": date(2026, 1, 1)})
        self.url = f"/api/blog_items/{self.post.id}/"
        self.user = User.objects.create_user("member", password="correct horse")

    def test_everybody_reads(self):
        for url in ("/api/blog_items/", "/api/blog_items/shortened/", "/api/blog_items/by_slug/a-post/", self.url):
            self.assertEqual(self.client.get(url).status_code, 200)
            self.client.force_login(self.user)
            self.assertEqual(self.client.get(url).status_code, 200)
            self.client.logout()

    def test_writing_needs_the_permission(self):
        new = [{**POST, "slug": "b", "blog_name": "B"}]
        for login in (False, True):
            if login:
                self.client.force_login(self.user)
            self.assertEqual(self.client.delete(self.url).status_code, 403)
            self.assertEqual(self.client.patch(self.url, {"text": "x"}, "application/json").status_code, 403)
            self.assertEqual(self.client.post("/api/blog_items/", new, "application/json").status_code, 403)
        self.user.user_permissions.set(Permission.objects.filter(content_type__model="blogitem"))
        self.assertEqual(self.client.post("/api/blog_items/", new, "application/json").status_code, 201)
        self.assertEqual(self.client.delete(self.url).status_code, 204)


class LoginLimit(Clean):
    def basic(self, password, address="1.1.1.1"):
        token = base64.b64encode(f"member:{password}".encode()).decode()
        return self.client.get(
            "/api/blog_items/", HTTP_AUTHORIZATION=f"Basic {token}", HTTP_X_FORWARDED_FOR=f"9.9.9.9, {address}"
        ).status_code

    def test_limit(self):
        User.objects.create_user("member", password="correct horse")
        self.assertEqual(self.basic("correct horse"), 200)
        for _ in range(MAX_FROM_ADDRESS):
            self.assertEqual(self.basic("wrong"), 403)
        self.assertEqual(self.basic("correct horse"), 403)
        self.assertEqual(self.basic("correct horse", "2.2.2.2"), 200)

        page = self.client.post(
            "/admin/login/", {"username": "Member", "password": "correct horse"}, HTTP_X_FORWARDED_FOR="1.1.1.1"
        )
        self.assertEqual(page.status_code, 200)  # the form again, not logged in
        caches["logins"].clear()
        self.assertTrue(self.client.login(username="member", password="correct horse"))


class CalendarFeed(Clean):
    def test_only_the_calendar_host(self):
        calendar_events.check_feed_url(CalendarSettings.load().ics_url)
        for url in (
            "http://calendar.google.com/a.ics",
            "https://169.254.169.254/latest",
            "https://calendar.google.com@localhost/a",
            "https://calendar.google.com:8000/a",
            "https://calendar.google.com.example.com/a",
            "file:///etc/passwd",
            "ftp://calendar.google.com/a",
        ):
            with self.assertRaises(ValueError):
                calendar_events.check_feed_url(url)
            with self.assertRaises(ValueError):
                calendar_events._CheckedRedirects().redirect_request(None, None, 302, "", {}, url)
        with self.assertRaises(ValidationError):
            CalendarSettings(ics_url="https://localhost/a").full_clean()

    def test_events(self):
        events = calendar_events.parse_upcoming_events(feed("", "RRULE:FREQ=WEEKLY\r\n", "RRULE:FREQ=MONTHLY;BYDAY=1TU\r\n"))
        self.assertEqual({e["title"] for e in events}, {"Event 0", "Event 1", "Event 2"})

    def test_endless_rules_are_skipped(self):
        started = time.monotonic()
        rules = ("FREQ=SECONDLY", "FREQ=MINUTELY", "FREQ=HOURLY", "FREQ=DAILY;BYSECOND=1,2,3", "FREQ=DAILY;BYHOUR=1;BYMINUTE=1,2")
        self.assertEqual(calendar_events.parse_upcoming_events(feed(*(f"RRULE:{r}\r\n" for r in rules))), [])
        self.assertLess(time.monotonic() - started, 1)

    def test_a_failure_is_not_repeated_at_once(self):
        with patch.object(calendar_events, "_fetch_ics_bytes", side_effect=OSError) as fetch, self.assertLogs("api"):
            for _ in range(3):
                self.assertEqual(self.client.get("/api/events/upcoming/").json()["events"], [])
        self.assertEqual(fetch.call_count, 1)

    def test_a_success_is_kept(self):
        with patch.object(calendar_events, "_fetch_ics_bytes", return_value=feed("")) as fetch:
            for _ in range(3):
                self.assertEqual(len(self.client.get("/api/events/upcoming/").json()["events"]), 1)
        self.assertEqual(fetch.call_count, 1)


class OldPosts(Clean):
    """The posts of the old Blogger blog arrive with the migrations."""

    def test_they_are_there(self):
        posts = BlogItem.objects.filter(date_published__lt=date(2023, 1, 1))
        self.assertEqual(posts.count(), 8)
        for post in posts:
            post.full_clean()  # so that they can be saved in the admin too
            self.assertNotIn("blogger.googleusercontent.com", post.text)

    def test_a_post_moved_by_hand_stays(self):
        BlogItem.objects.filter(slug="fracturing_search").update(text="Edited")
        BlogItem.objects.filter(slug="interactive_tasks").delete()
        import_module("api.migrations.0008_old_blog_posts").add_old_posts(apps, None)
        self.assertEqual(BlogItem.objects.get(slug="fracturing_search").text, "Edited")
        self.assertEqual(BlogItem.objects.filter(date_published__lt=date(2023, 1, 1)).count(), 8)
