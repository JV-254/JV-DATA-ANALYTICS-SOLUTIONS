import re
import secrets
from functools import wraps
from flask import session, jsonify
import bleach

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PHONE_REGEX = re.compile(r"^\+?[0-9\s\-()]{7,25}$")

VALID_SERVICES = {
    "Excel Analytics",
    "SQL Analytics",
    "Power BI",
    "Python Analytics",
    "Statistical Analysis",
    "Data Analytics Consultancy",
    "Other",
}

VALID_CONTACT_METHODS = {"WhatsApp", "Email", "Phone Call"}


def sanitize_text(value: str, max_len: int = 2000) -> str:
    if value is None:
        return ""
    cleaned = bleach.clean(str(value), tags=[], attributes={}, strip=True).strip()
    return cleaned[:max_len]


def is_valid_email(email: str) -> bool:
    return bool(email and EMAIL_REGEX.match(email.strip()))


def is_valid_phone(phone: str) -> bool:
    return bool(phone and PHONE_REGEX.match(phone.strip()))


def generate_inquiry_reference() -> str:
    return f"JV-INQ-{secrets.token_hex(3).upper()}"


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("admin_id"):
            return jsonify({"error": "Authentication required."}), 401
        return fn(*args, **kwargs)

    return wrapper