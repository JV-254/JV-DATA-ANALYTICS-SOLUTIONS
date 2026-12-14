import io
import os
import sys
from PIL import Image
import pytest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from config import Config
from app import create_app
from models.entities import db, AdminUser


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SECRET_KEY = "test-secret-key"


@pytest.fixture
def client(tmp_path):
    TestConfig.UPLOAD_FOLDER = str(tmp_path / "projects")
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        admin = AdminUser(Username="admin_test", Email="admin@jvdataanalytics.co.ke")
        admin.set_password("StrongPass123!")
        db.session.add(admin)
        db.session.commit()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def login_admin(client):
    res = client.post(
        "/api/admin/login",
        json={"username": "admin_test", "password": "StrongPass123!"},
    )
    assert res.status_code == 200
    return res.get_json()["csrf_token"]


def test_review_moderation_and_average_rating(client):
    # Submit pending review
    res = client.post(
        "/api/reviews",
        json={
            "client_name": "Test Client",
            "rating": 5,
            "review_comment": "Clear sales dashboard and helpful SQL reporting.",
        },
    )
    assert res.status_code == 201

    # Not publicly visible before approval
    pub = client.get("/api/reviews").get_json()
    assert pub["summary"]["total_approved"] == 0

    csrf = login_admin(client)
    reviews = client.get("/api/admin/reviews").get_json()["reviews"]
    assert len(reviews) == 1
    rev_id = reviews[0]["review_id"]

    # Approve review
    mod = client.patch(
        f"/api/admin/reviews/{rev_id}",
        json={"approval_status": "Approved"},
        headers={"X-CSRF-Token": csrf},
    )
    assert mod.status_code == 200

    # Verify public average calculation
    pub_after = client.get("/api/reviews").get_json()
    assert pub_after["summary"]["total_approved"] == 1
    assert pub_after["summary"]["average_rating"] == 5.0


def test_consultation_inquiry_creation(client):
    res = client.post(
        "/api/inquiries",
        json={
            "full_name": "Jane Doe",
            "business_name": "Nairobi Retail Ltd",
            "email": "jane@example.com",
            "phone": "+254712345678",
            "service_required": "Power BI",
            "project_budget": "KES 30,000",
            "preferred_contact_method": "WhatsApp",
            "project_description": "Need an interactive sales and stock dashboard from POS exports.",
        },
    )
    assert res.status_code == 201
    data = res.get_json()
    assert data["reference_code"].startswith("JV-INQ-")


def test_admin_auth_and_csrf_guards(client):
    unauth = client.get("/api/admin/overview")
    assert unauth.status_code == 401

    csrf = login_admin(client)
    missing_csrf = client.post(
        "/api/admin/projects",
        json={
            "title": "Test Project",
            "problem": "Manual reporting bottleneck",
            "tools": "Python, SQL",
        },
    )
    assert missing_csrf.status_code == 403

    created = client.post(
        "/api/admin/projects",
        json={
            "title": "Test Project",
            "problem": "Manual reporting bottleneck",
            "tools": "Python, SQL",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert created.status_code == 201


def test_security_headers_and_xss_sanitization(client):
    res = client.post(
        "/api/reviews",
        json={
            "client_name": "Alice<script>alert(1)</script> Wanjiku",
            "rating": 4,
            "review_comment": "Great work <img src=x onerror=alert(1)> delivering actionable reporting.",
        },
    )
    assert res.status_code == 201, res.get_json()
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert "Content-Security-Policy" in res.headers

    csrf = login_admin(client)
    reviews = client.get("/api/admin/reviews").get_json()["reviews"]
    assert "<script>" not in reviews[0]["client_name"]
    assert "onerror" not in reviews[0]["review_comment"]

    # Approve and verify public payload is clean
    rev_id = reviews[0]["review_id"]
    client.patch(
        f"/api/admin/reviews/{rev_id}",
        json={"approval_status": "Approved"},
        headers={"X-CSRF-Token": csrf},
    )
    pub = client.get("/api/reviews").get_json()["reviews"]
    assert "<script>" not in pub[0]["client_name"]


def test_image_upload_validation(client):
    csrf = login_admin(client)

    # Disguised non-image file with .png extension should be rejected
    fake_png = (io.BytesIO(b"not a real png image"), "fake.png")
    bad_res = client.post(
        "/api/admin/projects/upload-image",
        data={"image": fake_png},
        headers={"X-CSRF-Token": csrf},
        content_type="multipart/form-data",
    )
    assert bad_res.status_code == 400

    # Real PNG image should succeed
    buf = io.BytesIO()
    Image.new("RGB", (64, 64), color="blue").save(buf, format="PNG")
    buf.seek(0)
    good_res = client.post(
        "/api/admin/projects/upload-image",
        data={"image": (buf, "dashboard.png")},
        headers={"X-CSRF-Token": csrf},
        content_type="multipart/form-data",
    )
    assert good_res.status_code == 201
    assert good_res.get_json()["image_path"].startswith("images/projects/")