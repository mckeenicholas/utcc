"""Results app utility functions and re-exports."""

from core.utils import FALSY_PARAM_VALUES, TRUTHY_PARAM_VALUES, is_falsy_param, is_truthy_param


def get_session_ids(query_params) -> list[str]:
    """Return every requested session id, including repeated and comma-separated values."""
    session_ids = []
    for value in query_params.getlist("session_id"):
        session_ids.extend(part.strip() for part in value.split(",") if part.strip())
    return session_ids


__all__ = [
    "FALSY_PARAM_VALUES",
    "TRUTHY_PARAM_VALUES",
    "get_session_ids",
    "is_falsy_param",
    "is_truthy_param",
]
