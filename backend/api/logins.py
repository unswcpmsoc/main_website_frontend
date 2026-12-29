"""A limit on wrong passwords, for every way to log in: the admin, /api/api-auth/ and HTTP Basic."""

import hashlib

from django.contrib.auth.backends import ModelBackend
from django.core.cache import caches
from django.core.exceptions import PermissionDenied

WINDOW_SECONDS = 15 * 60
# From one address, and from everywhere together (an address can be made up when there is no proxy in front)
MAX_FROM_ADDRESS = 10
MAX_IN_TOTAL = 100


def _address(request) -> str:
    if request is None:
        return ""
    # The last entry is the one that our own proxy wrote
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[-1].strip()
    return forwarded or request.META.get("REMOTE_ADDR", "")


def _key(*parts: str) -> str:
    return hashlib.sha256("\0".join(parts).encode("utf-8", "replace")).hexdigest()


class LimitedModelBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        name = username if username is not None else kwargs.get("username")
        if name is None or password is None:
            return None

        cache = caches["logins"]
        limits = {
            _key(name.casefold(), _address(request)): MAX_FROM_ADDRESS,
            _key(name.casefold()): MAX_IN_TOTAL,
        }
        if any(cache.get(key, 0) >= most for key, most in limits.items()):
            raise PermissionDenied("Too many wrong passwords, try again later")

        user = super().authenticate(request, username=name, password=password)
        if user is None:
            for key in limits:
                if not cache.add(key, 1, WINDOW_SECONDS):
                    try:
                        cache.incr(key)
                    except ValueError:  # ran out just now
                        cache.set(key, 1, WINDOW_SECONDS)
        else:
            cache.delete(next(iter(limits)))
        return user
