(() => {
  "use strict";

  const API_BASE = "/api";

  const SERVICES = [
    {
      id: "excel-analytics",
      title: "Excel Analytics",
      optionValue: "Excel Analytics",
      icon: "fa-file-excel",
      shortDesc: "Clean spreadsheets, dynamic PivotTables, automated templates, and clear executive reporting.",
      deliverables: [
        "Data cleaning & standardization",
        "Data transformation & lookup logic",
        "PivotTables & interactive Excel dashboards",
        "Automated & recurring business reporting"
      ]
    },
    {
      id: "sql-analytics",
      title: "SQL Analytics",
      optionValue: "SQL Analytics",
      icon: "fa-database",
      shortDesc: "Structured relational schemas, reliable data extraction, joins, aggregations, and business queries.",
      deliverables: [
        "Relational database design & constraints",
        "Database querying, joins & aggregations",
        "Data extraction & cleansing pipelines",
        "Operational & sales SQL reporting"
      ]
    },
    {
      id: "power-bi",
      title: "Power BI",
      optionValue: "Power BI",
      icon: "fa-chart-pie",
      shortDesc: "Interactive business intelligence dashboards, clean data models, DAX measures, and refresh setups.",
      deliverables: [
        "Interactive Power BI reports & dashboards",
        "Star-schema data modeling",
        "Custom DAX calculations & KPIs",
        "Automated data refresh configuration"
      ]
    },
    {
      id: "python-analytics",
      title: "Python Analytics",
      optionValue: "Python Analytics",
      icon: "fa-brands fa-python",
      shortDesc: "Data wrangling, exploratory analysis, statistical workflows, visualizations, and task automation.",
      deliverables: [
        "Data manipulation & cleaning workflows",
        "Exploratory data analysis (EDA)",
        "Statistical analysis & custom charts",
        "Automated data processing scripts"
      ]
    },
    {
      id: "statistical-analysis",
      title: "Statistical Analysis",
      optionValue: "Statistical Analysis",
      icon: "fa-square-root-variable",
      shortDesc: "Rigorous descriptive and inferential statistics for business decisions and research projects.",
      deliverables: [
        "Descriptive & inferential statistics",
        "Hypothesis testing & confidence intervals",
        "Correlation, regression & ANOVA",
        "Clear plain-language statistical interpretation"
      ]
    },
    {
      id: "consultancy",
      title: "Data Analytics Consultancy",
      optionValue: "Data Analytics Consultancy",
      icon: "fa-briefcase",
      shortDesc: "Strategic guidance across sales, customer behavior, inventory, profitability, and BI adoption.",
      deliverables: [
        "Business performance & profitability review",
        "Sales & customer behavior analysis",
        "Inventory & operational bottleneck insights",
        "BI roadmap & decision-support advisory"
      ]
    }
  ];

  // Demonstration & analytical showcase projects (clearly labeled as non-client demo builds)
  const INITIAL_PROJECTS = [
    {
      title: "Retail Sales Analysis",
      type: "Demonstration Project",
      problem: "Identify sales trends, product category performance, and regional revenue patterns.",
      tools: "SQL, MySQL",
      repoUrl: "https://jv-254.github.io/Portfolio/"
    },
    {
      title: "Walmart Sales Analysis",
      type: "Demonstration Project",
      problem: "Examine store sales drivers, holiday/period variations, and branch performance.",
      tools: "Python, Pandas, Matplotlib",
      repoUrl: "https://jv-254.github.io/Portfolio/"
    },
    {
      title: "E-Commerce Analytics",
      type: "Demonstration Project",
      problem: "Track order revenue, customer purchasing patterns, and category contribution.",
      tools: "Power BI, DAX, Data Modeling",
      repoUrl: "https://jv-254.github.io/Portfolio/"
    },
    {
      title: "Student Performance Analysis",
      type: "Demonstration Project",
      problem: "Explore academic score distributions and key study/assessment relationships.",
      tools: "Python, Pandas, NumPy, Matplotlib",
      repoUrl: "https://jv-254.github.io/Portfolio/"
    },
    {
      title: "Sales Performance Dashboard",
      type: "Demonstration Project",
      problem: "Consolidate sales metrics into an accessible workbook for quick management review.",
      tools: "Microsoft Excel, PivotTables, Charts",
      repoUrl: "https://jv-254.github.io/Portfolio/"
    },
    {
      title: "Point of Sale Analytics System",
      type: "Demonstration Project",
      problem: "Structure POS transaction records, inventory movement, and reporting endpoints.",
      tools: "Python, SQL, REST API",
      repoUrl: "https://jv-254.github.io/Portfolio/"
    }
  ];

  // Initial approved reviews set to 0 until real approved reviews are loaded from backend
  let approvedReviews = [];

  function sanitizeText(input) {
    const div = document.createElement("div");
    div.textContent = String(input || "").trim();
    return div.innerHTML;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
  }

  function renderStarsString(rating) {
    const full = Math.round(Number(rating) || 0);
    return "★".repeat(Math.max(0, Math.min(5, full))) + "☆".repeat(Math.max(0, 5 - full));
  }

  // Mobile navigation
  function initNavigation() {
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("primaryNav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Hero Chart.js preview
  function initHeroChart() {
    const canvas = document.getElementById("heroPreviewChart");
    if (!canvas || typeof Chart === "undefined") return;

    new Chart(canvas.getContext("2d"), {
      type: "line",
      data: {
        labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
        datasets: [
          {
            label: "Insight Index",
            data: [52, 61, 59, 74, 82, 91],
            borderColor: "#1d6fe8",
            backgroundColor: "rgba(29, 111, 232, 0.12)",
            fill: true,
            tension: 0.35,
            pointRadius: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, max: 100, ticks: { font: { size: 11 } } },
          x: { ticks: { font: { size: 11 } } }
        }
      }
    });
  }

  // Services & Modal
  function selectConsultationService(serviceValue) {
    const selectEl = document.getElementById("consultService");
    if (selectEl && serviceValue) {
      selectEl.value = serviceValue;
      selectEl.dispatchEvent(new Event("change"));
    }
    const target = document.getElementById("consultation");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }

  function initServices() {
    const grid = document.getElementById("servicesGrid");
    const modal = document.getElementById("serviceModal");
    const modalTitle = document.getElementById("serviceModalTitle");
    const modalDesc = document.getElementById("serviceModalDescription");
    const modalList = document.getElementById("serviceModalDeliverables");
    const modalRequestBtn = document.getElementById("modalRequestServiceBtn");
    const closeX = document.getElementById("closeServiceModal");
    const closeBtn = document.getElementById("closeServiceModalBtn");

    if (!grid) return;

    grid.innerHTML = "";
    SERVICES.forEach((svc) => {
      const card = document.createElement("article");
      card.className = "card service-card";

      const bulletsHtml = svc.deliverables
        .slice(0, 4)
        .map((item) => `<li>${sanitizeText(item)}</li>`)
        .join("");

      card.innerHTML = `
        <div>
          <div class="icon-box"><i class="fa-solid ${svc.icon}"></i></div>
          <h3>${sanitizeText(svc.title)}</h3>
          <p>${sanitizeText(svc.shortDesc)}</p>
          <ul class="service-bullets">${bulletsHtml}</ul>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-secondary btn-sm learn-more-btn" data-id="${svc.id}">
            Learn More
          </button>
          <button type="button" class="btn btn-primary btn-sm request-svc-btn" data-service="${sanitizeText(svc.optionValue)}">
            Request Service
          </button>
        </div>
      `;
      grid.appendChild(card);
    });

    function closeModal() {
      if (modal) modal.hidden = true;
    }

    grid.addEventListener("click", (e) => {
      const learnBtn = e.target.closest(".learn-more-btn");
      if (learnBtn) {
        const svc = SERVICES.find((s) => s.id === learnBtn.dataset.id);
        if (svc && modal) {
          modalTitle.textContent = svc.title;
          modalDesc.textContent = svc.shortDesc;
          modalList.innerHTML = svc.deliverables
            .map((d) => `<li>${sanitizeText(d)}</li>`)
            .join("");
          modalRequestBtn.dataset.service = svc.optionValue;
          modal.hidden = false;
        }
        return;
      }

      const reqBtn = e.target.closest(".request-svc-btn");
      if (reqBtn) {
        selectConsultationService(reqBtn.dataset.service);
      }
    });

    if (modalRequestBtn) {
      modalRequestBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const val = modalRequestBtn.dataset.service;
        closeModal();
        selectConsultationService(val);
      });
    }

    [closeX, closeBtn].forEach((btn) => {
      if (btn) btn.addEventListener("click", closeModal);
    });

    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
    }
  }

  // Portfolio rendering
  function renderPortfolio(projects) {
    const grid = document.getElementById("portfolioGrid");
    if (!grid) return;

    grid.innerHTML = "";
    projects.forEach((proj) => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `
        <span class="project-badge">${sanitizeText(proj.type || "Demonstration Project")}</span>
        <h3>${sanitizeText(proj.title)}</h3>
        <p>${sanitizeText(proj.problem)}</p>
        <p class="project-meta"><strong>Tools:</strong> ${sanitizeText(proj.tools)}</p>
        <a href="${encodeURI(proj.repoUrl || "https://jv-254.github.io/Portfolio/")}" target="_blank" rel="noopener noreferrer" class="text-link">
          View Details <i class="fa-solid fa-arrow-right"></i>
        </a>
      `;
      grid.appendChild(card);
    });
  }

  // Reviews & Rating System
  function updateRatingSummary() {
    const avgEl = document.getElementById("averageRatingValue");
    const starsEl = document.getElementById("averageStarsDisplay");
    const countEl = document.getElementById("totalApprovedText");
    const breakdownEl = document.getElementById("ratingBreakdown");
    const heroAvg = document.getElementById("heroAvgRating");
    const heroCount = document.getElementById("heroReviewCount");

    const total = approvedReviews.length;
    const sum = approvedReviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    const avg = total > 0 ? (sum / total).toFixed(1) : "0.0";

    if (avgEl) avgEl.textContent = avg;
    if (starsEl) starsEl.textContent = renderStarsString(total > 0 ? Math.round(sum / total) : 0);
    if (countEl) {
      countEl.textContent =
        total === 1
          ? "Based on 1 approved customer review"
          : `Based on ${total} approved customer reviews`;
    }

    if (heroAvg && total > 0) heroAvg.textContent = `${avg}/5`;
    if (heroCount) {
      heroCount.textContent = total > 0 ? `${total} Approved Reviews` : "Awaiting First Review";
    }

    if (breakdownEl) {
      breakdownEl.innerHTML = "";
      for (let star = 5; star >= 1; star -= 1) {
        const count = approvedReviews.filter((r) => Number(r.rating) === star).length;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        const row = document.createElement("div");
        row.className = "breakdown-row";
        row.innerHTML = `
          <span>${star} ★</span>
          <div class="bar-track"><div class="bar-fill" style="width: ${pct}%;"></div></div>
          <span>${count}</span>
        `;
        breakdownEl.appendChild(row);
      }
    }
  }

  function renderApprovedReviews() {
    const grid = document.getElementById("approvedReviewsGrid");
    if (!grid) return;

    if (!approvedReviews.length) {
      grid.innerHTML = `
        <div class="card">
          <p class="score-meta">No approved reviews published yet. Submitted reviews appear here after administrator approval.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = "";
    approvedReviews.forEach((rev) => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `
        <div class="review-card-top">
          <strong>${sanitizeText(rev.client_name)}</strong>
          <span class="review-date">${sanitizeText(rev.review_date || "")}</span>
        </div>
        <div class="stars-display" aria-label="${rev.rating} out of 5 stars">${renderStarsString(rev.rating)}</div>
        <p>${sanitizeText(rev.review_comment)}</p>
      `;
      grid.appendChild(card);
    });
  }

  function initReviewForm() {
    const starButtons = Array.from(document.querySelectorAll("#starRatingInput .star-btn"));
    const ratingInput = document.getElementById("ratingValue");
    const ratingLabel = document.getElementById("selectedRatingText");
    const commentInput = document.getElementById("reviewComment");
    const charCounter = document.getElementById("reviewCharCount");
    const form = document.getElementById("reviewForm");
    const feedback = document.getElementById("reviewFeedback");

    let currentRating = 0;

    function paintStars(value) {
      starButtons.forEach((btn) => {
        const val = Number(btn.dataset.rating);
        btn.classList.toggle("active", val <= currentRating);
        btn.classList.toggle("hovered", value > 0 && val <= value);
      });
    }

    starButtons.forEach((btn) => {
      const val = Number(btn.dataset.rating);
      btn.addEventListener("mouseenter", () => paintStars(val));
      btn.addEventListener("mouseleave", () => paintStars(0));
      btn.addEventListener("click", () => {
        currentRating = val;
        if (ratingInput) ratingInput.value = String(val);
        if (ratingLabel) ratingLabel.textContent = `Selected rating (${val}/5)`;
        document.getElementById("ratingValueError").textContent = "";
        paintStars(0);
      });
    });

    if (commentInput && charCounter) {
      commentInput.addEventListener("input", () => {
        charCounter.textContent = `${commentInput.value.length} / 600`;
      });
    }

    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      feedback.className = "form-feedback";
      feedback.textContent = "";

      const nameEl = document.getElementById("reviewerName");
      const nameErr = document.getElementById("reviewerNameError");
      const ratingErr = document.getElementById("ratingValueError");
      const commentErr = document.getElementById("reviewCommentError");

      const clientName = (nameEl.value || "").trim();
      const comment = (commentInput.value || "").trim();
      let valid = true;

      nameErr.textContent = "";
      ratingErr.textContent = "";
      commentErr.textContent = "";

      if (clientName.length < 2) {
        nameErr.textContent = "Please enter your name (at least 2 characters).";
        valid = false;
      }
      if (!currentRating || currentRating < 1 || currentRating > 5) {
        ratingErr.textContent = "Please select a star rating from 1 to 5.";
        valid = false;
      }
      if (comment.length < 15) {
        commentErr.textContent = "Please write at least 15 characters describing your experience.";
        valid = false;
      } else if (comment.length > 600) {
        commentErr.textContent = "Review comment must not exceed 600 characters.";
        valid = false;
      }

      if (!valid) return;

      const payload = {
        client_name: clientName,
        rating: currentRating,
        review_comment: comment,
        approval_status: "Pending"
      };

      try {
        await fetch(`${API_BASE}/reviews`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } catch (_) {
        // Backend endpoint will handle persistence when connected
      }

      form.reset();
      currentRating = 0;
      if (ratingInput) ratingInput.value = "";
      if (ratingLabel) ratingLabel.textContent = "Select rating (0/5)";
      if (charCounter) charCounter.textContent = "0 / 600";
      paintStars(0);

      feedback.className = "form-feedback success";
      feedback.textContent =
        "Thank you for reviewing JV Data Analytics Solutions. Your feedback has been submitted and will be published after approval.";
    });
  }

  // Consultation Form
  function initConsultationForm() {
    const form = document.getElementById("consultationForm");
    const feedback = document.getElementById("consultationFeedback");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      feedback.className = "form-feedback";
      feedback.textContent = "";

      const fullName = document.getElementById("consultFullName").value.trim();
      const businessName = document.getElementById("consultBusinessName").value.trim();
      const email = document.getElementById("consultEmail").value.trim();
      const phone = document.getElementById("consultPhone").value.trim();
      const service = document.getElementById("consultService").value.trim();
      const budget = document.getElementById("consultBudget").value.trim();
      const contactMethod = document.getElementById("consultContactMethod").value.trim();
      const description = document.getElementById("consultDescription").value.trim();

      const errs = {
        fullName: document.getElementById("consultFullNameError"),
        email: document.getElementById("consultEmailError"),
        phone: document.getElementById("consultPhoneError"),
        service: document.getElementById("consultServiceError"),
        description: document.getElementById("consultDescriptionError")
      };
      Object.values(errs).forEach((el) => {
        el.textContent = "";
      });

      let valid = true;
      if (fullName.length < 2) {
        errs.fullName.textContent = "Full name is required.";
        valid = false;
      }
      if (!isValidEmail(email)) {
        errs.email.textContent = "Please enter a valid email address.";
        valid = false;
      }
      if (phone.length < 7) {
        errs.phone.textContent = "Please enter a valid phone number.";
        valid = false;
      }
      if (!service) {
        errs.service.textContent = "Please select a service.";
        valid = false;
      }
      if (description.length < 15) {
        errs.description.textContent = "Please provide a brief project description (at least 15 characters).";
        valid = false;
      }

      if (!valid) return;

      const referenceCode = `JV-${Date.now().toString().slice(-6)}`;
      const payload = {
        reference_code: referenceCode,
        full_name: fullName,
        business_name: businessName,
        email,
        phone,
        service_required: service,
        project_budget: budget,
        preferred_contact_method: contactMethod,
        project_description: description
      };

      try {
        const res = await fetch(`${API_BASE}/inquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.reference_code) payload.reference_code = data.reference_code;
        }
      } catch (_) {
        // Backend API persistence hooks here
      }

      form.reset();
      feedback.className = "form-feedback success";
      feedback.textContent = `Thank you! Your consultation inquiry has been received. Reference ID: ${payload.reference_code}.`;
    });
  }

  // Contact Form
  function initContactForm() {
    const form = document.getElementById("contactForm");
    const feedback = document.getElementById("contactFeedback");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      feedback.className = "form-feedback";
      feedback.textContent = "";

      const name = document.getElementById("contactName").value.trim();
      const email = document.getElementById("contactEmail").value.trim();
      const subject = document.getElementById("contactSubject").value.trim();
      const message = document.getElementById("contactMessage").value.trim();

      const errs = {
        name: document.getElementById("contactNameError"),
        email: document.getElementById("contactEmailError"),
        subject: document.getElementById("contactSubjectError"),
        message: document.getElementById("contactMessageError")
      };
      Object.values(errs).forEach((el) => {
        el.textContent = "";
      });

      let valid = true;
      if (name.length < 2) {
        errs.name.textContent = "Please enter your name.";
        valid = false;
      }
      if (!isValidEmail(email)) {
        errs.email.textContent = "Please enter a valid email address.";
        valid = false;
      }
      if (subject.length < 3) {
        errs.subject.textContent = "Please enter a subject.";
        valid = false;
      }
      if (message.length < 10) {
        errs.message.textContent = "Please enter a message (at least 10 characters).";
        valid = false;
      }

      if (!valid) return;

      try {
        await fetch(`${API_BASE}/contact`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ full_name: name, email, subject, message })
        });
      } catch (_) {
        // Backend API persistence hooks here
      }

      form.reset();
      feedback.className = "form-feedback success";
      feedback.textContent = "Your message has been sent. We will respond via email or phone shortly.";
    });
  }

  async function loadBackendData() {
    try {
      const revRes = await fetch(`${API_BASE}/reviews?status=Approved`);
      if (revRes.ok) {
        const data = await revRes.json();
        if (Array.isArray(data.reviews)) {
          approvedReviews = data.reviews;
        }
      }
    } catch (_) {
      // Keep empty until backend serves approved reviews
    }
    updateRatingSummary();
    renderApprovedReviews();

    try {
      const projRes = await fetch(`${API_BASE}/projects`);
      if (projRes.ok) {
        const data = await projRes.json();
        if (Array.isArray(data.projects) && data.projects.length) {
          renderPortfolio(data.projects);
          return;
        }
      }
    } catch (_) {
      // Fall back to initial showcase projects
    }
    renderPortfolio(INITIAL_PROJECTS);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const yearEl = document.getElementById("currentYear");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    initNavigation();
    initHeroChart();
    initServices();
    initReviewForm();
    initConsultationForm();
    initContactForm();
    loadBackendData();
  });
})();