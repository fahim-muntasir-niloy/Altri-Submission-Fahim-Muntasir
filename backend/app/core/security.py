"""Sign-in tokens: "<user_id>.<hmac-sha256>" signed with SECRET_KEY.

A request can't claim another user without signing in as them. No expiry or revocation:
acceptable for a seeded demo where sign-in is a user switcher (brief 2.1).
"""

import hashlib
import hmac

from app.core.config import get_settings


def _signature(user_id: str) -> str:
    key = get_settings().secret_key.get_secret_value().encode()
    return hmac.new(key, user_id.encode(), hashlib.sha256).hexdigest()


def issue_token(user_id: str) -> str:
    return f"{user_id}.{_signature(user_id)}"


def user_id_from_token(token: str) -> str | None:
    user_id, _, signature = token.rpartition(".")
    if not user_id or not hmac.compare_digest(signature, _signature(user_id)):
        return None
    return user_id
