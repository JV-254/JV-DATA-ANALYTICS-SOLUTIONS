from datetime import datetime, timedelta, timezone
from flask import Blueprint, request, jsonify
from sqlalchemy import func
from models.entities import db, ClientReview, ClientInquiry, Project, ContactMessage
from services.validation import (
    sanitize_text,
    is_valid_email,
    is_valid_phone,
    generate_inquiry_reference,
    VALID_SERVICES,
    VALID_CONTACT_METHODS,
)

public_bp = Blueprint("public_api", __name__, url_prefix="/api")


@public_bp.get("/reviews")
def get_public_reviews():
    # Public endpoint strictly returns Approved reviews
    approved = (
        ClientReview.query.filter_by(ApprovalStatus="Approved")
        .order_by(ClientReview.ReviewDate.desc())
        .all()
    )
    total = len(approved)
    avg_rating = round(sum(r.Rating for r in approved) / total, 1) if total else 0.0
    distribution = {
        str(star): sum(1 for r in approved if r.Rating == star) for star in range(5, 0, -1)
    }

    return jsonify(
        {
            "reviews": [r.to_dict() for r in approved],
            "summary": {
                "total_approved": total,
                "average_rating": avg_rating,
                "distribution": distribution,
            },
        }
    )


@public_bp.post("/reviews")
def submit_review():
    data = request.get_json(silent=True) or {}
    client_name = sanitize_text(data.get("client_name"), 100)
    comment = sanitize_text(data.get("review_comment"), 600)

    try:
        rating = int(data.get("rating", 0))
    except (TypeError, ValueError):
        rating = 0

    if len(client_name) < 2:
        return jsonify({"error": "Client name must be at least 2 characters."}), 400
    if rating < 1 or rating > 5:
        return jsonify({"error": "Star rating must be between 1 and 5."}), 400
    if len(comment) < 15 or len(comment) > 600:
        return jsonify({"error": "Review comment must be between 15 and 600 characters."}), 400

    # Duplicate submission guard (same name + exact comment within 24 hours)
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    duplicate = ClientReview.query.filter(
        func.lower(ClientReview.ClientName) == client_name.lower(),
        ClientReview.ReviewComment == comment,
        ClientReview.ReviewDate >= cutoff,
    ).first()
    if duplicate:
        return jsonify({"error": "Duplicate review submission detected."}), 409

    review = ClientReview(
        ClientName=client_name,
        Rating=rating,
        ReviewComment=comment,
        ApprovalStatus="Pending",
    )
    db.session.add(review)
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Thank you for reviewing JV Data Analytics Solutions. Your feedback has been submitted and will be published after approval.",
                "review_id": review.ReviewID,
            }
        ),
        201,
    )


@public_bp.post("/inquiries")
def submit_inquiry():
    data = request.get_json(silent=True) or {}
    full_name = sanitize_text(data.get("full_name"), 120)
    business_name = sanitize_text(data.get("business_name"), 150)
    email = sanitize_text(data.get("email"), 150)
    phone = sanitize_text(data.get("phone"), 30)
    service = sanitize_text(data.get("service_required"), 60)
    budget = sanitize_text(data.get("project_budget"), 80)
    description = sanitize_text(data.get("project_description"), 3000)
    contact_method = sanitize_text(data.get("preferred_contact_method") or "WhatsApp", 30)

    if len(full_name) < 2:
        return jsonify({"error": "Full name is required."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "A valid email address is required."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "A valid phone number is required."}), 400
    if service not in VALID_SERVICES:
        return jsonify({"error": "Please select a valid service."}), 400
    if len(description) < 15:
        return jsonify({"error": "Project description must be at least 15 characters."}), 400
    if contact_method not in VALID_CONTACT_METHODS:
        contact_method = "WhatsApp"

    ref_code = generate_inquiry_reference()
    while ClientInquiry.query.filter_by(ReferenceCode=ref_code).first():
        ref_code = generate_inquiry_reference()

    inquiry = ClientInquiry(
        ReferenceCode=ref_code,
        FullName=full_name,
        BusinessName=business_name or None,
        Email=email,
        Phone=phone,
        ServiceRequired=service,
        ProjectBudget=budget or None,
        ProjectDescription=description,
        PreferredContactMethod=contact_method,
        InquiryStatus="Pending",
    )
    db.session.add(inquiry)
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Consultation inquiry submitted successfully.",
                "reference_code": inquiry.ReferenceCode,
                "inquiry_id": inquiry.InquiryID,
            }
        ),
        201,
    )


@public_bp.get("/projects")
def get_projects():
    projects = Project.query.order_by(Project.CreatedAt.desc()).all()
    return jsonify({"projects": [p.to_dict() for p in projects]})


@public_bp.post("/contact")
def submit_contact_message():
    data = request.get_json(silent=True) or {}
    full_name = sanitize_text(data.get("full_name"), 120)
    email = sanitize_text(data.get("email"), 150)
    subject = sanitize_text(data.get("subject"), 180)
    message = sanitize_text(data.get("message"), 3000)

    if len(full_name) < 2:
        return jsonify({"error": "Full name is required."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "A valid email address is required."}), 400
    if len(subject) < 3:
        return jsonify({"error": "Subject is required."}), 400
    if len(message) < 10:
        return jsonify({"error": "Message must be at least 10 characters."}), 400

    entry = ContactMessage(
        FullName=full_name,
        Email=email,
        Subject=subject,
        Message=message,
        MessageStatus="Unread",
    )
    db.session.add(entry)
    db.session.commit()

    return jsonify({"message": "Message sent successfully.", "message_id": entry.MessageID}), 201