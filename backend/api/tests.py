import base64
import time
from datetime import date, datetime, timedelta, timezone
from importlib import import_module
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.apps import apps
from django.contrib.auth.models import Permission, User
from django.core.cache import cache, caches
from django.core.exceptions import ValidationError
from django.test import RequestFactory, TestCase

from . import calendar_events, logins
from .logins import MAX_PER_ACCOUNT, MAX_PER_ACCOUNT_AND_ADDRESS, MAX_PER_ADDRESS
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


SYDNEY = ZoneInfo("Australia/Sydney")
MONDAYS = "DTSTART;TZID=Australia/Sydney:20260907T180000\nDTEND;TZID=Australia/Sydney:20260907T190000\nRRULE:FREQ=WEEKLY"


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

    def test_nul_is_no_server_error(self):
        for path, status in (("by_slug/%00/", 404), ("by_name/a%00/", 404), ("filter_by_tags/?tags=%00", 400)):
            self.assertEqual(self.client.get(f"/api/blog_items/{path}").status_code, status)
        token = base64.b64encode(b"a\0:b").decode()
        self.assertEqual(self.client.get("/api/blog_items/", HTTP_AUTHORIZATION=f"Basic {token}").status_code, 403)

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


    def test_tags_are_a_list_of_words(self):
        self.user.user_permissions.set(Permission.objects.filter(content_type__model="blogitem"))
        self.client.force_login(self.user)
        for tags in (5, {}, "Mathematics", [5], [["Mathematics"]], ["Mathematics"] * 2, None):
            for answer in (
                self.client.post("/api/blog_items/", {**POST, "slug": "b", "blog_name": "B", "tags": tags}, "application/json"),
                self.client.patch(self.url, {"tags": tags}, "application/json"),
            ):
                self.assertEqual(answer.status_code, 400, tags)
        self.assertEqual(self.client.patch(self.url, {"tldr_text": "set " * 5000}, "application/json").status_code, 400)
        self.assertEqual(self.client.patch(self.url, {"tags": []}, "application/json").status_code, 200)


class AdminPermissions(Clean):
    def test_calendar_settings_need_the_permission(self):
        CalendarSettings.objects.all().delete()
        self.client.force_login(User.objects.create_user("helper", password="correct horse", is_staff=True))
        new = {"ics_url": "https://calendar.google.com/a.ics", "google_subscribe_url": ""}
        self.assertEqual(self.client.post("/admin/api/calendarsettings/add/", new).status_code, 403)
        self.assertFalse(CalendarSettings.objects.exists())
        self.client.force_login(User.objects.create_superuser("boss", password="correct horse"))
        self.assertEqual(self.client.post("/admin/api/calendarsettings/add/", new).status_code, 302)


