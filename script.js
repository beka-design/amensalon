/* =========================================================================
   AMEN — site behavior
   Reads everything from AMEN_CONFIG (config.js). No prices are ever
   rendered for massageServices, by design — only name, duration, description.
   ========================================================================= */

(function () {
  "use strict";

  const LEGACY_STORAGE_KEY = "amen_gallery_local_items"; // old device-only items, kept for backward compatibility

  // ---------------------------------------------------------------------
  // Firebase / Firestore — live gallery feed
  // ---------------------------------------------------------------------
  const isFirebaseConfigured = typeof FIREBASE_CONFIG !== "undefined" &&
    FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.apiKey !== "YOUR_FIREBASE_API_KEY";

  let db = null;
  if (isFirebaseConfigured && window.firebase) {
    try {
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      db = firebase.firestore();
    } catch (e) {
      console.error("Firebase init failed:", e);
    }
  }

  let liveGalleryItems = []; // populated from Firestore in real time

  // ---------------------------------------------------------------------
  // WhatsApp helpers
  // ---------------------------------------------------------------------
  function buildWhatsAppLink(serviceName, duration) {
    const lines = [
      `Hi AMEN! I'd like to book *${serviceName}*${duration ? " (" + duration + ")" : ""}.`,
      `My name is: `,
      `Preferred date & time: `
    ];
    const text = encodeURIComponent(lines.join("\n"));
    return `https://wa.me/${AMEN_CONFIG.whatsappNumber}?text=${text}`;
  }

  function buildWhatsAppLinkFromForm(name, phone, serviceName, message) {
    const lines = [
      `Hi AMEN! I'd like to request an appointment.`,
      `Name: ${name || "-"}`,
      phone ? `Phone: ${phone}` : null,
      `Service: ${serviceName || "-"}`,
      message ? `Note: ${message}` : null
    ].filter(Boolean);
    const text = encodeURIComponent(lines.join("\n"));
    return `https://wa.me/${AMEN_CONFIG.whatsappNumber}?text=${text}`;
  }

  // ---------------------------------------------------------------------
  // Service cards (haircut + massage) — no prices, ever, on this section
  // ---------------------------------------------------------------------
  function renderServiceCards(containerId, services) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = services.map(svc => `
      <div class="svc-card">
        <div class="svc-card-head">
          <h3>${escapeHtml(svc.name)}</h3>
          <span class="time">${escapeHtml(svc.duration)}</span>
        </div>
        <p>${escapeHtml(svc.description)}</p>
        <a class="btn btn-wa btn-sm" target="_blank" rel="noopener"
           href="${buildWhatsAppLink(svc.name, svc.duration)}">
           Book on WhatsApp
        </a>
      </div>
    `).join("");
  }

  // populate the "Service" picker on the contact form too
  function populateFormServiceOptions() {
    const select = document.getElementById("bf-service");
    const menu = document.getElementById("bf-service-menu");
    const trigger = document.getElementById("bf-service-trigger");
    const value = trigger?.querySelector(".field-select-value");
    if (!select || !menu || !trigger || !value) return;

    const groups = [
      { label: "Haircut & Grooming", items: AMEN_CONFIG.haircutServices },
      { label: "Foot Massage & Spa", items: AMEN_CONFIG.massageServices }
    ];

    select.innerHTML = `<option value="" disabled selected>Select a service</option>` +
      groups.map(g => `
        <optgroup label="${escapeHtml(g.label)}">
          ${g.items.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} — ${escapeHtml(s.duration)}</option>`).join("")}
        </optgroup>
      `).join("");

    menu.innerHTML = `
      <button type="button" class="field-select-option placeholder" data-value="" disabled>Select a service</button>
      ${groups.map(g => `
        <div class="field-select-group">${escapeHtml(g.label)}</div>
        ${g.items.map(s => `
          <button type="button" class="field-select-option" data-value="${escapeHtml(s.name)}" data-label="${escapeHtml(s.name + " — " + s.duration)}" role="option">
            <span class="field-select-option-title">${escapeHtml(s.name)}</span>
            <span class="field-select-option-meta">${escapeHtml(s.duration)}</span>
          </button>
        `).join("")}
      `).join("")}
    `;

    value.textContent = "Select a service";
    trigger.setAttribute("aria-expanded", "false");
    menu.classList.remove("open");
  }

  function setupServicePicker() {
    const trigger = document.getElementById("bf-service-trigger");
    const menu = document.getElementById("bf-service-menu");
    const select = document.getElementById("bf-service");
    const value = trigger?.querySelector(".field-select-value");
    if (!trigger || !menu || !select || !value) return;

    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = menu.classList.toggle("open");
      trigger.setAttribute("aria-expanded", String(isOpen));
    });

    menu.addEventListener("click", (event) => {
      const option = event.target.closest(".field-select-option");
      if (!option || option.disabled) return;

      const pickedValue = option.dataset.value;
      const pickedLabel = option.dataset.label || option.textContent.trim();
      select.value = pickedValue;
      value.textContent = pickedLabel;
      menu.querySelectorAll(".field-select-option").forEach(item => item.classList.remove("selected"));
      option.classList.add("selected");
      menu.classList.remove("open");
      trigger.setAttribute("aria-expanded", "false");
    });

    document.addEventListener("click", (event) => {
      if (!trigger.contains(event.target) && !menu.contains(event.target)) {
        menu.classList.remove("open");
        trigger.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ---------------------------------------------------------------------
  // Tabs (Haircut & Grooming / Foot Massage & Spa)
  // ---------------------------------------------------------------------
  function setupTabs() {
    const tabs = document.querySelectorAll(".tab-btn");
    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        document.querySelectorAll(".category-block").forEach(b => b.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById(tab.dataset.target).classList.add("active");
      });
    });
  }

  // ---------------------------------------------------------------------
  // Gallery — merges config.js seed items with:
  //   1. liveGalleryItems, synced live from Firestore (posted from the
  //      Dashboard — appears for every visitor automatically), and
  //   2. any leftover legacy localStorage items from before Firestore
  //      was wired in (device-only, kept only for backward compatibility).
  // Hover reveals the caption, for both images and video.
  // ---------------------------------------------------------------------
  function getLegacyLocalItems() {
    try {
      const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function renderGallery() {
    const imgStrip = document.getElementById("gallery-strip");
    const vidStrip = document.getElementById("video-gallery-strip");
    if (!imgStrip || !vidStrip) return;

    const allItems = [...AMEN_CONFIG.gallery, ...liveGalleryItems, ...getLegacyLocalItems()];
    const imgItems = allItems.filter(item => item.type !== "video");
    const vidItems = allItems.filter(item => item.type === "video");

    // Render Pictures
    if (imgItems.length === 0) {
      imgStrip.innerHTML = `<p style="color:var(--text-dim); font-family:var(--font-mono); font-size:13px;">No picture items yet — add photos from the Dashboard.</p>`;
    } else {
      imgStrip.innerHTML = imgItems.map(item => `
        <button class="gallery-item" type="button" data-type="${item.type}" data-src="${item.src}" data-caption="${escapeHtml(item.caption || "")}">
          <img src="${item.src}" alt="${escapeHtml(item.caption || "AMEN gallery photo")}" loading="lazy">
          ${item.caption ? `<div class="gallery-caption">${escapeHtml(item.caption)}</div>` : ""}
        </button>
      `).join("");
    }

    // Render Videos
    const vidSection = document.getElementById("video-gallery");
    if (vidItems.length === 0) {
      if (vidSection) vidSection.style.display = "none";
    } else {
      if (vidSection) vidSection.style.display = "block";
      vidStrip.innerHTML = vidItems.map(item => `
        <button class="gallery-item" type="button" data-type="${item.type}" data-src="${item.src}" data-caption="${escapeHtml(item.caption || "")}">
          <video src="${item.src}" muted loop playsinline preload="metadata"></video><span class="gallery-play-badge">&#9654;</span>
          ${item.caption ? `<div class="gallery-caption">${escapeHtml(item.caption)}</div>` : ""}
        </button>
      `).join("");

      // Play video on hover
      vidStrip.querySelectorAll('.gallery-item[data-type="video"] video').forEach(video => {
        const wrap = video.closest(".gallery-item");
        wrap.addEventListener("mouseenter", () => video.play().catch(() => {}));
        wrap.addEventListener("mouseleave", () => { video.pause(); video.currentTime = 0; });
      });
    }
  }

  // Subscribes to the "gallery" Firestore collection so new Dashboard
  // posts appear here live, without a page refresh. Falls back to just
  // the config.js seed items if Firebase isn't configured yet.
  function startLiveGallery() {
    if (!db) { renderGallery(); return; }
    db.collection("gallery").orderBy("createdAt", "desc").onSnapshot(
      snapshot => {
        liveGalleryItems = snapshot.docs.map(doc => doc.data());
        renderGallery();
      },
      err => {
        console.error("Gallery live sync error:", err);
        renderGallery(); // still show the seed gallery even if sync fails
      }
    );
  }

  function setupGalleryLightbox() {
    const overlay = document.getElementById("gallery-lightbox");
    const mediaEl = document.getElementById("gallery-lightbox-media");
    const captionEl = document.getElementById("gallery-lightbox-caption");
    const closeBtn = document.getElementById("gallery-lightbox-close");
    if (!overlay || !mediaEl || !captionEl || !closeBtn) return;

    const open = (item) => {
      const type = item.getAttribute("data-type");
      const src = item.getAttribute("data-src");
      const caption = item.getAttribute("data-caption") || "";
      if (!src) return;

      if (type === "video") {
        mediaEl.innerHTML = `<video src="${src}" controls autoplay playsinline></video>`;
      } else {
        mediaEl.innerHTML = `<img src="${src}" alt="${escapeHtml(caption || "AMEN gallery image")}">`;
      }

      captionEl.textContent = caption;
      overlay.classList.add("open");
      document.body.style.overflow = "hidden";
    };

    const close = () => {
      overlay.classList.remove("open");
      mediaEl.innerHTML = "";
      captionEl.textContent = "";
      document.body.style.overflow = "";
    };

    document.addEventListener("click", (event) => {
      const item = event.target.closest(".gallery-item");
      if (item) {
        event.preventDefault();
        open(item);
      }
    });

    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
  }

  function setupGalleryNav(stripId, prevId, nextId) {
    const strip = document.getElementById(stripId);
    const prev = document.getElementById(prevId);
    const next = document.getElementById(nextId);
    if (!strip || !prev || !next) return;

    const getScrollAmount = () => {
      const item = strip.querySelector(".gallery-item");
      return item ? item.getBoundingClientRect().width + 4 : 284;
    };

    const updateButtons = () => {
      const maxScrollLeft = strip.scrollWidth - strip.clientWidth;
      prev.disabled = strip.scrollLeft <= 2;
      next.disabled = strip.scrollLeft >= Math.max(maxScrollLeft - 2, 0);
    };

    prev.addEventListener("click", () => {
      strip.scrollBy({ left: -getScrollAmount() * 1.4, behavior: "smooth" });
      setTimeout(updateButtons, 250);
    });

    next.addEventListener("click", () => {
      strip.scrollBy({ left: getScrollAmount() * 1.4, behavior: "smooth" });
      setTimeout(updateButtons, 250);
    });

    strip.addEventListener("scroll", updateButtons, { passive: true });
    window.addEventListener("resize", updateButtons);
    const observer = new MutationObserver(() => updateButtons());
    observer.observe(strip, { childList: true });
    requestAnimationFrame(updateButtons);
  }

  // ---------------------------------------------------------------------
  // Testimonials
  // ---------------------------------------------------------------------
  function renderTestimonials() {
    const grid = document.getElementById("testimonial-grid");
    if (!grid) return;
    grid.innerHTML = AMEN_CONFIG.testimonials.map(t => `
      <div class="testi-card">
        ${t.photo ? `<img class="testi-photo" src="${t.photo}" alt="Photo with ${escapeHtml(t.name)}">` : `<div class="testi-quote-mark">&#8220;&#8220;</div>`}
        <div class="testi-stars">${"&#9733;".repeat(5)}</div>
        <p class="quote">"${escapeHtml(t.quote)}"</p>
        <div class="testi-name">${escapeHtml(t.name)}</div>
        <div class="testi-meta">${escapeHtml(t.meta)}</div>
      </div>
    `).join("");
  }

  // ---------------------------------------------------------------------
  // Live clock + open/closed status (Addis Ababa local time)
  // ---------------------------------------------------------------------
  function setupClock() {
    const clockEl = document.getElementById("live-clock");
    const statusEl = document.getElementById("open-status");
    if (!clockEl) return;

    function tick() {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: AMEN_CONFIG.timeZone,
        hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true
      });
      clockEl.textContent = formatter.format(now);

      const hourFormatter = new Intl.DateTimeFormat("en-US", { timeZone: AMEN_CONFIG.timeZone, hour: "2-digit", hour12: false });
      const hour = parseInt(hourFormatter.format(now), 10);
      const isOpen = hour >= AMEN_CONFIG.hours.open && hour < AMEN_CONFIG.hours.close;

      if (statusEl) {
        statusEl.className = "status " + (isOpen ? "open" : "closed");
        statusEl.innerHTML = `<span class="dot"></span>${isOpen ? "Currently Open" : "Currently Closed"}`;
      }
    }
    tick();
    setInterval(tick, 1000);
  }

  // ---------------------------------------------------------------------
  // Booking form -> WhatsApp
  // ---------------------------------------------------------------------
  function setupBookingForm() {
    const form = document.getElementById("book-form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("bf-name").value.trim();
      const phone = document.getElementById("bf-phone").value.trim();
      const service = document.getElementById("bf-service").value;
      const message = document.getElementById("bf-message").value.trim();

      if (!name || !service) return;

      const link = buildWhatsAppLinkFromForm(name, phone, service, message);
      window.open(link, "_blank", "noopener");
      showToast("Opening WhatsApp — send the message to confirm your booking.");
    });
  }

  function setupMobileMenu() {
    const toggle = document.getElementById("nav-toggle");
    const menu = document.getElementById("mobile-menu");
    if (!toggle || !menu) return;

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      menu.classList.toggle("open");
    });

    menu.querySelectorAll("a[href^='#']").forEach(link => {
      link.addEventListener("click", () => menu.classList.remove("open"));
    });

    document.addEventListener("click", (event) => {
      if (!menu.contains(event.target) && !toggle.contains(event.target)) {
        menu.classList.remove("open");
      }
    });
  }

  function setupScrollReveal() {
    const targets = document.querySelectorAll(
      ".hero-inner, .welcome-copy, .welcome-stats, .section-head, .ledger-row, .reserve-tabs, .category-block, .gallery-head-row, .gallery-item, .testi-card, .about-copy, .about-grid, .svc-card"
    );
    if (!targets.length) return;

    targets.forEach(el => el.classList.add("reveal"));

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      });
    }, {
      threshold: 0.16,
      rootMargin: "0px 0px -10% 0px"
    });

    targets.forEach(el => observer.observe(el));
  }

  function showToast(text) {
    let toast = document.querySelector(".amen-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "amen-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => toast.classList.remove("show"), 3200);
  }

  // ---------------------------------------------------------------------
  // Theme toggle
  // ---------------------------------------------------------------------
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;

    const isLight = theme === "light";
    toggle.setAttribute("aria-pressed", String(isLight));
    toggle.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
    const icon = toggle.querySelector(".theme-toggle-icon");
    const label = toggle.querySelector(".theme-toggle-label");
    if (icon) icon.textContent = isLight ? "☾" : "☀";
    if (label) label.textContent = isLight ? "Dark" : "Light";
  }

  function setupThemeToggle() {
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;

    let theme = "dark";
    try {
      const savedTheme = localStorage.getItem("amen-theme");
      theme = savedTheme === "light" ? "light" : "dark";
    } catch (e) {}

    applyTheme(theme);

    toggle.addEventListener("click", () => {
      const nextTheme = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      try { localStorage.setItem("amen-theme", nextTheme); } catch (e) {}
      applyTheme(nextTheme);
    });
  }

  // ---------------------------------------------------------------------
  // Utility
  // ---------------------------------------------------------------------
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    renderServiceCards("haircut-cards", AMEN_CONFIG.haircutServices);
    renderServiceCards("massage-cards", AMEN_CONFIG.massageServices);
    populateFormServiceOptions();
    setupTabs();
    setupServicePicker();
    startLiveGallery();
    setupGalleryLightbox();
    setupGalleryNav("gallery-strip", "gallery-prev", "gallery-next");
    setupGalleryNav("video-gallery-strip", "video-gallery-prev", "video-gallery-next");
    renderTestimonials();
    setupClock();
    setupBookingForm();
    setupMobileMenu();
    setupThemeToggle();
    setupScrollReveal();
  });
})();