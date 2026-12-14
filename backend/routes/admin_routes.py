import os
from pathlib import Path
import secrets
from flask import Blueprint, request, jsonify, session, current_app
from PIL import Image, UnidentifiedImageError
from sqlalchemy import func
from werkzeug.utils import secure_filename
from models.entities import db, AdminUser, ClientReview, ClientInquiry, Project, ContactMessage
from services.validation import sanitize_text, admin_required

admin_bp = Blueprint("admin_api", __name__, url_prefix="/api/admin")


def _is_valid_image(file_storage) -> bool:
    if not file_storage or not file_storage.filename or "." not in file_storage.filename:
        return False
    ext = file_storage.filename.rsplit(".", 1)[1].lower()
    if ext not in current_app.config["ALLOWED_EXTENSIONS"]:
        return False
    try:
        file_storage.stream.seek(0)
        with Image.open(file_storage.stream) as img:
            img.verify()
        file_storage.stream.seek(0)
        return True
    except (UnidentifiedImageError, OSError):
        file_storage.stream.seek(0)
        return False


@admin_bp.post("/login")
def admin_login():
    data = request.get_json(silent=True) or {}
    username = sanitize_text(data.get("username"), 80)
    password = str(data.get("password") or "")

    user = AdminUser.query.filter(
        (AdminUser.Username == username) | (AdminUser.Email == username)
    ).first()

    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid username or password."}), 401

    session.clear()
    session.permanent = True
    session["admin_id"] = user.AdminID
    session["admin_username"] = user.Username
    session["csrf_token"] = secrets.token_urlsafe(32)

    return jsonify(
        {
            "message": "Login successful.",
            "admin": user.to_dict(),
            "csrf_token": session["csrf_token"],
        }
    )


@admin_bp.post("/logout")
@admin_required
def admin_logout():
    session.clear()
    return jsonify({"message": "Logged out successfully."})


@admin_bp.get("/session")
def admin_session():
    if not session.get("admin_id"):
        return jsonify({"authenticated": False}), 401
    return jsonify(
        {
            "authenticated": True,
            "username": session.get("admin_username"),
            "csrf_token": session.get("csrf_token"),
        }
    )


@admin_bp.get("/overview")
@admin_required
def dashboard_overview():
    total_inquiries = ClientInquiry.query.count()
    pending_inquiries = ClientInquiry.query.filter_by(InquiryStatus="Pending").count()
    total_approved_reviews = ClientReview.query.filter_by(ApprovalStatus="Approved").count()
    pending_reviews = ClientReview.query.filter_by(ApprovalStatus="Pending").count()
    avg_rating = (
        db.session.query(func.avg(ClientReview.Rating))
        .filter(ClientReview.ApprovalStatus == "Approved")
        .scalar()
    )
    total_projects = Project.query.count()

    # Analytics series for dashboard charts
    service_rows = (
        db.session.query(ClientInquiry.ServiceRequired, func.count(ClientInquiry.InquiryID))
        .group_by(ClientInquiry.ServiceRequired)
        .all()
    )
    status_rows = (
        db.session.query(ClientInquiry.InquiryStatus, func.count(ClientInquiry.InquiryID))
        .group_by(ClientInquiry.InquiryStatus)
        .all()
    )
    rating_rows = (
        db.session.query(ClientReview.Rating, func.count(ClientReview.ReviewID))
        .filter(ClientReview.ApprovalStatus == "Approved")
        .group_by(ClientReview.Rating)
        .all()
    )
    monthly_rows = (
        db.session.query(
            func.date_format(ClientInquiry.InquiryDate, "%Y-%m"),
            func.count(ClientInquiry.InquiryID),
        )
        .group_by(func.date_format(ClientInquiry.InquiryDate, "%Y-%m"))
        .order_by(func.date_format(ClientInquiry.InquiryDate, "%Y-%m"))
        .limit(12)
        .all()
    )

    return jsonify(
        {
            "kpis": {
                "total_inquiries": total_inquiries,
                "pending_inquiries": pending_inquiries,
                "total_approved_reviews": total_approved_reviews,
                "pending_reviews": pending_reviews,
                "average_rating": round(float(avg_rating), 1) if avg_rating else 0.0,
                "total_projects": total_projects,
            },
            "charts": {
                "service_demand": {srv: cnt for srv, cnt in service_rows},
                "inquiry_status": {st: cnt for st, cnt in status_rows},
                "rating_distribution": {str(rt): cnt for rt, cnt in rating_rows},
                "monthly_inquiries": {m: cnt for m, cnt in monthly_rows if m},
            },
        }
    )


