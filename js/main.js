import { places } from "../data/places.js";
import { storage } from "./storage.js";
import { icon } from "./icons.js";
import { escapeHtml, formatDuration, currentPageName, announce } from "./utils.js";

const page = currentPageName();
const NAV_LINKS = [
  ["index.html", "Home"],
  ["explore.html", "Explore"],
  ["map.html", "Map"],
  ["trip-planner.html", "Trip Planner"],
  ["travel-guide.html", "Travel Guide"],
];

let lastFocusedBeforeSearch = null;
let toastTimer = 0;

export function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function renderHeader() {
  const target = document.querySelector("[data-site-header]");
  if (!target) return;
  const favCount = storage.getFavourites().length;
  const links = NAV_LINKS.map(
    ([href, label]) =>
      `<a class="${page === href ? "active" : ""}" href="${href}"${
        page === href ? ' aria-current="page"' : ""
      }>${escapeHtml(label)}</a>`
  ).join("");

  target.innerHTML = `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="topbar">
      <div class="container nav-inner">
        <a class="brand" href="index.html" aria-label="Discover Mysuru home">
          <img class="brand-mark" src="assets/logo/discover-mysuru-mark.svg" width="40" height="40" alt="">
          <span class="brand-name">Discover Mysuru</span>
        </a>
        <nav class="desktop-nav" id="primary-nav" aria-label="Primary navigation">${links}</nav>
        <div class="nav-actions">
          <button class="icon-button" type="button" data-search-open aria-label="Search attractions" aria-haspopup="dialog" aria-expanded="false">
            ${icon("search", 20)}
          </button>
          <a class="icon-button" href="explore.html?favourites=1" aria-label="Saved attractions (${favCount})">
            ${icon("heart", 20)}
            <span class="nav-badge" data-fav-badge${favCount === 0 ? " hidden" : ""}>${favCount}</span>
          </a>
          <button class="menu-button" type="button" data-menu aria-label="Toggle navigation menu" aria-controls="primary-nav" aria-expanded="false">
            ${icon("menu", 22)}
          </button>
        </div>
      </div>
    </div>`;
}

