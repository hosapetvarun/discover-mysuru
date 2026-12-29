import { places } from "../data/places.js";

const FAVOURITES_KEY = "discover-mysuru-favourites";
const ITINERARY_KEY = "discover-mysuru-itinerary";
const VALID_IDS = new Set(places.map((p) => p.id));
const VALID_DURATIONS = new Set(["one-day", "two-day", "weekend"]);

function sanitizeIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) => typeof id === "string" && VALID_IDS.has(id)))];
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    window.dispatchEvent(new CustomEvent("storage:error", { detail: { key } }));
    return false;
  }
}

export const storage = {
  getFavourites() {
    return sanitizeIds(read(FAVOURITES_KEY, []));
  },

  isFavourite(id) {
    return typeof id === "string" && this.getFavourites().includes(id);
  },

  toggleFavourite(id) {
    if (!VALID_IDS.has(id)) return this.getFavourites();
    const current = this.getFavourites();
    const exists = current.includes(id);
    const next = exists ? current.filter((item) => item !== id) : [...current, id];
    const saved = write(FAVOURITES_KEY, next);
    window.dispatchEvent(
      new CustomEvent("favourites:changed", {
        detail: { id, added: !exists, count: next.length, saved },
      })
    );
    return next;
  },

  getItinerary() {
    const value = read(ITINERARY_KEY, { ids: [], date: "", duration: "one-day" });
    return {
      ids: sanitizeIds(value?.ids),
      date: typeof value?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.date) ? value.date : "",
      duration: VALID_DURATIONS.has(value?.duration) ? value.duration : "one-day",
    };
  },

  setItinerary(value) {
    const payload = {
      ids: sanitizeIds(value?.ids),
      date: typeof value?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.date) ? value.date : "",
      duration: VALID_DURATIONS.has(value?.duration) ? value.duration : "one-day",
    };
    const saved = write(ITINERARY_KEY, payload);
    window.dispatchEvent(
      new CustomEvent("itinerary:changed", {
        detail: { ...payload, saved },
      })
    );
    return payload;
  },

  addToItinerary(id) {
    if (!VALID_IDS.has(id)) return this.getItinerary();
    const current = this.getItinerary();
    if (current.ids.includes(id)) return current;
    return this.setItinerary({ ...current, ids: [...current.ids, id] });
  },

  removeFromItinerary(id) {
    const current = this.getItinerary();
    return this.setItinerary({
      ...current,
      ids: current.ids.filter((item) => item !== id),
    });
  },

  clearItinerary() {
    return this.setItinerary({ ids: [], date: "", duration: "one-day" });
  },
};