# --- Review Moderation ---
@admin_bp.get("/reviews")
@admin_required
def list_all_reviews():
    status = request.args.get("status", "").strip()
    rating = request.args.get("rating", "").strip()
    search = request.args.get("q", "").strip()

    query = ClientReview.query
    if status in {"Pending", "Approved", "Rejected"}:
        query = query.filter_by(ApprovalStatus=status)
    if rating.isdigit() and 1 <= int(rating) <= 5:
        query = query.filter_by(Rating=int(rating))
    if search:
        like_term = f"%{search}%"
        query = query.filter(
            (ClientReview.ClientName.ilike(like_term))
            | (ClientReview.ReviewComment.ilike(like_term))
        )

    reviews = query.order_by(ClientReview.ReviewDate.desc()).all()
    return jsonify({"reviews": [r.to_dict() for r in reviews]})


@admin_bp.patch("/reviews/<int:review_id>")
@admin_required
def moderate_review(review_id: int):
    review = db.session.get(ClientReview, review_id)
    if not review:
        return jsonify({"error": "Review not found."}), 404

    data = request.get_json(silent=True) or {}
    new_status = data.get("approval_status")
    if new_status not in {"Pending", "Approved", "Rejected"}:
        return jsonify({"error": "Invalid approval status."}), 400

    review.ApprovalStatus = new_status
    db.session.commit()
    return jsonify({"message": f"Review marked as {new_status}.", "review": review.to_dict()})


@admin_bp.delete("/reviews/<int:review_id>")
@admin_required
def delete_review(review_id: int):
    review = db.session.get(ClientReview, review_id)
    if not review:
        return jsonify({"error": "Review not found."}), 404

    db.session.delete(review)
    db.session.commit()
    return jsonify({"message": "Review deleted."})


# --- Inquiry Management ---
@admin_bp.get("/inquiries")
@admin_required
def list_inquiries():
    status = request.args.get("status", "").strip()
    query = ClientInquiry.query
    if status in {"Pending", "Contacted", "Completed", "Spam"}:
        query = query.filter_by(InquiryStatus=status)
    inquiries = query.order_by(ClientInquiry.InquiryDate.desc()).all()
    return jsonify({"inquiries": [i.to_dict() for i in inquiries]})


@admin_bp.patch("/inquiries/<int:inquiry_id>")
@admin_required
def update_inquiry_status(inquiry_id: int):
    inquiry = db.session.get(ClientInquiry, inquiry_id)
    if not inquiry:
        return jsonify({"error": "Inquiry not found."}), 404

    data = request.get_json(silent=True) or {}
    new_status = data.get("inquiry_status")
    if new_status not in {"Pending", "Contacted", "Completed", "Spam"}:
        return jsonify({"error": "Invalid inquiry status."}), 400

    inquiry.InquiryStatus = new_status
    db.session.commit()
    return jsonify({"message": f"Inquiry updated to {new_status}.", "inquiry": inquiry.to_dict()})


@admin_bp.delete("/inquiries/<int:inquiry_id>")
@admin_required
def delete_inquiry(inquiry_id: int):
    inquiry = db.session.get(ClientInquiry, inquiry_id)
    if not inquiry:
        return jsonify({"error": "Inquiry not found."}), 404

    db.session.delete(inquiry)
    db.session.commit()
    return jsonify({"message": "Inquiry deleted."})


