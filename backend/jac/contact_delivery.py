"""Contact delivery through a server-configured SMTP provider using implicit TLS."""
import os
import re
import smtplib
import ssl
from email.message import EmailMessage
from darkx_support import Budget, setting

categories = {"Internship opportunity", "Project collaboration", "Technical discussion", "General inquiry"}
budget = Budget(setting("CONTACT_REQUESTS_PER_MINUTE", 12, 1, 120), setting("CONTACT_CONCURRENCY", 2, 1, 8))

email_address = re.compile(r"[a-zA-Z0-9._%+'-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+")

def enabled():
    if os.getenv("CONTACT_ENABLED") != "1":
        return False
    if not all(os.getenv("CONTACT_" + key) for key in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "FROM", "TO")):
        return False
    if not all(email_address.fullmatch(os.environ["CONTACT_" + key]) for key in ("FROM", "TO")):
        return False
    host = os.environ["CONTACT_SMTP_HOST"]
    if not re.fullmatch(r"[a-zA-Z0-9.:_-]{1,253}", host):
        return False
    try:
        return 1 <= int(os.getenv("CONTACT_SMTP_PORT", "465")) <= 65535 and 1 <= int(os.getenv("CONTACT_TIMEOUT_SECONDS", "8")) <= 15
    except ValueError:
        return False

def send(name, email, category, subject, message, website):
    with budget.lease() as allowed:
        if not allowed:
            return {"status": "rate_limited"}
        fields = [(name, 80), (email, 254), (subject, 160), (message, 3000)]
        if website or category not in categories or any(not value.strip() or len(value) > limit for value, limit in fields):
            return {"status": "invalid"}
        if any(ord(char) < 32 or ord(char) == 127 for char in name + subject + email) or not email_address.fullmatch(email):
            return {"status": "invalid"}
        if not enabled():
            return {"status": "unavailable"}
        try:
            letter = EmailMessage()
            letter["From"] = os.environ["CONTACT_FROM"]
            letter["To"] = os.environ["CONTACT_TO"]
            letter["Reply-To"] = email
            letter["Subject"] = f"[Eng.Dark] {subject}"
            letter.set_content(f"{name}\n{category}\n\n{message}")
            with smtplib.SMTP_SSL(os.environ["CONTACT_SMTP_HOST"], port=setting("CONTACT_SMTP_PORT", 465, 1, 65535), timeout=setting("CONTACT_TIMEOUT_SECONDS", 8, 1, 15), context=ssl.create_default_context()) as smtp:
                smtp.login(os.environ["CONTACT_SMTP_USER"], os.environ["CONTACT_SMTP_PASSWORD"])
                refused = smtp.send_message(letter)
            return {"status": "failed" if refused else "accepted"}
        except (OSError, ValueError, smtplib.SMTPException):
            return {"status": "failed"}
