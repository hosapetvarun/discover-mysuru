import { places } from "../data/places.js";
import { icon } from "./icons.js";
import { escapeHtml, formatDuration, directionsUrl, announce } from "./utils.js";

const categorySelect = document.querySelector("#map-category");
const searchInput = document.querySelector("#map-search");
const list = document.querySelector("#map-list");
const locateBtn = document.querySelector("#locate-me");
const statusBanner = document.querySelector("#map-status");
const mapContainer = document.querySelector("#tourism-map");

[...new Set(places.map((p) => p.category))].sort().forEach((cat) => {
  categorySelect.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`);
});

function setStatus(message, tone = "info") {
  if (!statusBanner) return;
  statusBanner.hidden = !message;
  announce(statusBanner, message, tone);
}

function getFiltered() {
  const query = (searchInput.value || "").trim().toLowerCase();
  return places.filter((place) => {
    const matchesCat = !categorySelect.value || place.category === categorySelect.value;
    const matchesQuery =
      !query || [place.name, place.category, place.location].join(" ").toLowerCase().includes(query);
    return matchesCat && matchesQuery;
  });
}

function renderListOnly(filtered) {
  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state">${icon("map-pin-off", 26)}<p>No matching attractions.</p></div>`;
    return;
  }
  list.innerHTML = filtered
    .map(
      (place) => `
      <button type="button" class="map-list-item" data-place="${escapeHtml(place.id)}" aria-pressed="false">
        <strong>${escapeHtml(place.name)}</strong>
        <small>${escapeHtml(place.category)} &middot; ${escapeHtml(formatDuration(place.duration))}</small>
        <span>${escapeHtml(place.location)}</span>
      </button>`
    )
    .join("");
}

if (typeof window.L === "undefined") {
  mapContainer.innerHTML = `
    <div class="map-fallback">
      <div>
        ${icon("map", 36)}
        <h3>Interactive map could not load</h3>
        <p>Check your internet connection to load OpenStreetMap tiles. You can still browse every attraction below and open Google Maps directions.</p>
      </div>
    </div>`;
  locateBtn.disabled = true;
  setStatus("Map library unavailable. Showing attraction list fallback with Google Maps links.", "warn");
  const updateFallback = () => {
    const filtered = getFiltered();
    list.innerHTML = filtered.length
      ? filtered
          .map(
            (p) => `
          <div class="map-list-item" style="cursor:default">
            <strong>${escapeHtml(p.name)}</strong>
            <small>${escapeHtml(p.category)} &middot; ${escapeHtml(formatDuration(p.duration))}</small>
            <span>${escapeHtml(p.location)}</span>
            <a class="popup-link" style="margin-top:6px" href="${escapeHtml(directionsUrl(p))}" target="_blank" rel="noopener noreferrer">${icon("navigation", 14)} Directions</a>
          </div>`
          )
          .join("")
      : `<div class="empty-state"><p>No matching attractions.</p></div>`;
  };
  categorySelect.addEventListener("change", updateFallback);
  searchInput.addEventListener("input", updateFallback);
  updateFallback();
} else {
  const map = window.L.map("tourism-map", { scrollWheelZoom: false }).setView([12.3052, 76.6552], 12);
  let tileErrorShown = false;
  const tiles = window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer">OpenStreetMap</a> contributors',
  }).addTo(map);

  tiles.on("tileerror", () => {
    if (!tileErrorShown) {
      tileErrorShown = true;
      setStatus("Some OpenStreetMap tiles failed to load. You can still select markers or open Google Maps directions.", "warn");
    }
  });

  const markers = new Map();
  places.forEach((place) => {
    const popupHtml = `
      <strong class="popup-title">${escapeHtml(place.name)}</strong>
      <span class="popup-meta">${escapeHtml(place.category)} &middot; ${escapeHtml(formatDuration(place.duration))}</span>
      <div class="popup-links">
        <a class="popup-link" href="place.html?id=${encodeURIComponent(place.id)}">View details</a>
        <a class="popup-link" href="${escapeHtml(directionsUrl(place))}" target="_blank" rel="noopener noreferrer">Directions</a>
      </div>`;
    markers.set(place.id, window.L.marker([place.lat, place.lng]).bindPopup(popupHtml));
  });

  let userMarker = null;
  let userCircle = null;

  function render() {
    const filtered = getFiltered();
    markers.forEach((marker) => marker.removeFrom(map));
    filtered.forEach((p) => markers.get(p.id)?.addTo(map));
    renderListOnly(filtered);
    if (filtered.length === 1) {
      map.setView([filtered[0].lat, filtered[0].lng], 14);
    } else if (filtered.length > 1) {
      const bounds = window.L.latLngBounds(filtered.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [32, 32] });
    }
  }

  function focusPlace(item) {
    const place = places.find((p) => p.id === item.dataset.place);
    if (!place) return;
    list.querySelectorAll(".map-list-item").forEach((row) => {
      row.classList.remove("selected");
      row.setAttribute("aria-pressed", "false");
    });
    item.classList.add("selected");
    item.setAttribute("aria-pressed", "true");
    map.setView([place.lat, place.lng], 15);
    markers.get(place.id)?.openPopup();
  }

  categorySelect.addEventListener("change", render);
  searchInput.addEventListener("input", render);

  list.addEventListener("click", (event) => {
    const item = event.target.closest("[data-place]");
    if (item) focusPlace(item);
  });

  list.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") {
      const item = event.target.closest("[data-place]");
      if (!item) return;
      event.preventDefault();
      focusPlace(item);
    }
  });

  locateBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      setStatus("Geolocation is not supported in this browser. Browse the map manually.", "error");
      return;
    }
    locateBtn.disabled = true;
    setStatus("Finding your approximate location...", "info");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        locateBtn.disabled = false;
        const point = [position.coords.latitude, position.coords.longitude];
        const radius = Math.min(Math.max(position.coords.accuracy || 150, 80), 800);
        if (userMarker) userMarker.removeFrom(map);
        if (userCircle) userCircle.removeFrom(map);
        userCircle = window.L.circle(point, {
          radius,
          color: "#1b6f73",
          fillColor: "#3fafb2",
          fillOpacity: 0.16,
          weight: 2,
        }).addTo(map);
        const pinIcon = window.L.divIcon({
          className: "",
          html: '<div class="user-pin" aria-label="Your location"></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        userMarker = window.L.marker(point, { icon: pinIcon }).bindPopup("<strong>You are here</strong>").addTo(map).openPopup();
        map.setView(point, 13);
        setStatus("Location found. Showing your position relative to Mysuru attractions.", "success");
      },
      (err) => {
        locateBtn.disabled = false;
        const msg =
          err.code === err.PERMISSION_DENIED
            ? "Location access was denied. You can still explore every attraction manually."
            : "Could not determine your location right now. Please try again or browse manually.";
        setStatus(msg, "warn");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  });

  render();
}