function updateFavouriteBadges() {
  const count = storage.getFavourites().length;
  document.querySelectorAll("[data-fav-badge]").forEach((badge) => {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
  const favLink = document.querySelector('.nav-actions a[href*="favourites=1"]');
  if (favLink) favLink.setAttribute("aria-label", `Saved attractions (${count})`);
}

function renderFooter() {
  const target = document.querySelector("[data-site-footer]");
  if (!target) return;
  const year = new Date().getFullYear();

  target.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <section class="footer-brand">
            <a class="footer-brand-link" href="index.html" aria-label="Discover Mysuru home">
              <img class="footer-logo" src="assets/logo/discover-mysuru-mark.svg" width="44" height="44" alt="">
              <span class="footer-wordmark">Discover Mysuru</span>
            </a>
            <p>An independent, static heritage and travel guide highlighting palaces, temples, lakes, museums and living culture across Mysuru.</p>
            <div class="footer-location">${icon("map-pin", 15)} <span>Mysuru, Karnataka, India</span></div>
          </section>

          <nav class="footer-col" aria-label="Explore categories">
            <h3>Explore</h3>
            <a href="explore.html">All Attractions</a>
            <a href="explore.html?category=Palaces">Palaces</a>
            <a href="explore.html?category=Temples">Temples</a>
            <a href="explore.html?category=Lakes">Lakes</a>
            <a href="explore.html?category=Gardens">Gardens</a>
            <a href="explore.html?category=Museums">Museums</a>
          </nav>

          <nav class="footer-col" aria-label="Plan your trip">
            <h3>Plan</h3>
            <a href="map.html">Interactive Map</a>
            <a href="trip-planner.html">Trip Planner</a>
            <a href="explore.html?favourites=1">Saved Places</a>
            <a href="travel-guide.html#plans">Suggested Itineraries</a>
            <a href="index.html#why-mysuru">Why Mysuru</a>
          </nav>

          <nav class="footer-col" aria-label="Visitor support">
            <h3>Visitor Guide</h3>
            <a href="travel-guide.html#reach">How to Reach</a>
            <a href="travel-guide.html#transport">Local Transport</a>
            <a href="travel-guide.html#tips">Travel Tips</a>
            <a href="travel-guide.html#faqs">FAQs</a>
            <a href="travel-guide.html#contact">Official Contacts</a>
          </nav>

          <section class="footer-letter">
            <h3>Updates</h3>
            <h2>Travel Notes</h2>
            <p>Enter an email to test validation. Live newsletter delivery is not connected in this static frontend demo.</p>
            <form class="footer-newsletter" novalidate>
              <label class="sr-only" for="footer-email">Email address</label>
              <div class="footer-email-row">
                <input id="footer-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" aria-describedby="newsletter-status">
                <button type="submit" aria-label="Check newsletter form">${icon("arrow-right", 18)}</button>
              </div>
              <span class="newsletter-status" id="newsletter-status" role="status" aria-live="polite"></span>
            </form>
          </section>
        </div>

        <div class="footer-bottom">
          <span>&copy; ${year} Discover Mysuru &middot; Photography sourced via Wikimedia Commons (CC) &amp; Karnataka Tourism</span>
          <nav class="footer-legal" aria-label="Legal and policies">
            <a href="travel-guide.html#privacy">Privacy Notice</a>
            <a href="travel-guide.html#terms">Terms &amp; Disclaimer</a>
            <a href="travel-guide.html#cookies">Storage &amp; Cookies</a>
          </nav>
        </div>
      </div>
    </footer>`;
}

function renderSearchPanel() {
  const target = document.querySelector("[data-search]");
  if (!target) return;
  target.innerHTML = `
    <div class="search-panel" id="search-panel" role="dialog" aria-modal="true" aria-labelledby="search-title">
      <div class="search-dialog">
        <div class="search-dialog-header">
          <h2 id="search-title">Search Mysuru</h2>
          <button class="icon-button" type="button" data-search-close aria-label="Close search">${icon("x", 20)}</button>
        </div>
        <div class="search-row">
          <label class="sr-only" for="global-search">Search attractions by name, category or location</label>
          <input id="global-search" type="search" autocomplete="off" placeholder="Search palaces, lakes, temples or neighbourhoods...">
          <button class="btn btn-outline" type="button" data-search-close>Close</button>
        </div>
        <div class="search-results" id="global-results" role="region" aria-label="Search results"></div>
        <p class="search-hint">Press Esc to close &middot; Showing up to 8 matching attractions.</p>
      </div>
    </div>`;
}

function renderSearchResults(query = "") {
  const results = document.querySelector("#global-results");
  if (!results) return;
  const normalized = query.trim().toLowerCase();
  const matches = places
    .filter((place) =>
      [place.name, place.category, place.location, place.shortDescription, place.description]
        .join(" ")
        .toLowerCase()
        .includes(normalized)
    )
    .slice(0, 8);

  if (!matches.length) {
    results.innerHTML = `<div class="search-empty">${icon("map-pin-off", 26)}<p>No attractions matched &ldquo;${escapeHtml(query.trim())}&rdquo;. Try searching for &ldquo;palace&rdquo;, &ldquo;lake&rdquo; or &ldquo;temple&rdquo;.</p></div>`;
    return;
  }

  results.innerHTML = matches
    .map(
      (place) => `
      <a class="search-result" href="place.html?id=${encodeURIComponent(place.id)}">
        <span class="search-result-main">
          <img class="search-result-thumb" src="${escapeHtml(place.image)}" alt="" width="56" height="42" loading="lazy">
          <span>
            <strong>${escapeHtml(place.name)}</strong>
            <small>${escapeHtml(place.category)} &middot; ${escapeHtml(formatDuration(place.duration))}</small>
          </span>
        </span>
        ${icon("arrow-right", 18)}
      </a>`
    )
    .join("");
}

function openSearch() {
  const panel = document.querySelector("#search-panel");
  const trigger = document.querySelector("[data-search-open]");
  if (!panel) return;
  lastFocusedBeforeSearch = document.activeElement;
  panel.classList.add("open");
  trigger?.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
  renderSearchResults(document.querySelector("#global-search")?.value || "");
  setTimeout(() => document.querySelector("#global-search")?.focus(), 20);
}

function closeSearch() {
  const panel = document.querySelector("#search-panel");
  const trigger = document.querySelector("[data-search-open]");
  if (!panel || !panel.classList.contains("open")) return;
  panel.classList.remove("open");
  trigger?.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
  if (lastFocusedBeforeSearch && typeof lastFocusedBeforeSearch.focus === "function") {
    lastFocusedBeforeSearch.focus();
  }
}

function closeMobileMenu() {
  const nav = document.querySelector("#primary-nav");
  const btn = document.querySelector("[data-menu]");
  if (!nav || !nav.classList.contains("open")) return;
  nav.classList.remove("open");
  btn?.setAttribute("aria-expanded", "false");
}

function trapFocus(panel, event) {
  if (event.key !== "Tab") return;
  const focusable = panel.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function initHeroGlow() {
  const hero = document.querySelector(".hero");
  const glow = hero?.querySelector(".hero-glow");
  if (!hero || !glow) return;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reducedMotion) return;

  hero.addEventListener("pointerenter", () => hero.classList.add("has-pointer"));
  hero.addEventListener("pointerleave", () => hero.classList.remove("has-pointer"));
  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const rect = hero.getBoundingClientRect();
    glow.style.left = `${event.clientX - rect.left}px`;
    glow.style.top = `${event.clientY - rect.top}px`;
  });
}

function initNewsletter() {
  const form = document.querySelector(".footer-newsletter");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = form.querySelector("#footer-email");
    const status = form.querySelector("#newsletter-status");
    const value = (input.value || "").trim();
    if (!value) {
      announce(status, "Please enter an email address first.", "error");
      input.focus();
      return;
    }
    if (!input.checkValidity() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      announce(status, "Please enter a valid email address (e.g. name@example.com).", "error");
      input.focus();
      return;
    }
    announce(
      status,
      "Valid email format, but no subscription was sent because this static site has no backend mail service.",
      "warn"
    );
  });
}

function markLoadedImages(root = document) {
  root.querySelectorAll(".img-frame img").forEach((img) => {
    const frame = img.closest(".img-frame");
    if (!frame) return;
    if (img.complete && img.naturalWidth > 0) {
      frame.classList.add("loaded");
    } else {
      img.addEventListener("load", () => frame.classList.add("loaded"), { once: true });
      img.addEventListener("error", () => frame.classList.add("loaded"), { once: true });
    }
  });
}

function wireEvents() {
  renderHeader();
  renderFooter();
  renderSearchPanel();
  initHeroGlow();
  initNewsletter();
  markLoadedImages();

  const menuBtn = document.querySelector("[data-menu]");
  const nav = document.querySelector("#primary-nav");
  menuBtn?.addEventListener("click", () => {
    const isOpen = nav?.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(Boolean(isOpen)));
  });

  nav?.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMobileMenu();
  });

  document.addEventListener("click", (event) => {
    if (nav?.classList.contains("open") && !event.target.closest("#primary-nav") && !event.target.closest("[data-menu]")) {
      closeMobileMenu();
    }
    const favBtn = event.target.closest("[data-favourite]");
    if (favBtn) {
      event.preventDefault();
      const id = favBtn.dataset.favourite;
      const before = storage.isFavourite(id);
      storage.toggleFavourite(id);
      const isFav = !before;
      favBtn.classList.toggle("active", isFav);
      favBtn.setAttribute("aria-pressed", String(isFav));
      favBtn.setAttribute("aria-label", isFav ? "Remove from saved places" : "Save place");
      showToast(isFav ? "Saved to your favourites" : "Removed from favourites");
    }
  });

  document.querySelector("[data-search-open]")?.addEventListener("click", openSearch);
  document.querySelectorAll("[data-search-close]").forEach((btn) => btn.addEventListener("click", closeSearch));

  const searchPanel = document.querySelector("#search-panel");
  searchPanel?.addEventListener("click", (event) => {
    if (event.target === searchPanel) closeSearch();
  });
  searchPanel?.addEventListener("keydown", (event) => trapFocus(searchPanel, event));
  document.querySelector("#global-search")?.addEventListener("input", (event) => renderSearchResults(event.target.value));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSearch();
      closeMobileMenu();
    }
  });

  const topbar = document.querySelector(".topbar");
  window.addEventListener(
    "scroll",
    () => topbar?.classList.toggle("scrolled", window.scrollY > 12),
    { passive: true }
  );

  window.addEventListener("favourites:changed", (event) => {
    updateFavouriteBadges();
    const { id, added, saved } = event.detail || {};
    document.querySelectorAll(`[data-favourite="${CSS.escape(id || "")}"]`).forEach((btn) => {
      btn.classList.toggle("active", Boolean(added));
      btn.setAttribute("aria-pressed", String(Boolean(added)));
    });
    if (saved === false) {
      showToast("Could not save to browser storage");
    }
  });

  window.addEventListener("storage:error", () => {
    showToast("Browser storage is unavailable in this session");
  });
}

wireEvents();

export { markLoadedImages };

export function card(place, { showCategory = true } = {}) {
  const isFav = storage.isFavourite(place.id);
  const href = `place.html?id=${encodeURIComponent(place.id)}`;
  return `
    <article class="destination-card">
      <a class="destination-image img-frame" href="${href}">
        <img src="${escapeHtml(place.image)}" alt="${escapeHtml(place.imageAlt || place.name)}" width="960" height="640" loading="lazy" decoding="async">
      </a>
      <div class="card-body">
        ${
          showCategory
            ? `<div class="card-meta">
                <span class="card-tag">${escapeHtml(place.category)}</span>
                <span class="card-duration">${icon("clock", 13)} ${escapeHtml(formatDuration(place.duration))}</span>
              </div>`
            : ""
        }
        <h3><a href="${href}">${escapeHtml(place.name)}</a></h3>
        <p>${escapeHtml(place.shortDescription)}</p>
        <div class="card-actions">
          <a class="btn" href="${href}">View details ${icon("arrow-right", 16)}</a>
          <button
            class="favorite-button${isFav ? " active" : ""}"
            type="button"
            data-favourite="${escapeHtml(place.id)}"
            aria-pressed="${isFav}"
            aria-label="${isFav ? `Remove ${escapeHtml(place.name)} from saved places` : `Save ${escapeHtml(place.name)}`}"
          >
            ${icon("heart", 18)}
          </button>
        </div>
      </div>
    </article>`;
}