# --- Portfolio Management ---
@admin_bp.post("/projects")
@admin_required
def create_project():
    data = request.get_json(silent=True) or {}
    title = sanitize_text(data.get("title"), 150)
    proj_type = data.get("type") or "Demonstration Project"
    if proj_type not in {"Demonstration Project", "Client Engagement"}:
        proj_type = "Demonstration Project"

    description = sanitize_text(data.get("description"), 2000)
    problem = sanitize_text(data.get("problem"), 2000)
    tools = sanitize_text(data.get("tools"), 255)
    approach = sanitize_text(data.get("approach"), 2000)
    findings = sanitize_text(data.get("key_findings"), 2000)
    github_url = sanitize_text(data.get("repoUrl"), 255)
    image_path = sanitize_text(data.get("image_path"), 255)

    if not title or not problem or not tools:
        return jsonify({"error": "Title, business problem, and tools used are required."}), 400

    project = Project(
        ProjectTitle=title,
        ProjectType=proj_type,
        ProjectDescription=description or problem,
        BusinessProblem=problem,
        ToolsUsed=tools,
        AnalyticalApproach=approach or None,
        KeyFindings=findings or "Demonstration workflow completed.",
        ImagePath=image_path or None,
        GitHubURL=github_url or None,
    )
    db.session.add(project)
    db.session.commit()
    return jsonify({"message": "Project added.", "project": project.to_dict()}), 201


@admin_bp.put("/projects/<int:project_id>")
@admin_required
def update_project(project_id: int):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({"error": "Project not found."}), 404

    data = request.get_json(silent=True) or {}
    if "title" in data:
        project.ProjectTitle = sanitize_text(data["title"], 150)
    if "type" in data and data["type"] in {"Demonstration Project", "Client Engagement"}:
        project.ProjectType = data["type"]
    if "description" in data:
        project.ProjectDescription = sanitize_text(data["description"], 2000)
    if "problem" in data:
        project.BusinessProblem = sanitize_text(data["problem"], 2000)
    if "tools" in data:
        project.ToolsUsed = sanitize_text(data["tools"], 255)
    if "approach" in data:
        project.AnalyticalApproach = sanitize_text(data["approach"], 2000)
    if "key_findings" in data:
        project.KeyFindings = sanitize_text(data["key_findings"], 2000)
    if "repoUrl" in data:
        project.GitHubURL = sanitize_text(data["repoUrl"], 255)
    if "image_path" in data:
        project.ImagePath = sanitize_text(data["image_path"], 255)

    db.session.commit()
    return jsonify({"message": "Project updated.", "project": project.to_dict()})


@admin_bp.delete("/projects/<int:project_id>")
@admin_required
def delete_project(project_id: int):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({"error": "Project not found."}), 404

    db.session.delete(project)
    db.session.commit()
    return jsonify({"message": "Project deleted."})


@admin_bp.post("/projects/upload-image")
@admin_required
def upload_project_image():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided."}), 400

    file = request.files["image"]
    if not file or not file.filename:
        return jsonify({"error": "Empty filename."}), 400

    if not _is_valid_image(file):
        return jsonify({"error": "Only valid PNG, JPG, JPEG, and WEBP image files are allowed."}), 400

    safe_name = f"{secrets.token_hex(8)}_{secure_filename(file.filename)}"
    upload_dir = Path(current_app.config["UPLOAD_FOLDER"]).resolve()
    os.makedirs(upload_dir, exist_ok=True)
    save_path = (upload_dir / safe_name).resolve()

    if upload_dir not in save_path.parents:
        return jsonify({"error": "Invalid upload destination."}), 400

    file.save(str(save_path))
    return jsonify({"image_path": f"images/projects/{safe_name}"}), 201


# --- Contact Messages ---
@admin_bp.get("/messages")
@admin_required
def list_contact_messages():
    messages = ContactMessage.query.order_by(ContactMessage.SubmissionDate.desc()).all()
    return jsonify({"messages": [m.to_dict() for m in messages]})


@admin_bp.delete("/messages/<int:message_id>")
@admin_required
def delete_contact_message(message_id: int):
    msg = db.session.get(ContactMessage, message_id)
    if not msg:
        return jsonify({"error": "Message not found."}), 404

    db.session.delete(msg)
    db.session.commit()
    return jsonify({"message": "Message deleted."})