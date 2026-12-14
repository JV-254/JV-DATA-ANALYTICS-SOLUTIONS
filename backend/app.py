import os
from pathlib import Path
import click
from flask import Flask, request, session, jsonify, send_from_directory
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from config import Config
from models.entities import db, AdminUser
from routes.public_routes import public_bp
from routes.admin_routes import admin_bp


def create_app(config_class=Config):
    project_root = Path(__file__).resolve().parent.parent
    frontend_dir = str(project_root / "frontend")
    app = Flask(__name__, static_folder=frontend_dir, static_url_path="")
    app.config.from_object(config_class)

    db.init_app(app)

    limiter = Limiter(
        get_remote_address,
        app=app,
        default_limits=["200 per hour"],
        storage_uri="memory://",
    )

    app.register_blueprint(public_bp)
    app.register_blueprint(admin_bp)

    # Rate limit public write endpoints against spam
    limiter.limit("10 per hour")(app.view_functions["public_api.submit_review"])
    limiter.limit("15 per hour")(app.view_functions["public_api.submit_inquiry"])
    limiter.limit("15 per hour")(app.view_functions["public_api.submit_contact_message"])
    limiter.limit("10 per 15 minutes")(app.view_functions["admin_api.admin_login"])

    # CSRF protection for authenticated admin state-changing requests
    @app.before_request
    def verify_csrf():
        if request.path.startswith("/api/admin") and request.path != "/api/admin/login":
            if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
                expected = session.get("csrf_token")
                provided = request.headers.get("X-CSRF-Token")
                if not expected or expected != provided:
                    return jsonify({"error": "Invalid or missing CSRF token."}), 403

    # Security response headers
    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; "
            "font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com; "
            "img-src 'self' data: https:; "
            "connect-src 'self';"
        )
        return response

    @app.get("/")
    def serve_index():
        return send_from_directory(app.static_folder, "index.html")

    @app.get("/admin")
    def serve_admin():
        return send_from_directory(app.static_folder, "admin.html")

    @app.get("/favicon.ico")
    def favicon():
        return "", 204

    @app.cli.command("create-admin")
    @click.option("--username", prompt=True)
    @click.option("--email", prompt=True)
    @click.option("--password", prompt=True, hide_input=True, confirmation_prompt=True)
    def create_admin_command(username: str, email: str, password: str):
        """Create an initial administrator user securely."""
        if AdminUser.query.filter(
            (AdminUser.Username == username) | (AdminUser.Email == email)
        ).first():
            click.echo("Admin user with that username or email already exists.")
            return
        admin = AdminUser(Username=username.strip(), Email=email.strip())
        admin.set_password(password)
        db.session.add(admin)
        db.session.commit()
        click.echo(f"Admin user '{username}' created successfully.")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=os.getenv("FLASK_ENV") == "development", port=5000)