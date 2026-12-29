import { places } from "../data/places.js";
import { storage } from "./storage.js";
import { showToast } from "./main.js";
import { icon } from "./icons.js";
import { escapeHtml, formatDuration, directionsUrl } from "./utils.js";

const dateInput = document.querySelector("#trip-date");
const durationInput = document.querySelector("#trip-duration");
const itineraryList = document.querySelector("#itinerary-list");
const itineraryTitle = document.querySelector("#itinerary-title");
const summaryEl = document.querySelector("#planner-summary");
const browseList = document.querySelector("#browse-list");
const browseSearch = document.querySelector("#browse-search");
const browseCategory = document.querySelector("#browse-category");
const addFavBtn = document.querySelector("#add-favourites-btn");
const printBtn = document.querySelector("#print-itinerary");
const clearBtn = document.querySelector("#clear-itinerary");

const allCategories = [...new Set(places.map((p) => p.category))].sort();
browseCategory.insertAdjacentHTML(
  "beforeend",
  allCategories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")
);

let state = storage.getItinerary();
dateInput.value = state.date;
durationInput.value = state.duration;

const DAY_COUNTS = { "one-day": 1, "two-day": 2, weekend: 3 };

function formatDateLabel(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function groupByDay(items, numDays) {
  if (numDays <= 1) return [{ day: 1, items }];
  const buckets = Array.from({ length: numDays }, (_, i) => ({ day: i + 1, items: [] }));
  const perDay = Math.ceil(items.length / numDays);
  items.forEach((item, index) => {
    const dayIndex = Math.min(numDays - 1, Math.floor(index / Math.max(perDay, 1)));
    buckets[dayIndex].items.push(item);
  });
  return buckets.filter((b) => b.items.length > 0);
}

function persist() {
  state = storage.setItinerary({
    ids: state.ids,
    date: dateInput.value,
    duration: durationInput.value,
  });
}

function renderItinerary() {
  const items = state.ids.map((id) => places.find((p) => p.id === id)).filter(Boolean);
  const totalMin = items.reduce((sum, p) => sum + p.duration, 0);
  const numDays = DAY_COUNTS[state.duration] || 1;

  itineraryTitle.textContent = `${items.length} ${items.length === 1 ? "attraction" : "attractions"}`;
  clearBtn.disabled = items.length === 0 && !dateInput.value;
  printBtn.disabled = items.length === 0;

  if (!items.length) {
    summaryEl.hidden = true;
    itineraryList.innerHTML = `
      <div class="empty-state">
        ${icon("route", 34)}
        <h3>Your itinerary is empty</h3>
        <p>Add landmarks from the list on the right—or import your saved favourites—to build your Mysuru day plan.</p>
      </div>`;
    return;
  }

  const dateText = formatDateLabel(state.date);
  const paceWarn = numDays === 1 && totalMin > 420 ? " &middot; Consider switching to Two days" : "";
  summaryEl.hidden = false;
  summaryEl.innerHTML = `
    <span>${icon("clock", 15)} <strong>Estimated sightseeing:</strong> ${escapeHtml(formatDuration(totalMin))}${paceWarn}</span>
    <span>${icon("calendar-days", 15)} <strong>Plan:</strong> ${numDays} ${numDays === 1 ? "day" : "days"}${dateText ? ` starting ${escapeHtml(dateText)}` : ""}</span>`;

  const groups = groupByDay(items, numDays);
  let globalIndex = 0;

  itineraryList.innerHTML = groups
    .map((group) => {
      const groupMin = group.items.reduce((sum, p) => sum + p.duration, 0);
      const rows = group.items
        .map((place) => {
          const idx = globalIndex++;
          return `
            <div class="itinerary-row">
              <strong class="step-num">${String(idx + 1).padStart(2, "0")}</strong>
              <img class="itinerary-thumb" src="${escapeHtml(place.image)}" alt="${escapeHtml(place.imageAlt || place.name)}" width="84" height="60" loading="lazy">
              <div class="itinerary-meta">
                <strong><a href="place.html?id=${encodeURIComponent(place.id)}">${escapeHtml(place.name)}</a></strong>
                <small>${escapeHtml(place.category)} &middot; ${escapeHtml(formatDuration(place.duration))}</small>
                <a class="popup-link" href="${escapeHtml(directionsUrl(place))}" target="_blank" rel="noopener noreferrer">${icon("navigation", 13)} Directions</a>
              </div>
              <div class="reorder-actions">
                <button type="button" data-up="${escapeHtml(place.id)}" aria-label="Move ${escapeHtml(place.name)} up"${idx === 0 ? " disabled" : ""}>${icon("chevron-up", 16)}</button>
                <button type="button" data-down="${escapeHtml(place.id)}" aria-label="Move ${escapeHtml(place.name)} down"${idx === items.length - 1 ? " disabled" : ""}>${icon("chevron-down", 16)}</button>
                <button type="button" data-remove="${escapeHtml(place.id)}" aria-label="Remove ${escapeHtml(place.name)}">${icon("x", 16)}</button>
              </div>
            </div>`;
        })
        .join("");

      if (numDays <= 1) return rows;
      return `
        <div class="day-group">
          <div class="day-heading">
            <span>Day ${group.day}</span>
            <span>${escapeHtml(formatDuration(groupMin))}</span>
          </div>
          ${rows}
        </div>`;
    })
    .join("");
}

function renderBrowse() {
  const query = (browseSearch.value || "").trim().toLowerCase();
  const cat = browseCategory.value;
  const filtered = places.filter((p) => {
    const matchesCat = !cat || p.category === cat;
    const matchesQ = !query || [p.name, p.category, p.location].join(" ").toLowerCase().includes(query);
    return matchesCat && matchesQ;
  });

  if (!filtered.length) {
    browseList.innerHTML = `<div class="search-empty"><p>No matching attractions.</p></div>`;
    return;
  }

  browseList.innerHTML = filtered
    .map((place) => {
      const added = state.ids.includes(place.id);
      return `
        <div class="browse-row">
          <img src="${escapeHtml(place.image)}" alt="" width="64" height="48" loading="lazy">
          <div>
            <strong>${escapeHtml(place.name)}</strong>
            <small>${escapeHtml(place.category)} &middot; ${escapeHtml(formatDuration(place.duration))}</small>
          </div>
          <button class="btn btn-sm${added ? " btn-outline" : ""}" type="button" data-add="${escapeHtml(place.id)}"${added ? " disabled" : ""}>
            ${added ? `${icon("check", 14)} Added` : `${icon("plus", 14)} Add`}
          </button>
        </div>`;
    })
    .join("");
}

function updateFavButton() {
  const favCount = storage.getFavourites().length;
  addFavBtn.disabled = favCount === 0;
  addFavBtn.textContent = favCount > 0 ? `Add saved favourites (${favCount})` : "No favourites saved yet";
}

function renderAll() {
  renderItinerary();
  renderBrowse();
  updateFavButton();
}

dateInput.addEventListener("change", () => {
  persist();
  renderItinerary();
});

durationInput.addEventListener("change", () => {
  persist();
  renderItinerary();
});

browseSearch.addEventListener("input", renderBrowse);
browseCategory.addEventListener("change", renderBrowse);

addFavBtn.addEventListener("click", () => {
  const favs = storage.getFavourites();
  const merged = [...new Set([...state.ids, ...favs])];
  const addedCount = merged.length - state.ids.length;
  state.ids = merged;
  persist();
  renderAll();
  showToast(addedCount > 0 ? `Added ${addedCount} saved ${addedCount === 1 ? "place" : "places"}` : "All saved favourites are already in your plan");
});

clearBtn.addEventListener("click", () => {
  state = storage.clearItinerary();
  dateInput.value = "";
  durationInput.value = "one-day";
  renderAll();
  showToast("Trip itinerary cleared");
});

printBtn.addEventListener("click", () => window.print());

browseList.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-add]");
  if (!btn) return;
  const id = btn.dataset.add;
  if (!state.ids.includes(id)) {
    state.ids = [...state.ids, id];
    persist();
    renderAll();
    const p = places.find((item) => item.id === id);
    if (p) showToast(`Added ${p.name}`);
  }
});

itineraryList.addEventListener("click", (event) => {
  const up = event.target.closest("[data-up]");
  const down = event.target.closest("[data-down]");
  const remove = event.target.closest("[data-remove]");

  if (up || down) {
    const id = up ? up.dataset.up : down.dataset.down;
    const index = state.ids.indexOf(id);
    const next = up ? index - 1 : index + 1;
    if (index >= 0 && next >= 0 && next < state.ids.length) {
      const updated = [...state.ids];
      [updated[index], updated[next]] = [updated[next], updated[index]];
      state.ids = updated;
      persist();
      renderAll();
    }
  } else if (remove) {
    const id = remove.dataset.remove;
    state.ids = state.ids.filter((item) => item !== id);
    persist();
    renderAll();
  }
});

window.addEventListener("favourites:changed", updateFavButton);
renderAll();