class LoginLimit(Clean):
    def basic(self, password, address="1.1.1.1", name="member"):
        token = base64.b64encode(f"{name}:{password}".encode()).decode()
        return self.client.get(
            "/api/blog_items/", HTTP_AUTHORIZATION=f"Basic {token}", HTTP_X_FORWARDED_FOR=f"9.9.9.9, {address}"
        ).status_code

    def test_limit(self):
        User.objects.create_user("member", password="correct horse")
        self.assertEqual(self.basic("correct horse"), 200)
        for _ in range(MAX_PER_ACCOUNT_AND_ADDRESS):
            self.assertEqual(self.basic("wrong"), 403)
        self.assertEqual(self.basic("correct horse"), 403)
        self.assertEqual(self.basic("correct horse", "2.2.2.2"), 200)

        page = self.client.post(
            "/admin/login/", {"username": "Member", "password": "correct horse"}, HTTP_X_FORWARDED_FOR="1.1.1.1"
        )
        self.assertEqual(page.status_code, 200)  # the form again, not logged in
        caches["logins"].clear()
        self.assertTrue(self.client.login(username="member", password="correct horse"))

    def test_one_address_cannot_try_many_accounts(self):
        User.objects.create_user("member", password="correct horse")
        for i in range(MAX_PER_ADDRESS):
            self.assertEqual(self.basic("wrong", "2001:db8::%x" % i, f"name{i}"), 403)
        with patch("django.contrib.auth.backends.ModelBackend.authenticate") as check:
            self.assertEqual(self.basic("wrong", "2001:db8::ffff", "another"), 403)
        check.assert_not_called()  # no password is computed any more
        self.assertEqual(self.basic("correct horse", "2001:db8:0:1::1"), 200)

    def test_changing_the_password_is_limited(self):
        self.client.force_login(User.objects.create_superuser("member", password="correct horse"))
        form = {"old_password": "wrong", "new_password1": "battery staple", "new_password2": "battery staple"}
        for _ in range(MAX_PER_ACCOUNT_AND_ADDRESS):
            self.assertEqual(self.client.post("/admin/password_change/", form).status_code, 200)
        form["old_password"] = "correct horse"
        self.assertEqual(self.client.post("/admin/password_change/", form).status_code, 403)
        caches["logins"].clear()
        self.assertEqual(self.client.post("/admin/password_change/", form).status_code, 302)
        self.client.logout()
        self.assertEqual(self.client.get("/admin/password_change/").status_code, 302)

    def test_addresses(self):
        addresses = {
            a: logins._address(RequestFactory().get("/", HTTP_X_FORWARDED_FOR=a))
            for a in ("1.2.3.4", "::ffff:1.2.3.4", "::ffff:9.8.7.6", "2001:db8::1", "2001:db8::2", "nonsense")
        }
        self.assertEqual(addresses["::ffff:1.2.3.4"], "1.2.3.4")
        self.assertEqual(addresses["2001:db8::1"], addresses["2001:db8::2"])
        self.assertEqual(len(set(addresses.values())), 4)

    def test_others_cannot_lock_somebody_out(self):
        User.objects.create_user("member", password="correct horse")
        self.assertEqual(self.basic("correct horse"), 200)
        with patch("django.contrib.auth.backends.ModelBackend.authenticate", return_value=None):
            for i in range(MAX_PER_ACCOUNT):
                self.basic("wrong", f"3.3.3.{i // 5}")
        self.assertEqual(self.basic("correct horse", "4.4.4.4"), 403)
        with patch("django.contrib.auth.backends.ModelBackend.authenticate", return_value=None):
            for i in range(MAX_PER_ADDRESS):
                self.basic("wrong", name=f"name{i}")  # somebody else in the same building
        self.assertEqual(self.basic("wrong", name="another"), 403)
        self.assertEqual(self.basic("correct horse"), 200)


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
        rules = ("FREQ=SECONDLY", "FREQ=MINUTELY", "FREQ=HOURLY", "FREQ=DAILY;BYSECOND=1,2,3", "FREQ=DAILY;BYHOUR=1;BYMINUTE=1,2", "FREQ=DAILY;INTERVAL=0")
        self.assertEqual(calendar_events.parse_upcoming_events(feed(*(f"RRULE:{r}\r\n" for r in rules))), [])
        self.assertLess(time.monotonic() - started, 1)

    def upcoming(self, now: str, *events: str) -> list[tuple[str, str]]:
        """Title and start in Sydney of what is listed at that time."""
        text = "".join(f"BEGIN:VEVENT\nUID:series\nSUMMARY:Workshop\n{event}\nEND:VEVENT\n" for event in events)
        ics = f"BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:x\n{text}END:VCALENDAR\n".replace("\n", "\r\n").encode()
        found = calendar_events.parse_upcoming_events(ics, now=datetime.fromisoformat(now).replace(tzinfo=SYDNEY))
        return [(e["title"], datetime.fromisoformat(e["start"]).astimezone(SYDNEY).strftime("%d %b %H:%M")) for e in found]

    def test_a_series_keeps_its_time_through_daylight_saving(self):
        # The clocks go forward on 4 October 2026 and back on 4 April 2027.
        for now, start in (("2026-09-30", "05 Oct 18:00"), ("2027-03-31", "05 Apr 18:00"), ("2026-10-05T18:30", "05 Oct 18:00"), ("2026-10-05T19:30", "12 Oct 18:00")):
            self.assertEqual(self.upcoming(now, MONDAYS), [("Workshop", start)])

    def test_a_series_ends(self):
        # 18:00 on 5 October is 07:00 UTC
        self.assertEqual(self.upcoming("2026-10-01", f"{MONDAYS};UNTIL=20261005T070000Z"), [("Workshop", "05 Oct 18:00")])
        self.assertEqual(self.upcoming("2026-10-06", f"{MONDAYS};UNTIL=20261005T070000Z"), [])
        self.assertEqual(self.upcoming("2026-10-06", f"{MONDAYS};COUNT=5"), [])

    def test_all_day_series(self):
        days = "DTSTART;VALUE=DATE:20260907\nDTEND;VALUE=DATE:20260908\nRRULE:FREQ=WEEKLY;UNTIL=20261012\nEXDATE;VALUE=DATE:20261005"
        self.assertEqual(self.upcoming("2026-10-01", days), [("Workshop", "12 Oct 00:00")])
        self.assertEqual(self.upcoming("2026-10-12T20:00", days), [("Workshop", "12 Oct 00:00")])
        self.assertEqual(self.upcoming("2026-10-13", days), [])

    def test_a_whole_day_without_an_end(self):
        for now, found in (("2026-10-05T15:00", 1), ("2026-10-06T00:30", 0)):
            self.assertEqual(len(self.upcoming(now, "DTSTART;VALUE=DATE:20261005")), found)

    def test_what_is_over_leaves_the_kept_list(self):
        event = {"title": "Workshop", "end": "2026-10-05T08:00:00Z"}
        fresh, stale = calendar_events._cache_keys()
        for key in (fresh, stale):
            cache.clear()
            cache.set(key, [event, {**event, "end": "2999-01-01T00:00:00Z"}])
            with patch.object(calendar_events, "_fetch_ics_bytes", side_effect=OSError):
                self.assertEqual([e["end"][:4] for e in calendar_events.get_upcoming_events()], ["2999"])

    def test_deleted_weeks_are_left_out(self):
        for deleted in (
            "EXDATE;TZID=Australia/Sydney:20261005T180000\nEXDATE;TZID=Australia/Sydney:20261012T180000",
            "EXDATE;TZID=Australia/Sydney:20261005T180000,20261012T180000",
            "EXDATE:20261005T070000Z,20261012T070000Z",
        ):
            self.assertEqual(self.upcoming("2026-10-01", f"{MONDAYS}\n{deleted}"), [("Workshop", "19 Oct 18:00")])

    def test_changed_weeks_replace_the_usual_one(self):
        week = "RECURRENCE-ID;TZID=Australia/Sydney:20261005T180000\nDTSTART;TZID=Australia/Sydney:20261006T170000"
        self.assertEqual(self.upcoming("2026-10-01", MONDAYS, week), [("Workshop", "06 Oct 17:00"), ("Workshop", "12 Oct 18:00")])
        self.assertEqual(self.upcoming("2026-10-01", MONDAYS, f"{week}\nSTATUS:CANCELLED"), [("Workshop", "12 Oct 18:00")])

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
