(() => {
  "use strict";

  const API = "/api/admin";
  let csrfToken = "";
  const charts = {};

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = String(str ?? "");
    return div.innerHTML;
  }

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    if (options.method && options.method !== "GET" && csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
    if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(url, Object.assign({}, options, { headers }));
    if (res.status === 401) {
      showLoginView();
      throw new Error("Session expired. Please log in again.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showLoginView() {
    document.getElementById("loginSection").style.display = "grid";
    document.getElementById("dashboardSection").style.display = "none";
    document.getElementById("adminHeaderActions").style.display = "none";
  }

  function showDashboardView(username) {
    document.getElementById("loginSection").style.display = "none";
    document.getElementById("dashboardSection").style.display = "block";
    document.getElementById("adminHeaderActions").style.display = "flex";
    document.getElementById("adminIdentity").textContent = `Signed in as ${username}`;
  }

  function renderOrUpdateChart(canvasId, type, labels, values, labelText) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === "undefined") return;
    if (charts[canvasId]) {
      charts[canvasId].destroy();
    }
    charts[canvasId] = new Chart(canvas.getContext("2d"), {
      type,
      data: {
        labels: labels.length ? labels : ["No Data"],
        datasets: [
          {
            label: labelText,
            data: values.length ? values : [0],
            backgroundColor: [
              "#0b1d3a",
              "#1d6fe8",
              "#3b82f6",
              "#60a5fa",
              "#93c5fd",
              "#15803d",
              "#f59e0b"
            ],
            borderWidth: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: type === "doughnut" } },
        scales:
          type === "doughnut"
            ? {}
            : { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  }

  async function loadOverview() {
    const data = await apiFetch(`${API}/overview`);
    const k = data.kpis || {};
    document.getElementById("kpiTotalInquiries").textContent = k.total_inquiries ?? 0;
    document.getElementById("kpiPendingInquiries").textContent = k.pending_inquiries ?? 0;
    document.getElementById("kpiApprovedReviews").textContent = k.total_approved_reviews ?? 0;
    document.getElementById("kpiPendingReviews").textContent = k.pending_reviews ?? 0;
    document.getElementById("kpiAvgRating").textContent = `${k.average_rating ?? 0.0}/5`;
    document.getElementById("kpiTotalProjects").textContent = k.total_projects ?? 0;

    const c = data.charts || {};
    const monthly = c.monthly_inquiries || {};
    renderOrUpdateChart(
      "chartMonthlyInquiries",
      "line",
      Object.keys(monthly),
      Object.values(monthly),
      "Inquiries"
    );

    const demand = c.service_demand || {};
    renderOrUpdateChart(
      "chartServiceDemand",
      "bar",
      Object.keys(demand),
      Object.values(demand),
      "Inquiries by Service"
    );

    const ratings = c.rating_distribution || {};
    renderOrUpdateChart(
      "chartRatingDist",
      "bar",
      ["5★", "4★", "3★", "2★", "1★"],
      [5, 4, 3, 2, 1].map((n) => ratings[String(n)] || 0),
      "Approved Reviews"
    );

    const status = c.inquiry_status || {};
    renderOrUpdateChart(
      "chartInquiryStatus",
      "doughnut",
      Object.keys(status),
      Object.values(status),
      "Inquiry Status"
    );
  }

  async function loadReviews() {
    const q = encodeURIComponent(document.getElementById("reviewSearchInput").value.trim());
    const status = encodeURIComponent(document.getElementById("reviewStatusFilter").value);
    const rating = encodeURIComponent(document.getElementById("reviewRatingFilter").value);
    const data = await apiFetch(`${API}/reviews?q=${q}&status=${status}&rating=${rating}`);
    const tbody = document.getElementById("adminReviewsBody");
    tbody.innerHTML = "";

    (data.reviews || []).forEach((r) => {
      const tr = document.createElement("tr");
      const pillClass = r.approval_status === "Approved" ? "status-approved" : r.approval_status === "Rejected" ? "status-rejected" : "";
      tr.innerHTML = `
        <td><strong>${escapeHtml(r.client_name)}</strong></td>
        <td>${escapeHtml(r.rating)}/5 ★</td>
        <td>${escapeHtml(r.review_comment)}</td>
        <td>${escapeHtml(r.review_date)}</td>
        <td><span class="status-pill ${pillClass}">${escapeHtml(r.approval_status)}</span></td>
        <td>
          <div class="card-actions">
            <button type="button" class="btn btn-primary btn-xs rev-act" data-id="${r.review_id}" data-status="Approved">Approve</button>
            <button type="button" class="btn btn-secondary btn-xs rev-act" data-id="${r.review_id}" data-status="Rejected">Reject</button>
            <button type="button" class="btn btn-danger btn-xs rev-del" data-id="${r.review_id}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  async function loadInquiries() {
    const status = encodeURIComponent(document.getElementById("inquiryStatusFilter").value);
    const data = await apiFetch(`${API}/inquiries?status=${status}`);
    const tbody = document.getElementById("adminInquiriesBody");
    tbody.innerHTML = "";

    (data.inquiries || []).forEach((inq) => {
      const tr = document.createElement("tr");
      const pillClass = inq.inquiry_status === "Completed" ? "status-completed" : inq.inquiry_status === "Spam" ? "status-spam" : "";
      tr.innerHTML = `
        <td><code>${escapeHtml(inq.reference_code)}</code></td>
        <td><strong>${escapeHtml(inq.full_name)}</strong><br><small>${escapeHtml(inq.business_name)}</small></td>
        <td>${escapeHtml(inq.email)}<br><small>${escapeHtml(inq.phone)} (${escapeHtml(inq.preferred_contact_method)})</small></td>
        <td>${escapeHtml(inq.service_required)}<br><small>${escapeHtml(inq.project_budget || "No budget")}</small></td>
        <td>${escapeHtml(inq.project_description)}</td>
        <td><span class="status-pill ${pillClass}">${escapeHtml(inq.inquiry_status)}</span></td>
        <td>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary btn-xs inq-act" data-id="${inq.inquiry_id}" data-status="Contacted">Contacted</button>
            <button type="button" class="btn btn-primary btn-xs inq-act" data-id="${inq.inquiry_id}" data-status="Completed">Completed</button>
            <button type="button" class="btn btn-secondary btn-xs inq-act" data-id="${inq.inquiry_id}" data-status="Spam">Spam</button>
            <button type="button" class="btn btn-danger btn-xs inq-del" data-id="${inq.inquiry_id}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  let cachedProjects = [];

  async function loadProjects() {
    const data = await apiFetch("/api/projects");
    cachedProjects = data.projects || [];
    const tbody = document.getElementById("adminProjectsBody");
    tbody.innerHTML = "";

    cachedProjects.forEach((p) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${escapeHtml(p.title)}</strong></td>
        <td>${escapeHtml(p.type)}</td>
        <td>${escapeHtml(p.tools)}</td>
        <td>${escapeHtml(p.problem)}</td>
        <td>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary btn-xs proj-edit" data-id="${p.project_id}">Edit</button>
            <button type="button" class="btn btn-danger btn-xs proj-del" data-id="${p.project_id}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  async function loadMessages() {
    const data = await apiFetch(`${API}/messages`);
    const tbody = document.getElementById("adminMessagesBody");
    tbody.innerHTML = "";
    (data.messages || []).forEach((m) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${escapeHtml(m.full_name)}</strong><br><small>${escapeHtml(m.email)}</small></td>
        <td>${escapeHtml(m.subject)}</td>
        <td>${escapeHtml(m.message)}</td>
        <td>${escapeHtml(m.submission_date)}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  async function refreshAll() {
    await Promise.all([loadOverview(), loadReviews(), loadInquiries(), loadProjects(), loadMessages()]);
  }

  function resetProjectForm() {
    document.getElementById("projectForm").reset();
    document.getElementById("editingProjectId").value = "";
    document.getElementById("projectFormHeading").textContent = "Add New Project";
    document.getElementById("cancelEditProjectBtn").style.display = "none";
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const loginForm = document.getElementById("loginForm");
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("loginFeedback");
      fb.className = "form-feedback";
      fb.textContent = "";
      try {
        const data = await apiFetch(`${API}/login`, {
          method: "POST",
          body: JSON.stringify({
            username: document.getElementById("adminUsername").value.trim(),
            password: document.getElementById("adminPassword").value
          })
        });
        csrfToken = data.csrf_token || "";
        showDashboardView(data.admin?.username || "Admin");
        await refreshAll();
      } catch (err) {
        fb.className = "form-feedback error";
        fb.textContent = err.message;
      }
    });

    document.getElementById("logoutBtn").addEventListener("click", async () => {
      await apiFetch(`${API}/logout`, { method: "POST" }).catch(() => {});
      csrfToken = "";
      showLoginView();
    });

    document.getElementById("applyReviewFilters").addEventListener("click", () => loadReviews());
    document.getElementById("applyInquiryFilter").addEventListener("click", () => loadInquiries());

    document.getElementById("adminReviewsBody").addEventListener("click", async (e) => {
      const actBtn = e.target.closest(".rev-act");
      if (actBtn) {
        await apiFetch(`${API}/reviews/${actBtn.dataset.id}`, {
          method: "PATCH",
          body: JSON.stringify({ approval_status: actBtn.dataset.status })
        });
        await Promise.all([loadReviews(), loadOverview()]);
        return;
      }
      const delBtn = e.target.closest(".rev-del");
      if (delBtn) {
        await apiFetch(`${API}/reviews/${delBtn.dataset.id}`, { method: "DELETE" });
        await Promise.all([loadReviews(), loadOverview()]);
      }
    });

    document.getElementById("adminInquiriesBody").addEventListener("click", async (e) => {
      const actBtn = e.target.closest(".inq-act");
      if (actBtn) {
        await apiFetch(`${API}/inquiries/${actBtn.dataset.id}`, {
          method: "PATCH",
          body: JSON.stringify({ inquiry_status: actBtn.dataset.status })
        });
        await Promise.all([loadInquiries(), loadOverview()]);
        return;
      }
      const delBtn = e.target.closest(".inq-del");
      if (delBtn) {
        await apiFetch(`${API}/inquiries/${delBtn.dataset.id}`, { method: "DELETE" });
        await Promise.all([loadInquiries(), loadOverview()]);
      }
    });

    document.getElementById("projectForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("projectFeedback");
      fb.className = "form-feedback";
      fb.textContent = "";

      try {
        let imagePath = document.getElementById("projImagePath").value.trim();
        const fileInput = document.getElementById("projImageFile");
        if (fileInput.files && fileInput.files[0]) {
          const fd = new FormData();
          fd.append("image", fileInput.files[0]);
          const upRes = await apiFetch(`${API}/projects/upload-image`, {
            method: "POST",
            body: fd
          });
          imagePath = upRes.image_path;
        }

        const payload = {
          title: document.getElementById("projTitle").value.trim(),
          type: document.getElementById("projType").value,
          tools: document.getElementById("projTools").value.trim(),
          repoUrl: document.getElementById("projRepo").value.trim(),
          problem: document.getElementById("projProblem").value.trim(),
          description: document.getElementById("projDescription").value.trim(),
          key_findings: document.getElementById("projFindings").value.trim(),
          image_path: imagePath
        };

        const editId = document.getElementById("editingProjectId").value;
        if (editId) {
          await apiFetch(`${API}/projects/${editId}`, {
            method: "PUT",
            body: JSON.stringify(payload)
          });
        } else {
          await apiFetch(`${API}/projects`, {
            method: "POST",
            body: JSON.stringify(payload)
          });
        }

        resetProjectForm();
        await Promise.all([loadProjects(), loadOverview()]);
        fb.className = "form-feedback success";
        fb.textContent = "Project saved successfully.";
      } catch (err) {
        fb.className = "form-feedback error";
        fb.textContent = err.message;
      }
    });

    document.getElementById("cancelEditProjectBtn").addEventListener("click", resetProjectForm);

    document.getElementById("adminProjectsBody").addEventListener("click", async (e) => {
      const editBtn = e.target.closest(".proj-edit");
      if (editBtn) {
        const p = cachedProjects.find((item) => String(item.project_id) === editBtn.dataset.id);
        if (p) {
          document.getElementById("editingProjectId").value = p.project_id;
          document.getElementById("projectFormHeading").textContent = "Edit Project";
          document.getElementById("cancelEditProjectBtn").style.display = "inline-flex";
          document.getElementById("projTitle").value = p.title || "";
          document.getElementById("projType").value = p.type || "Demonstration Project";
          document.getElementById("projTools").value = p.tools || "";
          document.getElementById("projRepo").value = p.repoUrl || "";
          document.getElementById("projProblem").value = p.problem || "";
          document.getElementById("projDescription").value = p.description || "";
          document.getElementById("projFindings").value = p.key_findings || "";
          document.getElementById("projImagePath").value = p.image_path || "";
          document.getElementById("projectForm").scrollIntoView({ behavior: "smooth" });
        }
        return;
      }

      const delBtn = e.target.closest(".proj-del");
      if (delBtn) {
        await apiFetch(`${API}/projects/${delBtn.dataset.id}`, { method: "DELETE" });
        await Promise.all([loadProjects(), loadOverview()]);
      }
    });

    // Check existing session on load
    try {
      const sess = await apiFetch(`${API}/session`);
      if (sess.authenticated) {
        csrfToken = sess.csrf_token || "";
        showDashboardView(sess.username || "Admin");
        await refreshAll();
      }
    } catch (_) {
      showLoginView();
    }
  });
})();