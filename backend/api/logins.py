"""A limit on wrong passwords, for every way to log in: the admin, /api/api-auth/ and HTTP Basic, and for the page
that changes a password."""

import ipaddress
from datetime import timedelta

from django.contrib import admin
from django.contrib.auth.backends import ModelBackend
from django.core.cache import caches
from django.core.exceptions import PermissionDenied
from django.utils import timezone
from django.utils.crypto import salted_hmac

from .models import KnownLogin

WINDOW_SECONDS = 15 * 60
# Wrong passwords for one account from one address, for one account from everywhere, and from one address for any
# account (every password costs the server time, also for names that don't exist)
MAX_PER_ACCOUNT_AND_ADDRESS = 10
MAX_PER_ACCOUNT = 100
MAX_PER_ADDRESS = 30
# Where somebody has logged in before, others cannot lock them out: only the first of the three limits counts there.
# Kept in the database, so that restarts and floods of wrong passwords don't erase it
REMEMBER_FOR = timedelta(days=30)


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
    ip = getattr(ip, "ipv4_mapped", None) or ip
    # One connection has a whole /64 of IPv6 addresses to itself
    return str(ipaddress.ip_network((ip, 64), strict=False)) if ip.version == 6 else str(ip)


def _key(*parts: str) -> str:
    return salted_hmac("logins", "\0".join(parts).encode("utf-8", "replace"), algorithm="sha256").hexdigest()


def _count_attempt(cache, key: str) -> None:
    if not cache.add(key, 1, WINDOW_SECONDS):
        try:
            cache.incr(key)
        except ValueError:  # ran out just now
            cache.set(key, 1, WINDOW_SECONDS)


def _is_known(key: str) -> bool:
    return KnownLogin.objects.filter(key=key, seen__gte=timezone.now() - REMEMBER_FOR).exists()


def _remember(key: str) -> None:
    now = timezone.now()
    if not KnownLogin.objects.filter(key=key, seen__gte=now - timedelta(days=1)).exists():
        KnownLogin.objects.filter(seen__lt=now - REMEMBER_FOR).delete()
        KnownLogin.objects.update_or_create(key=key, defaults={"seen": now})


def password_change(request):
    """The page of the admin. It asks for the old password, which nobody may guess at an unattended computer."""
    if request.method == "POST" and request.user.is_authenticated:
        cache, key = caches["logins"], _key("change", str(request.user.pk))
        if cache.get(key, 0) >= MAX_PER_ACCOUNT_AND_ADDRESS:
            raise PermissionDenied("Too many attempts, try again later")
        _count_attempt(cache, key)
    return admin.site.admin_view(admin.site.password_change, cacheable=True)(request)


class LimitedModelBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        name = username if username is not None else kwargs.get("username")
        if name is None or password is None or "\0" in name:  # Postgres has no such names
            return None

        cache = caches["logins"]
        name_key, address = name.casefold(), _address(request)
        account_and_address = _key("here", name_key, address)
        known = _key("known", name_key, address)
        limits = {
            account_and_address: MAX_PER_ACCOUNT_AND_ADDRESS,
            _key("address", address): MAX_PER_ADDRESS,
            _key("total", name_key): MAX_PER_ACCOUNT,
        }
        exceeded = [key for key, limit in limits.items() if cache.get(key, 0) >= limit]
        if exceeded and (account_and_address in exceeded or not _is_known(known)):
            raise PermissionDenied("Too many wrong passwords, try again later")

        user = super().authenticate(request, username=name, password=password)
        if user is None:
            for key in limits:
                _count_attempt(cache, key)
        else:
            cache.delete(account_and_address)
            _remember(known)
        return user
