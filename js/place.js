import { places } from "../data/places.js";
import { storage } from "./storage.js";
import { card, markLoadedImages, showToast } from "./main.js";
import { icon } from "./icons.js";
import { escapeHtml, formatDuration, directionsUrl, safeExternalUrl } from "./utils.js";

const id = (new URLSearchParams(location.search).get("id") || "").trim().toLowerCase();
const place = places.find((item) => item.id === id);
const target = document.querySelector("#place-content");

function injectJsonLd(p) {
  const existing = document.querySelector('script[data-place-ld]');
  if (existing) existing.remove();
  const ld = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: p.name,
    description: p.description,
    touristType: p.category,
    address: {
      "@type": "PostalAddress",
      streetAddress: p.location,
      addressLocality: "Mysuru",
      addressRegion: "Karnataka",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: p.lat,
      longitude: p.lng,
    },
  };
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.dataset.placeLd = "true";
  script.textContent = JSON.stringify(ld);
  document.head.appendChild(script);
}

function updateMeta(p) {
  document.title = `${p.name} | Discover Mysuru`;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute("content", p.shortDescription);
}

if (!place) {
  document.title = "Attraction Not Found | Discover Mysuru";
  target.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="empty-state">
          ${icon("map-pin-off", 40)}
          <h1>Attraction not found</h1>
          <p>We could not locate that attraction in the Mysuru guide. Browse all 15 curated destinations instead.</p>
          <a class="btn" href="explore.html">${icon("compass", 18)} Browse all attractions</a>
        </div>
      </div>
    </section>`;
} else {
  updateMeta(place);
  injectJsonLd(place);

  const nearby = places.filter((item) => item.id !== place.id && item.category === place.category).slice(0, 3);
  if (nearby.length < 3) {
    nearby.push(...places.filter((item) => item.id !== place.id && !nearby.includes(item)).slice(0, 3 - nearby.length));
  }

  const isFav = storage.isFavourite(place.id);
  const inTrip = storage.getItinerary().ids.includes(place.id);
  const official = safeExternalUrl(place.officialUrl);

  target.innerHTML = `
    <section class="place-hero">
      <img src="${escapeHtml(place.image)}" alt="${escapeHtml(place.imageAlt || place.name)}" width="960" height="640" fetchpriority="high">
      <div class="place-hero-content">
        <div class="container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="index.html">Home</a>
            <span aria-hidden="true">/</span>
            <a href="explore.html">Explore</a>
            <span aria-hidden="true">/</span>
            <a href="explore.html?category=${encodeURIComponent(place.category)}">${escapeHtml(place.category)}</a>
          </nav>
          <span class="eyebrow eyebrow-light">${escapeHtml(place.category)}</span>
          <h1>${escapeHtml(place.name)}</h1>
          <p class="place-hero-location">${icon("map-pin", 17)} ${escapeHtml(place.location)}</p>
        </div>
      </div>
    </section>

    <section class="container place-layout">
      <article class="place-article">
        <span class="eyebrow">Destination story</span>
        <p class="place-intro">${escapeHtml(place.description)}</p>

        <h2>Visiting information</h2>
        <div class="info-grid">
          <div class="info-box">
            <span class="info-box-label">${icon("clock", 14)} Suggested duration</span>
            <strong>${escapeHtml(formatDuration(place.duration))}</strong>
          </div>
          <div class="info-box">
            <span class="info-box-label">${icon("calendar-days", 14)} Best time to visit</span>
            <strong>${escapeHtml(place.bestTime)}</strong>
          </div>
          <div class="info-box">
            <span class="info-box-label">${icon("info", 14)} Opening hours</span>
            <strong>${escapeHtml(place.openingHours)}</strong>
          </div>
          <div class="info-box">
            <span class="info-box-label">${icon("ticket", 14)} Entry fee</span>
            <strong>${escapeHtml(place.entryFee)}</strong>
          </div>
        </div>

        <h2>How to reach</h2>
        <p>${escapeHtml(place.howToReach)}</p>

        <h2>Visitor guidelines</h2>
        <p>${escapeHtml(place.guidelines)}</p>

        <h2>Photography rules</h2>
        <p>${escapeHtml(place.photography)}</p>

        <div class="source-note">
          <strong>Source &amp; verification:</strong> ${escapeHtml(place.sourceNote)}
          Last checked: <strong>${escapeHtml(place.lastVerified)}</strong>.
          ${
            official
              ? ` <a href="${escapeHtml(official)}" target="_blank" rel="noopener noreferrer">Official reference ${icon("external-link", 13)}</a>`
              : ""
          }
        </div>
      </article>

      <aside class="side-panel" aria-label="Plan this visit">
        <span class="eyebrow">Plan this visit</span>
        <h2>${escapeHtml(formatDuration(place.duration))} experience</h2>
        <p>Save this stop, add it to your itinerary, or open driving directions in Google Maps.</p>
        <button class="btn btn-outline btn-fav${isFav ? " active" : ""}" id="detail-favourite" type="button" aria-pressed="${isFav}">
          ${icon("heart", 18)}
          <span class="btn-label">${isFav ? "Saved in favourites" : "Save to favourites"}</span>
        </button>
        <button class="btn btn-trip${inTrip ? " active" : ""}" id="detail-trip" type="button" aria-pressed="${inTrip}">
          ${icon(inTrip ? "check" : "calendar-plus", 18)}
          <span class="btn-label">${inTrip ? "In your trip plan" : "Add to trip planner"}</span>
        </button>
        <a class="btn btn-outline" href="${escapeHtml(directionsUrl(place))}" target="_blank" rel="noopener noreferrer">
          ${icon("navigation", 18)} Directions in Google Maps
        </a>
        <a class="btn btn-outline" href="trip-planner.html">
          ${icon("route", 18)} Open trip planner
        </a>
        <p class="side-credit">Photo credit: ${escapeHtml(place.imageCredit)}</p>
      </aside>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Continue exploring</span>
            <h2>You might also enjoy</h2>
          </div>
          <a class="btn btn-outline" href="explore.html">All attractions ${icon("arrow-right", 16)}</a>
        </div>
        <div class="nearby-grid">${nearby.map((item) => card(item)).join("")}</div>
      </div>
    </section>`;

  markLoadedImages(target);

  const favBtn = document.querySelector("#detail-favourite");
  const favLabel = favBtn.querySelector(".btn-label");
  const syncFavBtn = () => {
    const active = storage.isFavourite(place.id);
    favBtn.classList.toggle("active", active);
    favBtn.setAttribute("aria-pressed", String(active));
    favLabel.textContent = active ? "Saved in favourites" : "Save to favourites";
  };

  favBtn.addEventListener("click", () => {
    storage.toggleFavourite(place.id);
    syncFavBtn();
    showToast(storage.isFavourite(place.id) ? `Saved ${place.name}` : `Removed ${place.name} from favourites`);
  });

  const tripBtn = document.querySelector("#detail-trip");
  const syncTripBtn = () => {
    const saved = storage.getItinerary().ids.includes(place.id);
    tripBtn.classList.toggle("active", saved);
    tripBtn.setAttribute("aria-pressed", String(saved));
    tripBtn.innerHTML = `${icon(saved ? "check" : "calendar-plus", 18)}<span class="btn-label">${
      saved ? "In your trip plan" : "Add to trip planner"
    }</span>`;
  };

  tripBtn.addEventListener("click", () => {
    const already = storage.getItinerary().ids.includes(place.id);
    if (already) {
      storage.removeFromItinerary(place.id);
      showToast(`Removed ${place.name} from trip planner`);
    } else {
      storage.addToItinerary(place.id);
      showToast(`Added ${place.name} to trip planner`);
    }
    syncTripBtn();
  });

  window.addEventListener("favourites:changed", syncFavBtn);
  window.addEventListener("itinerary:changed", syncTripBtn);
}
