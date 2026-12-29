import { places } from "../data/places.js";
import { card, markLoadedImages } from "./main.js";
import { storage } from "./storage.js";
import { icon } from "./icons.js";
import { escapeHtml } from "./utils.js";

const grid = document.querySelector("#explore-grid");
const search = document.querySelector("#search-input");
const category = document.querySelector("#category-filter");
const duration = document.querySelector("#duration-filter");
const sort = document.querySelector("#sort-select");
const countEl = document.querySelector("#results-count");
const favToggle = document.querySelector("#favourites-toggle");
const favBanner = document.querySelector("#favourites-banner");
const clearBtn = document.querySelector("#clear-filters");

const allCategories = [...new Set(places.map((p) => p.category))].sort();
category.insertAdjacentHTML(
  "beforeend",
  allCategories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")
);

let favouritesOnly = false;

function readParams() {
  const params = new URLSearchParams(location.search);
  const q = params.get("q") || "";
  const cat = params.get("category") || "";
  const dur = params.get("duration") || "";
  const srt = params.get("sort") || "name";
  search.value = q;
  category.value = allCategories.includes(cat) ? cat : "";
  duration.value = ["short", "medium", "long"].includes(dur) ? dur : "";
  sort.value = ["name", "duration"].includes(srt) ? srt : "name";
  favouritesOnly = params.get("favourites") === "1";
}

function syncUrl() {
  const params = new URLSearchParams();
  if (search.value.trim()) params.set("q", search.value.trim());
  if (category.value) params.set("category", category.value);
  if (duration.value) params.set("duration", duration.value);
  if (sort.value !== "name") params.set("sort", sort.value);
  if (favouritesOnly) params.set("favourites", "1");
  const qs = params.toString();
  history.replaceState(null, "", qs ? `explore.html?${qs}` : "explore.html");
}

function render() {
  const query = (search.value || "").trim().toLowerCase();
  const favIds = new Set(storage.getFavourites());

  const filtered = places
    .filter((place) => {
      const haystack = [place.name, place.category, place.location, place.shortDescription, place.description]
        .join(" ")
        .toLowerCase();
      const matchesSearch = !query || haystack.includes(query);
      const matchesCategory = !category.value || place.category === category.value;
      const matchesFav = !favouritesOnly || favIds.has(place.id);
      const matchesDuration =
        !duration.value ||
        (duration.value === "short" && place.duration < 90) ||
        (duration.value === "medium" && place.duration >= 90 && place.duration <= 150) ||
        (duration.value === "long" && place.duration > 150);
      return matchesSearch && matchesCategory && matchesFav && matchesDuration;
    })
    .sort((a, b) => (sort.value === "duration" ? a.duration - b.duration : a.name.localeCompare(b.name)));

  favToggle.classList.toggle("active", favouritesOnly);
  favToggle.setAttribute("aria-pressed", String(favouritesOnly));
  favBanner.hidden = !favouritesOnly;

  countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "attraction" : "attractions"}`;

  if (!filtered.length) {
    const emptyMsg = favouritesOnly && favIds.size === 0
      ? "You have not saved any attractions yet. Tap the heart icon on any place to keep it here."
      : "No attractions match your current filters. Try a broader search or clear the filters.";
    grid.innerHTML = `
      <div class="empty-state">
        ${icon(favouritesOnly ? "heart" : "map-pin-off", 34)}
        <h2>${favouritesOnly && favIds.size === 0 ? "No saved attractions yet" : "No attractions found"}</h2>
        <p>${escapeHtml(emptyMsg)}</p>
        <button class="btn" type="button" data-empty-clear>${icon("rotate-ccw", 16)} Show all attractions</button>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map((p) => card(p)).join("");
  markLoadedImages(grid);
}

function clearAll() {
  search.value = "";
  category.value = "";
  duration.value = "";
  sort.value = "name";
  favouritesOnly = false;
  syncUrl();
  render();
}

[search, category, duration, sort].forEach((control) => {
  control.addEventListener(control === search ? "input" : "change", () => {
    syncUrl();
    render();
  });
});

favToggle.addEventListener("click", () => {
  favouritesOnly = !favouritesOnly;
  syncUrl();
  render();
});

document.querySelector("#banner-show-all")?.addEventListener("click", () => {
  favouritesOnly = false;
  syncUrl();
  render();
});

clearBtn.addEventListener("click", clearAll);
grid.addEventListener("click", (event) => {
  if (event.target.closest("[data-empty-clear]")) clearAll();
});

window.addEventListener("favourites:changed", () => {
  if (favouritesOnly) render();
});

readParams();
render();
