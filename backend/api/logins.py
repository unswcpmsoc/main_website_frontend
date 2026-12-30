"""A limit on wrong passwords, for every way to log in: the admin, /api/api-auth/ and HTTP Basic, and for the page
that changes a password."""

import hashlib
import ipaddress

from django.contrib import admin
from django.contrib.auth.backends import ModelBackend
from django.core.cache import caches
from django.core.exceptions import PermissionDenied

WINDOW_SECONDS = 15 * 60
# Wrong passwords for one account from one address, for one account from everywhere, and from one address for any
# account (every password costs the server time, also for names that don't exist)
MAX_FROM_ADDRESS = 10
MAX_IN_TOTAL = 100
MAX_ANY_ACCOUNT = 30
# Where somebody has logged in before, others cannot lock them out with wrong passwords from elsewhere
KNOWN_SECONDS = 30 * 24 * 60 * 60


def _address(request) -> str:
    if request is None:
        return ""
    # The last entry is the one that our own proxy wrote
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[-1].strip()
    address = forwarded or request.META.get("REMOTE_ADDR", "")
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    # One connection has a whole /64 of IPv6 addresses to itself
    return str(ipaddress.ip_network((ip, 64), strict=False)) if ip.version == 6 else str(ip)


def _key(*parts: str) -> str:
    return hashlib.sha256("\0".join(parts).encode("utf-8", "replace")).hexdigest()


def _count(cache, key: str) -> None:
    if not cache.add(key, 1, WINDOW_SECONDS):
        try:
            cache.incr(key)
        except ValueError:  # ran out just now
            cache.set(key, 1, WINDOW_SECONDS)


def password_change(request):
    """The page of the admin. It asks for the old password, which nobody may guess at an unattended computer."""
    if request.method == "POST" and request.user.is_authenticated:
        cache, key = caches["logins"], _key("change", str(request.user.pk))
        if cache.get(key, 0) >= MAX_FROM_ADDRESS:
            raise PermissionDenied("Too many attempts, try again later")
        _count(cache, key)
    return admin.site.admin_view(admin.site.password_change, cacheable=True)(request)


class LimitedModelBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        name = username if username is not None else kwargs.get("username")
        if name is None or password is None or "\0" in name:  # Postgres has no such names
            return None

        cache = caches["logins"]
        name_key, address = name.casefold(), _address(request)
        here = _key("here", name_key, address)
        known = _key("known", name_key, address)
        limits = {here: MAX_FROM_ADDRESS, _key("address", address): MAX_ANY_ACCOUNT}
        if not cache.get(known):
            limits[_key("total", name_key)] = MAX_IN_TOTAL
        if any(cache.get(key, 0) >= most for key, most in limits.items()):
            raise PermissionDenied("Too many wrong passwords, try again later")

        user = super().authenticate(request, username=name, password=password)
        if user is None:
            for key in limits:
                _count(cache, key)
        else:
            cache.delete(here)
            cache.set(known, True, KNOWN_SECONDS)
        return user
