from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


def utc_now():
    return datetime.now(timezone.utc)


class AdminUser(db.Model):
    __tablename__ = "AdminUsers"

    AdminID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    Username = db.Column(db.String(80), unique=True, nullable=False)
    Email = db.Column(db.String(150), unique=True, nullable=False)
    PasswordHash = db.Column(db.String(255), nullable=False)
    CreatedAt = db.Column(db.DateTime, default=utc_now, nullable=False)

    def set_password(self, raw_password: str) -> None:
        self.PasswordHash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.PasswordHash, raw_password)

    def to_dict(self) -> dict:
        return {
            "admin_id": self.AdminID,
            "username": self.Username,
            "email": self.Email,
            "created_at": self.CreatedAt.isoformat() if self.CreatedAt else None,
        }


class ClientReview(db.Model):
    __tablename__ = "ClientReviews"

    ReviewID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    ClientName = db.Column(db.String(100), nullable=False)
    Rating = db.Column(db.Integer, nullable=False)
    ReviewComment = db.Column(db.Text, nullable=False)
    ReviewDate = db.Column(db.DateTime, default=utc_now, nullable=False)
    ApprovalStatus = db.Column(
        db.Enum("Pending", "Approved", "Rejected", name="review_status_enum"),
        default="Pending",
        nullable=False,
    )

    def to_dict(self) -> dict:
        return {
            "review_id": self.ReviewID,
            "client_name": self.ClientName,
            "rating": self.Rating,
            "review_comment": self.ReviewComment,
            "review_date": self.ReviewDate.strftime("%Y-%m-%d") if self.ReviewDate else "",
            "approval_status": self.ApprovalStatus,
        }


class ClientInquiry(db.Model):
    __tablename__ = "ClientInquiries"

    InquiryID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    ReferenceCode = db.Column(db.String(24), unique=True, nullable=False)
    FullName = db.Column(db.String(120), nullable=False)
    BusinessName = db.Column(db.String(150), nullable=True)
    Email = db.Column(db.String(150), nullable=False)
    Phone = db.Column(db.String(30), nullable=False)
    ServiceRequired = db.Column(
        db.Enum(
            "Excel Analytics",
            "SQL Analytics",
            "Power BI",
            "Python Analytics",
            "Statistical Analysis",
            "Data Analytics Consultancy",
            "Other",
            name="service_required_enum",
        ),
        nullable=False,
    )
    ProjectBudget = db.Column(db.String(80), nullable=True)
    ProjectDescription = db.Column(db.Text, nullable=False)
    PreferredContactMethod = db.Column(
        db.Enum("WhatsApp", "Email", "Phone Call", name="contact_method_enum"),
        default="WhatsApp",
        nullable=False,
    )
    InquiryDate = db.Column(db.DateTime, default=utc_now, nullable=False)
    InquiryStatus = db.Column(
        db.Enum("Pending", "Contacted", "Completed", "Spam", name="inquiry_status_enum"),
        default="Pending",
        nullable=False,
    )

    def to_dict(self) -> dict:
        return {
            "inquiry_id": self.InquiryID,
            "reference_code": self.ReferenceCode,
            "full_name": self.FullName,
            "business_name": self.BusinessName or "",
            "email": self.Email,
            "phone": self.Phone,
            "service_required": self.ServiceRequired,
            "project_budget": self.ProjectBudget or "",
            "project_description": self.ProjectDescription,
            "preferred_contact_method": self.PreferredContactMethod,
            "inquiry_date": self.InquiryDate.strftime("%Y-%m-%d %H:%M") if self.InquiryDate else "",
            "inquiry_status": self.InquiryStatus,
        }


class Project(db.Model):
    __tablename__ = "Projects"

    ProjectID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    ProjectTitle = db.Column(db.String(150), nullable=False)
    ProjectType = db.Column(
        db.Enum("Demonstration Project", "Client Engagement", name="project_type_enum"),
        default="Demonstration Project",
        nullable=False,
    )
    ProjectDescription = db.Column(db.Text, nullable=False)
    BusinessProblem = db.Column(db.Text, nullable=False)
    ToolsUsed = db.Column(db.String(255), nullable=False)
    AnalyticalApproach = db.Column(db.Text, nullable=True)
    KeyFindings = db.Column(db.Text, nullable=False)
    ImagePath = db.Column(db.String(255), nullable=True)
    GitHubURL = db.Column(db.String(255), nullable=True)
    CreatedAt = db.Column(db.DateTime, default=utc_now, nullable=False)

    def to_dict(self) -> dict:
        return {
            "project_id": self.ProjectID,
            "title": self.ProjectTitle,
            "type": self.ProjectType,
            "description": self.ProjectDescription,
            "problem": self.BusinessProblem,
            "tools": self.ToolsUsed,
            "approach": self.AnalyticalApproach or "",
            "key_findings": self.KeyFindings,
            "image_path": self.ImagePath or "",
            "repoUrl": self.GitHubURL or "https://jv-254.github.io/Portfolio/",
            "created_at": self.CreatedAt.strftime("%Y-%m-%d") if self.CreatedAt else "",
        }


class ContactMessage(db.Model):
    __tablename__ = "ContactMessages"

    MessageID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    FullName = db.Column(db.String(120), nullable=False)
    Email = db.Column(db.String(150), nullable=False)
    Subject = db.Column(db.String(180), nullable=False)
    Message = db.Column(db.Text, nullable=False)
    SubmissionDate = db.Column(db.DateTime, default=utc_now, nullable=False)
    MessageStatus = db.Column(
        db.Enum("Unread", "Read", "Archived", name="message_status_enum"),
        default="Unread",
        nullable=False,
    )

    def to_dict(self) -> dict:
        return {
            "message_id": self.MessageID,
            "full_name": self.FullName,
            "email": self.Email,
            "subject": self.Subject,
            "message": self.Message,
            "submission_date": (
                self.SubmissionDate.strftime("%Y-%m-%d %H:%M") if self.SubmissionDate else ""
            ),
            "message_status": self.MessageStatus,
        }